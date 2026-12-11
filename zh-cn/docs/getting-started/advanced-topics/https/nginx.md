---
sidebar_position: 7
title: "使用 Nginx 的 HTTPS"
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

import NginxProxyManager from './_nginx-NginxProxyManager.md';
import SelfSigned from './_nginx-SelfSigned.md';
import LetsEncrypt from './_nginx-LetsEncrypt.md';
import Windows from './_nginx-Windows.md';

# 如何使用 Nginx 通过 HTTPS 提供 Open WebUI？ {#how-do-i-serve-open-webui-over-https-with-nginx}

Nginx 可让你完全控制 TLS、缓存和超时。如下各种配置均会转发发往 Open WebUI 的 WebSocket 升级请求、关闭缓冲、延长超时并提高请求体大小上限，详见[反向代理要求](/getting-started/advanced-topics/https/requirements)。每种配置的核心都是以下 `location` 块：

```nginx
location / {
    proxy_pass http://open-webui:8080;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
    proxy_read_timeout 1800;
    client_max_body_size 100M;
}
```

即使为浏览器启用了 HTTP/2，也应保留 `proxy_http_version 1.1`。使用 HTTP/1.1 向 Open WebUI 发起 WebSocket 升级更可靠。

## 应该选择哪种配置？ {#which-setup-should-i-follow}

- **Nginx Proxy Manager**：在 Docker 中运行，通过 Web 界面管理代理和 Let's Encrypt 证书。
- **Let's Encrypt**：在 Docker 中运行 Nginx，为公共域名提供受信任的证书。
- **自签名**：在 Docker 中运行 Nginx，适用于开发和内部使用。浏览器会显示证书警告。
- **Windows**：在 Windows 上使用 Nginx 和自签名证书，无需 Docker，适合通过 `pip` 安装的实例。

<Tabs>
  <TabItem value="NginxProxyManager" label="Nginx Proxy Manager">
    <NginxProxyManager />
  </TabItem>
  <TabItem value="letsencrypt" label="Let&#x27;s Encrypt">
    <LetsEncrypt />
  </TabItem>
  <TabItem value="selfsigned" label="自签名证书">
    <SelfSigned />
  </TabItem>
  <TabItem value="windows" label="Windows">
    <Windows />
  </TabItem>
</Tabs>

## 如何优化 Nginx 的流式传输和多用户支持？ {#how-do-i-tune-nginx-for-streaming-and-many-users}

此配置保持与 Open WebUI 的连接，将流式路由与可缓存的静态文件分开，并为各路由设置超时。请修改上游地址，添加你的 SSL 配置行。

```nginx
upstream openwebui {
    server 127.0.0.1:3000;
    keepalive 128;
    keepalive_timeout 1800s;
    keepalive_requests 10000;
}

server {
    listen 443 ssl http2;
    server_name chat.example.com;

    # SSL configuration...

    client_max_body_size 100M;           # uploads and saves of long chats
    proxy_buffer_size 128k;              # large headers, such as OAuth tokens
    proxy_buffers 4 256k;
    proxy_busy_buffers_size 256k;
    large_client_header_buffers 4 32k;

    # Never compress streaming types
    gzip on;
    gzip_types text/plain text/css application/javascript image/svg+xml;

    # API and the /openai and /ollama proxies: streaming
    location ~ ^/(api|openai|ollama)/ {
        proxy_pass http://openwebui;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        gzip off;
        proxy_buffering off;
        proxy_request_buffering off;
        proxy_cache off;
        tcp_nodelay on;
        add_header X-Accel-Buffering "no" always;
        add_header Cache-Control "no-store" always;

        proxy_connect_timeout 1800;
        proxy_send_timeout 1800;
        proxy_read_timeout 1800;
    }

    # Socket.IO: the server pings every 25s, so the socket stays open
    location ~ ^/(ws/|socket\.io/) {
        proxy_pass http://openwebui;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        gzip off;
        proxy_buffering off;
        proxy_cache off;

        proxy_connect_timeout 86400;
        proxy_send_timeout 86400;
        proxy_read_timeout 86400;
    }

    # Static files can be buffered and cached
    location /static/ {
        proxy_pass http://openwebui;
        proxy_buffering on;
        add_header Cache-Control "public, max-age=604800, immutable";
    }

    location / {
        proxy_pass http://openwebui;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 哪些设置会拖慢流式传输？ {#what-slows-down-streaming}

| 设置 | 影响 |
| :--- | :--- |
| `proxy_buffering on` | 等到缓冲区填满才发送响应 |
| 对 `application/json` 或 `text/event-stream` 启用 `gzip` | 为压缩而缓冲响应 |
| 对 `/api/` 启用 `proxy_cache` | 为永远不会复用的响应加上一层缓存 |
| `tcp_nodelay off` | 允许内核将小数据包的发送延迟最多 200 ms |
| 通过 HTTP/2 连接后端 | 可能导致流式传输提前结束，请保留 `proxy_http_version 1.1` |

### client_max_body_size 应设为多大？ {#how-large-should-client\_max\_body\_size-be}

`client_max_body_size` 对每个请求都有效，包括长聊天的保存请求。保存编辑后的消息、保存评分或使用**另存为副本**都会通过对 `/api/v1/chats/{id}` 的单个 `POST` 请求发送整个聊天。Nginx 默认为 `1m`，对超过上限的请求返回 `413 Request Entity Too Large`（参见 [`client_max_body_size`](https://nginx.org/en/docs/http/ngx_http_core_module.html#client_max_body_size)）。请将上限设得足以容纳最大的上传和最长的聊天。参见[重新加载后长聊天的编辑和评分丢失](/troubleshooting/broken-page-or-replies#edits-and-ratings-lost-after-reload-in-long-chats)。

## 如何缓存图片和静态文件？ {#how-do-i-cache-images-and-static-files}

缓存个人资料图片、模型头像和静态资源可降低后端负载。在 `http` 块中定义缓存区：

```nginx
proxy_cache_path /var/cache/nginx/openwebui levels=1:2
    keys_zone=OPENWEBUI_CACHE:10m max_size=1g inactive=60m use_temp_path=off;
