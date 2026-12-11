---
sidebar_position: 3
title: "使用 Tailscale 配置 HTTPS"
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# 如何使用 Tailscale 从手机或笔记本电脑访问 Open WebUI？ {#how-do-i-reach-open-webui-from-my-phone-or-laptop-with-tailscale}

Tailscale 是远程访问家中或办公室实例的推荐方式。它将你的设备加入同一个私有网络（tailnet），给服务器分配一个主机名，例如 `my-server.tail1234.ts.net`，并为其签发受信任的证书。实例完全无需暴露到互联网。

在运行 Open WebUI 的机器上执行：

```bash
sudo tailscale up
sudo tailscale serve --bg 8080
```

从任何已登录同一 tailnet 的设备打开 `https://my-server.tail1234.ts.net`。`tailscale status` 会显示主机名。

## 首先需要准备什么？ {#what-do-i-need-first}

- 让 Open WebUI 在服务器上的 `8080` 端口监听。如果使用了其他宿主机端口映射，例如 `-p 3000:8080`，则使用映射后的端口。
- 一个 Tailscale 账户，可在 [tailscale.com](https://tailscale.com) 免费注册供个人使用。
- 在服务器和每台要连接的设备上安装 Tailscale：

<Tabs>
  <TabItem value="linux" label="Linux" default>

```bash
curl -fsSL https://tailscale.com/install.sh | sh
```

  </TabItem>
  <TabItem value="mac" label="macOS">

从 [Mac App Store](https://apps.apple.com/app/tailscale/id1475387142) 安装，或运行 `brew install tailscale`。

  </TabItem>
  <TabItem value="windows" label="Windows">

从 [tailscale.com/download](https://tailscale.com/download/windows) 下载。

  </TabItem>
</Tabs>

在手机上从 App Store 或 Google Play 安装 Tailscale 应用。

## 为什么 `tailscale serve` 会提示启用 HTTPS？ {#why-does-tailscale-serve-ask-me-to-enable-https}

只有在[管理控制台的 DNS 页面](https://login.tailscale.com/admin/dns)开启 **MagicDNS** 和 **HTTPS Certificates** 后，Tailscale 才会签发证书。第一次运行 `tailscale serve` 时会打印指向该页面的链接。启用这两项后再次运行命令。

即使不使用 `serve`，也可以访问 `http://my-server.tail1234.ts.net:8080` 上的 Open WebUI。WireGuard 会对流量加密，但浏览器不会将其视为安全上下文。因此，使用麦克风和剪贴板功能需要通过 HTTPS 地址访问。

## 如何告诉 Open WebUI 它的访问地址？ {#how-do-i-tell-open-webui-its-address}

将 `WEBUI_URL` 设为 HTTPS 地址，使 SSO 回调和通知链接指向该地址：

```bash
docker run -d -p 8080:8080 \
  -e WEBUI_URL=https://my-server.tail1234.ts.net \
  -v open-webui:/app/backend/data \
  --name open-webui ghcr.io/open-webui/open-webui:main
```

首次启动后，请在**设置 > 常规**中修改。`tailscale serve` 已支持转发 WebSocket 和流式响应，无需其他代理设置。

## tailnet 之外的用户能访问吗？ {#can-people-outside-my-tailnet-reach-it}

Tailscale Funnel 会将同一个地址发布到互联网：

```bash
sudo tailscale funnel --bg 8080
```

此时任何拥有链接的人都能访问登录页。启用之前，请在**设置 > 身份验证**中关闭注册或要求注册审批，并确保所有账户均使用高强度密码。使用 `sudo tailscale funnel --https=443 off` 关闭此功能。

有关 Tailscale 登录（SSO）和 Docker Compose sidecar 配置，参见 [Tailscale 集成](/tutorials/auth-sso/tailscale)。

## 快速参考 {#quick-reference}

| 任务 | 命令 |
| :--- | :--- |
| 加入 tailnet | `sudo tailscale up` |
| 显示主机名 | `tailscale status` |
| 通过 HTTPS 向 tailnet 提供服务 | `sudo tailscale serve --bg 8080` |
| 查看正在提供哪些服务 | `tailscale serve status` |
| 停止提供服务 | `sudo tailscale serve --https=443 off` |
| 发布到互联网 | `sudo tailscale funnel --bg 8080` |
