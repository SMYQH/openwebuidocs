---
sidebar_position: 6
title: "使用 Caddy 配置 HTTPS"
---

# 如何使用 Caddy 通过 HTTPS 提供 Open WebUI？ {#how-do-i-serve-open-webui-over-https-with-caddy}

Caddy 会自行获取和续期 Let's Encrypt 证书。如果 Open WebUI 监听 `8080` 端口，且域名的 DNS `A` 记录指向服务器，`/etc/caddy/Caddyfile` 的完整内容如下：

```caddyfile
chat.example.com {
	reverse_proxy localhost:8080
}
```

用 `sudo systemctl reload caddy` 重新加载配置，再打开 `https://chat.example.com`。要让 Let's Encrypt 验证域名，必须允许从互联网访问 80 和 443 端口。

Caddy 默认转发 WebSocket、直接发送流式响应而不缓冲，并设置 `X-Forwarded-For` 和 `X-Forwarded-Proto`，因此这段配置符合[反向代理要求](/getting-started/advanced-topics/https/requirements)。为 Open WebUI 设置 `WEBUI_URL=https://chat.example.com`。

## 如何在 Ubuntu 上从头配置？ {#how-do-i-set-this-up-from-scratch-on-ubuntu}

1. 从 [Docker 的 apt 仓库](https://docs.docker.com/engine/install/ubuntu/#install-using-the-repository)安装 Docker Engine 和 Compose 插件：

    ```bash
    sudo apt-get install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    ```

2. 创建 `~/open-webui/docker-compose.yml`。将端口绑定到 `127.0.0.1`，使 Open WebUI 只能通过 Caddy 访问：

    ```yaml
    services:
      open-webui:
        image: ghcr.io/open-webui/open-webui:main
        container_name: open-webui
        ports:
          - "127.0.0.1:8080:8080"
        volumes:
          - ./data:/app/backend/data
        environment:
          - WEBUI_URL=https://chat.example.com
        restart: unless-stopped
    ```

3. 运行 `cd ~/open-webui && docker compose up -d` 启动。
4. 按照 [Caddy 的 Ubuntu 安装说明](https://caddyserver.com/docs/install#debian-ubuntu-raspbian)安装 Caddy，将上方的 Caddyfile 保存到 `/etc/caddy/Caddyfile`，然后重新加载 Caddy。

以后需要更新时，在 `~/open-webui` 中运行 `docker compose pull && docker compose up -d`。`./data` 中的数据会保留。

## 如何在 Caddy 中添加安全标头？ {#how-do-i-add-security-headers-in-caddy}

建议通过环境变量让 Open WebUI 自行设置安全标头（参见[安全标头](/getting-started/advanced-topics/hardening#security-headers)）。如果同一个 Caddy 实例服务多个应用，或你无法更改 Open WebUI 的环境变量，则改在 Caddy 中设置。只在一层设置标头。浏览器会取多个 `Content-Security-Policy` 标头的交集，对重复的 `Strict-Transport-Security` 或 `X-Frame-Options` 标头则各有不同的处理方式。

```caddyfile
chat.example.com {
	header {
		Strict-Transport-Security "max-age=31536000; includeSubDomains"
		X-Frame-Options "DENY"
		X-Content-Type-Options "nosniff"
		Referrer-Policy "strict-origin-when-cross-origin"
		Permissions-Policy "camera=(), microphone=(self), geolocation=()"
		-Server
	}

	reverse_proxy localhost:8080
}
```

- **HSTS 难以撤销。** 配置为一年的 `max-age` 再加上 `includeSubDomains`，会让所有已访问的浏览器在一年内拒绝该域名及其所有子域名上的普通 HTTP 请求。先用 `max-age=300`，直到 HTTPS 在所有位置均可用。除非你打算近乎永久启用，否则不要添加 `preload`。
- 上方的 **Permissions-Policy** 允许 Open WebUI 自身使用麦克风，这是语音输入和语音通话所必需的。使用摄像头拍摄时，也要设置 `camera=(self)`。
- **Content-Security-Policy** 取决于所用的插件、嵌入内容和提供商，因此请在应用中使用 `CONTENT_SECURITY_POLICY` 设置，并先用 `CONTENT_SECURITY_POLICY_REPORT_ONLY` 测试。
- `-Server` 会移除 Caddy 添加的 `Server` 标头。

重新加载后检查结果：

```bash
curl -sI https://chat.example.com | grep -E "Strict-Transport|X-Frame|X-Content|Referrer|Permissions"
```
