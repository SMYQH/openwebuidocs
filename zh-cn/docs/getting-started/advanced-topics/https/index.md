---
sidebar_position: 1
title: "HTTPS 与反向代理"
---

# 如何通过 HTTPS 访问 Open WebUI？ {#how-do-i-put-open-webui-behind-https}

根据需要访问实例的人员选择方案。如果只需从自己的设备访问家中的实例，可使用 [Tailscale](/getting-started/advanced-topics/https/tailscale)，实例完全无需暴露到互联网。

```bash
sudo tailscale serve --bg 8080
```

| 方案 | 适用场景 | 证书 |
| :--- | :--- | :--- |
| [Tailscale](/getting-started/advanced-topics/https/tailscale) | 通过自己的设备私下访问家中或办公室的实例 | 自动 |
| [Cloudflare Tunnel](/getting-started/advanced-topics/https/cloudflare-tunnel) | 无需开放端口即可提供公共访问 | 自动（Cloudflare 边缘节点） |
| [ngrok](/getting-started/advanced-topics/https/ngrok) | 快速创建演示或测试链接 | 自动（ngrok 边缘节点） |
| [Caddy](/getting-started/advanced-topics/https/caddy) | 有域名的服务器，配置量最少 | 自动（Let's Encrypt） |
| [Nginx](/getting-started/advanced-topics/https/nginx) | 有域名的服务器，需要完整控制 | Let's Encrypt、自签名或 Nginx Proxy Manager |
| [HAProxy](/getting-started/advanced-topics/https/haproxy) | 在多个实例之间分配流量 | Let's Encrypt |
| [Apache、Synology DSM、IIS](/getting-started/advanced-topics/https/apache) | 已有的 Web 服务器或 NAS | 手动 |
| 云负载均衡器（AWS ALB、GCP、Azure） | 云部署 | 由提供商管理 |

无论选择哪种方案，代理都必须转发 WebSocket、关闭缓冲，并允许耗时较长的请求和大文件上传。[反向代理要求](/getting-started/advanced-topics/https/requirements)列出了各项设置及对应的 Open WebUI 变量（`WEBUI_URL`、`CORS_ALLOW_ORIGIN` 和安全 Cookie）。

## 为什么需要 HTTPS？ {#why-do-i-need-https-at-all}

HTTPS 会加密传输中的聊天内容、凭据和上传数据。浏览器还要求在安全上下文中使用部分功能，即通过 HTTPS 或 `localhost` 访问：

- **语音通话**和语音输入都需要麦克风。
- `{{CLIPBOARD}}` 和 `{{USER_LOCATION}}` [提示词变量](/features/prompts#system-variables)需要剪贴板和定位 API。使用普通的 `http://` 时，Open WebUI 会显示 `Failed to read clipboard contents` 或 `Location access not allowed`，`{{CLIPBOARD}}` 会原样留在提示词中，`{{USER_LOCATION}}` 则会变成 `LOCATION_UNKNOWN`。

剪贴板 API 不可用时，复制按钮会改用另一种方法。因此，即使未启用 HTTPS，也能复制。
