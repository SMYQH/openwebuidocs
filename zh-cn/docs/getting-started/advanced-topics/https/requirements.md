---
sidebar_position: 2
title: "反向代理要求"
---

# Open WebUI 对反向代理有哪些要求？ {#what-must-a-reverse-proxy-do-for-open-webui}

位于 Open WebUI 前面的任何代理、隧道或负载均衡器都需要以下设置。此处以 nginx 配置为例。Caddy、HAProxy、Apache、IIS 和隧道的等效配置见 [HTTPS 指南](/getting-started/advanced-topics/https)。

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_buffering off;
    proxy_read_timeout 300s;
    client_max_body_size 100M;
}
```

## 要求 {#requirements}

| 要求 | 原因 | nginx 配置示例 |
| :--- | :--- | :--- |
| 转发 `/ws/socket.io` 上的 WebSocket 升级请求 | Web 界面通过 `/ws/socket.io` 上的 Socket.IO 流式传输聊天回复和实时更新。浏览器默认只使用 WebSocket，不会回退到轮询。如果代理丢弃升级请求，页面仍能加载，但无法接收回复。 | `proxy_http_version 1.1;` `proxy_set_header Upgrade $http_upgrade;` `proxy_set_header Connection "upgrade";` |
| 关闭响应缓冲 | API 客户端从 `/api/chat/completions`、`/openai/*` 和 `/ollama/*` 读取流式响应。启用缓冲的代理会分批发送响应，或等到结束后一次性发送。 | `proxy_buffering off;` |
| 允许耗时较长的请求 | 流式补全、上传并处理文件、抓取网页和转录都可能需要数分钟。超时至少设为 300 秒。Socket.IO 连接每 25 秒发一次 ping，因此空闲超时超过约 45 秒就能保持连接。 | `proxy_read_timeout 300s;` |
| 允许较大的请求体 | 设置最大上传大小（**设置 > 文档**，或使用 `FILE_MAX_SIZE`，未设置时回退到 `RAG_FILE_MAX_SIZE`）之前，Open WebUI 无上传大小限制。因此返回 `413` 的是代理的请求体限制。保存消息编辑或评分时，整个聊天会在单个请求中发送。限制过低也会导致[长聊天中的更改丢失](/troubleshooting/broken-page-or-replies#edits-and-ratings-lost-after-reload-in-long-chats)。nginx 默认为 `1m`。 | `client_max_body_size 100M;` |
| 传递 `Host` 和转发标头 | 未设置重定向 URI 时，SSO 回调 URL 根据 `Host` 和 `X-Forwarded-Proto` 构建。审计日志中的客户端 IP 来自 `X-Forwarded-For`。除非使用 `FORWARDED_ALLOW_IPS` 指定代理地址，否则 Open WebUI 会信任任何对端提供的这些标头。 | `proxy_set_header Host $host;` `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;` `proxy_set_header X-Forwarded-Proto $scheme;` |
| 从主机名的根路径提供服务 | 前端会从域名根路径请求 `/api/...`、`/ws/socket.io` 和 `/_app/...`，且没有基础路径设置。请使用 `chat.example.com` 这样的主机名，避免使用 `example.com/openwebui/`（参见 [常见问题](/faq#q-can-i-serve-open-webui-under-a-subpath-such-as-examplecomopenwebui)）。 | `location / { ... }` |

## 配置代理时应调整 Open WebUI 的哪些设置？ {#which-open-webui-settings-go-with-the-proxy}

| 设置 | 设置值 |
| :--- | :--- |
| `WEBUI_URL` | 实例的公共 URL，例如 `https://chat.example.com`。通知和 webhook 事件中的链接会使用此地址。留空时，SSO 重定向会使用请求自身的 URL。此项为[持久化配置](/reference/env-configuration)，首次启动后请在**设置 > 常规**中修改。 |
| `CORS_ALLOW_ORIGIN` | 默认为 `*`，因此不设置此项绝不会导致 WebSocket 故障。若设置，请填入准确的公共源（协议、主机和端口）。若值中缺少该源，例如服务使用 `https://`，却只填写 `http://` 条目，Socket.IO 连接将失败。多个源以 `;` 分隔。 |
| `WEBUI_AUTH_COOKIE_SECURE`、`WEBUI_SESSION_COOKIE_SECURE` | 前置代理启用 TLS 后，将两者均设为 `true`，使 Cookie 仅通过 HTTPS 发送。 |
| `ENABLE_WEBSOCKET_SUPPORT` | 仅当代理无法转发 WebSocket 时才设为 `false`。服务器和浏览器随即改用 HTTP 长轮询。[Tether](/ecosystem/tether) 和[加密聊天](/features/channels/encrypted-chats)依赖 WebSocket，将停止工作。 |
| `WEBSOCKET_MANAGER=redis`、`REDIS_URL` | 代理在多个实例间均衡流量，或 `UVICORN_WORKERS` 大于 1 时必需。否则 Socket.IO 状态只保存在单个进程内。还应使用共享数据库，并让所有实例使用相同的 `WEBUI_SECRET_KEY`。参见[扩展部署](/getting-started/advanced-topics/scaling)。 |

## 健康检查应请求哪些端点？ {#what-should-health-checks-hit}

Web 服务器能够响应时，`/health` 返回 `200`（存活探测）。在启动完成且数据库及已配置的 Redis 能够响应之前，`/ready` 返回 `503`（就绪探测）。

## 如何检查 WebSocket 是否正常？ {#how-do-i-check-the-websocket-works}

打开**开发者工具 > 网络**，按 **WS** 筛选，然后重新加载页面。正常情况下，可看到发往 `/ws/socket.io/` 的请求，状态为 `101 Switching Protocols`。如果显示 `400`、请求失败，或控制台出现 `connect_error`，说明代理未转发升级请求。
