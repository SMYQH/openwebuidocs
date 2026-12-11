---
sidebar_position: 5
title: "通过 ngrok 启用 HTTPS"
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# 如何使用 ngrok 快速获得 HTTPS 链接？ {#how-do-i-get-a-quick-https-link-with-ngrok}

ngrok 只需一条命令就能把一个公共 HTTPS 地址转发到本地 Open WebUI。可用于演示，也可测试语音通话等需要 HTTPS 的功能：

```bash
ngrok http 8080
```

ngrok 会打印地址，例如 `https://a1b2-203-0-113-42.ngrok-free.app`。隧道运行时，任何拥有链接的人都可以访问登录页。请先在**设置 > 身份验证**中关闭开放注册，用完后按 `Ctrl+C` 停止隧道。如果只需从自己的设备访问实例，[Tailscale](/getting-started/advanced-topics/https/tailscale)可让实例保持私有。要长期提供公共站点，请使用 [Cloudflare Tunnel](/getting-started/advanced-topics/https/cloudflare-tunnel) 或反向代理。

## 如何安装并登录？ {#how-do-i-install-and-sign-in}

<Tabs>
  <TabItem value="mac" label="macOS" default>

```bash
brew install ngrok
```

  </TabItem>
  <TabItem value="linux" label="Linux">

```bash
curl -sSL https://ngrok-agent.s3.amazonaws.com/ngrok-v3-stable-linux-amd64.tgz \
  | sudo tar xz -C /usr/local/bin
```

  </TabItem>
  <TabItem value="windows" label="Windows">

```powershell
choco install ngrok
```

也可以从 [ngrok.com/download](https://ngrok.com/download) 下载。

  </TabItem>
</Tabs>

在 [ngrok.com](https://ngrok.com) 创建免费账户，从[控制面板](https://dashboard.ngrok.com/get-started/your-authtoken)复制身份验证令牌并添加：

```bash
ngrok config add-authtoken YOUR_AUTH_TOKEN
```

## 如何保持地址不变？ {#how-do-i-keep-the-same-address}

在 [ngrok 控制面板](https://dashboard.ngrok.com)的 **Domains** 中预留一个域名，再用该域名启动隧道：

```bash
ngrok http 8080 --url=your-name.ngrok-free.app
```

然后设置一次 `WEBUI_URL`，使 SSO 回调和通知链接使用该地址：

```bash
docker run -d -p 8080:8080 \
  -e WEBUI_URL=https://your-name.ngrok-free.app \
  -v open-webui:/app/backend/data \
  --name open-webui ghcr.io/open-webui/open-webui:main
```

如果没有预留域名，每次重启时地址都可能变化，需要同步调整 `WEBUI_URL`。首次启动后请在**设置 > 常规**中修改。

## ngrok 有哪些额外限制？ {#what-limits-does-ngrok-add}

- 免费套餐的访客首次访问时会看到 ngrok 警告页面。API 客户端可以发送 `ngrok-skip-browser-warning` 标头来跳过该页面。
- 免费套餐限制请求数和带宽。隧道还会增加延迟，并依赖机器上的 ngrok 代理持续运行。
- `http://localhost:4040` 会显示经过隧道的每条请求，有助于诊断故障。

ngrok 无需额外设置即可转发 WebSocket 和流式响应。所有代理都需要的设置见[反向代理要求](/getting-started/advanced-topics/https/requirements)。