proxy_cache_path /var/cache/nginx/openwebui_images levels=1:2
    keys_zone=OPENWEBUI_IMAGES:10m max_size=2g inactive=7d use_temp_path=off;
```

创建目录，将目录的所有者设为 Nginx 用户（`www-data`、`nginx` 或 `nobody`，使用 `ps aux | grep nginx` 检查）：

```bash
sudo mkdir -p /var/cache/nginx/openwebui /var/cache/nginx/openwebui_images
sudo chown -R www-data:www-data /var/cache/nginx
```

然后为图片和静态资源添加 location 块：

```nginx
# User and model profile images
location ~ ^/api/v1/(users/[^/]+/profile/image|models/model/profile/image)$ {
    proxy_pass http://openwebui;
    proxy_cache OPENWEBUI_IMAGES;
    proxy_cache_valid 200 302 1d;
    proxy_cache_valid 404 1m;
    proxy_cache_use_stale error timeout updating http_500 http_502 http_503 http_504;
    proxy_cache_lock on;
    proxy_cache_key "$request_uri$is_args$args$http_cookie$http_authorization";

    add_header Cache-Control "private, max-age=86400, stale-while-revalidate=604800" always;
    add_header X-Cache-Status $upstream_cache_status always;

    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location ~* \.(css|js|jpg|jpeg|png|gif|ico|svg|woff|woff2|ttf|otf|eot)$ {
    proxy_pass http://openwebui;
    proxy_cache OPENWEBUI_CACHE;
    proxy_cache_valid 200 302 60m;
    proxy_cache_valid 404 1m;
    proxy_cache_use_stale error timeout updating http_500 http_502 http_503 http_504;
    proxy_cache_lock on;

    add_header Cache-Control "public, max-age=2592000";
    add_header X-Cache-Status $upstream_cache_status;
}
```

绝不要缓存 `/api/v1/auths/`、`/oauth/`、其他 `/api/` 响应或 `/ws/`。缓存认证响应会导致登录故障，还可能把一个用户的会话发给另一个用户。请为这些路径使用以下配置：

```nginx
proxy_no_cache 1;
proxy_cache_bypass 1;
add_header Cache-Control "no-store, no-cache, must-revalidate";
```

开发者工具中的 `X-Cache-Status` 标头会显示 `HIT`、`MISS`、`EXPIRED` 或 `BYPASS`。如果将图片缓存时间设为一天，用户更换头像后，最多可能继续看到旧头像一天。若这会造成问题，请缩短 `proxy_cache_valid`，或使用 `rm -rf /var/cache/nginx/openwebui_images/*` 清理缓存。
