---
sidebar_position: 4
title: "使用 Cloudflare Tunnel 配置 HTTPS"
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# 如何使用 Cloudflare Tunnel 发布 Open WebUI？ {#how-do-i-publish-open-webui-with-cloudflare-tunnel}

Cloudflare Tunnel（`cloudflared`）从你的机器向 Cloudflare 建立出站连接，由后者 在你的域名上通过 HTTPS 提供站点。它支持 NAT 后的部署，无需开放端口或管理证书。得到的是一个公共地址，互联网上的任何人都能访问登录页。因此，请在前面加上 [Cloudflare Access](#how-do-i-restrict-who-can-reach-it)，或至少在**设置 > 身份验证**中关闭开放注册。如果只有你和自己的设备需要访问，[Tailscale](/getting-started/advanced-topics/https/tailscale)可让实例保持私有。

使用 Docker Compose 和隧道令牌是最快的配置方法：

```yaml
services:
  open-webui:
    image: ghcr.io/open-webui/open-webui:main
    volumes:
      - open-webui:/app/backend/data
    environment:
      - WEBUI_URL=https://chat.your-domain.com
    restart: unless-stopped

  cloudflared:
    image: cloudflare/cloudflared:latest
    command: tunnel --no-autoupdate run --token YOUR_TUNNEL_TOKEN
    restart: unless-stopped

volumes:
  open-webui:
```

你需要一个 Cloudflare 账户（免费）和一个由 Cloudflare 管理 DNS 的域名。

## 如何在控制面板中创建隧道？ {#how-do-i-create-the-tunnel-in-the-dashboard}

1. 进入 [**Zero Trust > Networks > Connectors**](https://dash.cloudflare.com/?to=/:account/one/networks/connectors)，点击 **Create a tunnel**，然后选择 **Cloudflared**。
2. 为隧道命名，例如 `open-webui`。下一屏的安装命令中包含令牌（以 `eyJ` 开头）。将令牌粘贴到上面的 Compose 文件，或在宿主机上运行安装命令。
3. 添加 **Public Hostname**。子域名填 `chat`，域名填你的域名，服务类型选 `HTTP`。如果 `cloudflared` 在同一个 Compose 栈中运行，URL 填 `open-webui:8080`。如果它在宿主机运行，填 `localhost:8080`。
4. 保存。Cloudflare 会创建 DNS 记录。打开 `https://chat.your-domain.com`。

Compose 配置中的 `open-webui` 服务无需 `ports` 条目，因为 `cloudflared` 会通过 Compose 网络访问它。

## 如何改用 CLI 配置？ {#how-do-i-set-it-up-from-the-cli-instead}

这种方式适用于无图形界面的服务器，或需要将配置保存在文件中的场景。

<Tabs>
  <TabItem value="linux" label="Linux" default>

```bash
curl -sSL https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 \
  -o /usr/local/bin/cloudflared && chmod +x /usr/local/bin/cloudflared
```

  </TabItem>
  <TabItem value="mac" label="macOS">

```bash
brew install cloudflared
```

  </TabItem>
  <TabItem value="windows" label="Windows">

```powershell
winget install Cloudflare.cloudflared
```

  </TabItem>
</Tabs>

```bash
cloudflared tunnel login                 # authorize in the browser
cloudflared tunnel create open-webui     # prints the tunnel ID
cloudflared tunnel route dns open-webui chat.your-domain.com
```

创建 `~/.cloudflared/config.yml`：

```yaml
tunnel: YOUR_TUNNEL_ID
credentials-file: /home/YOUR_USER/.cloudflared/YOUR_TUNNEL_ID.json

ingress:
  - hostname: chat.your-domain.com
    service: http://localhost:8080
  - service: http_status:404
```

使用 `cloudflared tunnel run open-webui` 启动隧道。要让它在重启后继续运行：

```bash
sudo cloudflared service install
sudo systemctl enable --now cloudflared
```

为 Open WebUI 设置 `WEBUI_URL=https://chat.your-domain.com`，使 SSO 回调和通知链接使用公共地址。首次启动后，请在**设置 > 常规**中修改此项。

## 如何限制访问人员？ {#how-do-i-restrict-who-can-reach-it}

Cloudflare Access 会在 Open WebUI 前增加一道 Cloudflare 登录验证，使外人无法看到你的登录页：

1. 进入 [**Zero Trust > Access controls > Applications**](https://dash.cloudflare.com/?to=/:account/one/access-controls/apps)，创建一个 **Self-hosted** 应用。
2. 将公共主机名设为 `chat.your-domain.com`。
3. 添加访问策略。例如，只允许电子邮箱以 `@your-company.com` 结尾的用户访问。

## Cloudflare 有哪些额外限制？ {#what-limits-does-cloudflare-add}

Cloudflare 无需额外设置即可转发 WebSocket 和流式响应。[Cloudflare 连接限制](https://developers.cloudflare.com/fundamentals/reference/connection-limits/)中有两项会影响 Open WebUI：

- 如果 100 秒内未开始响应，请求会因 `524` 失败。流式聊天回复不受影响，但处理大文件上传等耗时较长的非流式请求可能触发此限制。
- Free 和 Pro 套餐的请求体上限为 100 MB。更大的上传请求会因 `413` 失败。

所有代理都需要的设置见[反向代理要求](/getting-started/advanced-topics/https/requirements)。
