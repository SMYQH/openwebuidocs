---
sidebar_position: 3
title: "将 Open WebUI 作为应用安装"
---

# 将 Open WebUI 作为应用安装 {#open-webui-as-an-app}

每个 Open WebUI 实例都是一个**渐进式 Web 应用（Progressive Web App, PWA）**。你可以直接从浏览器把它安装为手机、平板或桌面上的独立应用，无需单独下载。

## 你将得到 {#what-you-get}

- 出现在主屏幕、任务栏或 Dock 上的**应用图标**
- **全屏体验**，没有浏览器工具栏或地址栏
- 桌面端为**独立窗口**，移动端为全屏
- **与浏览器分离**，拥有独立的窗口和任务入口
- 在“设置 > 通知”中开启 **浏览器通知**后，回复完成、频道消息和日历提醒可触发**浏览器通知**。应用关闭后不会发送。Android 上的 Chrome 不允许这类通知，因此只显示应用内通知。如果管理员启用了用户 Webhook，也可以将这些通知发送到 Webhook。参阅[通知](/features/chat/#notifications)。

---

## 在你的设备上安装 {#install-on-your-device}

### Chrome / Edge（桌面） {#chrome--edge-desktop}

1. 在 Chrome 或 Edge 中打开你的 Open WebUI 实例。
2. 点击地址栏中的**安装图标**（⊕），或前往 **菜单 → 安装 Open WebUI**。
3. 点击**安装**。

Open WebUI 随后会出现在你的应用启动器中，并以独立窗口运行。

### Chrome (Android) {#chrome-android}

1. 在 Chrome 中打开你的 Open WebUI 实例。
2. 点击**菜单（⋮）→ 添加到主屏幕**或**安装应用**。
3. 点击**安装**。

### Safari (iPhone / iPad) {#safari-iphone--ipad}

1. 在 Safari 中打开你的 Open WebUI 实例。
2. 点击**分享按钮**（↑）。
3. 向下滚动并点击**添加到主屏幕**。
4. 点击**添加**。

:::info
Safari 是 iOS 上唯一支持 PWA 安装的浏览器。iOS 上的 Chrome 和 Firefox 无法安装 PWA。
:::

### Firefox (Android) {#firefox-android}

1. 在 Firefox 中打开你的 Open WebUI 实例。
2. 点击**菜单（⋮）→ 安装**。

---

## 自定义 PWA（管理员） {#customizing-the-pwa-admins}

管理员可使用 [`EXTERNAL_PWA_MANIFEST_URL`](/reference/env-configuration#external_pwa_manifest_url) 环境变量指向自定义清单，以设置 PWA 的应用名称、图标和主题色。每次收到 `/manifest.json` 请求时，服务器都会自行获取该 URL，因此该 URL 必须能从服务器访问。未设置时，清单使用 `WEBUI_NAME` 作为应用名称，非默认名称会加上 ` (Open WebUI)`，图标则使用 Open WebUI 标志。
