---
sidebar_position: 3
title: "构建和预览网站"
---

# 构建和预览网站 {#build-and-preview-websites}

Open Terminal 可以构建网站、启动服务器，并在浏览器标签页实时显示网站。所有操作都在 Open WebUI 内完成。告诉 AI 要修改什么，然后刷新查看结果。

---

## 工作原理 {#how-it-works}

1. 你要求 AI 创建一个网站（或 Web 应用、落地页，或任何基于 Web 的内容）
2. AI 创建文件并启动 Web 服务器
3. Open Terminal **自动检测**运行中的服务器
4. 可以从**端口**列表打开网站。该列表位于[浏览器标签页](#the-browser-tab)
5. 你提出修改要求，AI 编辑文件，再由你刷新页面

![AI 正在检查 8080 端口的状态页面是否响应，并对其进行总结](/images/open-terminal-ai-web-dev.png)

---

## "给我做一个落地页" {#make-me-a-landing-page}

> **你：** 为我的摄影业务创建一个落地页。包含一个作品集、一个关于部分和一个联系表单。

AI 会创建 HTML、CSS 和 JavaScript 文件，并启动 Web 服务器。页面便会出现在**端口**列表中，呈现完整的效果。

![文件浏览器显示已创建的 HTML 文件](/images/open-terminal-ai-web-dev-files.png)

---

## "更改颜色和布局" {#change-the-colors-and-layout}

页面上线后，只需继续对话即可迭代：

> **你：** 将背景设为深色，使用更温暖的配色方案。将作品集移到关于部分的上方。

AI 会编辑 CSS 和 HTML 文件。请重新加载浏览器标签页以查看更改。

---

## "给我做一个交互式的东西" {#build-me-something-interactive}

AI 可以创建交互式 Web 应用程序，而不仅仅是静态页面：

> **你：** 构建一个在浏览器中运行的简单计算器。

![AI 为交互式应用创建和运行代码](/images/open-terminal-ai-code-execution.png)

---

## "帮我修复我的网站" {#help-me-fix-my-website}

有现有的网站需要修复或更改？上传文件并提问：

> **你：** *(通过文件浏览器上传 HTML/CSS 文件)*<br/>
> 联系表单无法提交。你能修复它吗？

AI 读取你的代码，找出并修复问题，然后由你在浏览器标签页中验证。

![AI 识别并修复代码错误](/images/open-terminal-ai-debug-fix.png)

---

## 端口检测的工作原理 {#how-port-detection-works}

无需进行任何特殊操作，服务器就会自动显示。幕后原理：

1. AI 启动一个 Web 服务器（如 `python -m http.server 3000` 或任何其他服务器）
2. Open Terminal 监控新的网络端口
3. 当检测到服务器正在运行时，它将端口报告给 Open WebUI
4. 浏览器标签页的**端口**列表中显示了这一点，而 Open WebUI 通过其自身的连接对流量进行代理

:::tip 多个服务器
如果 AI 启动了多个服务器，例如端口 3000 上的前端和后端 API（端口 5000），每个服务器都会在**端口**列表中各占一行。可在不同的浏览器标签页中分别打开。
:::

## 浏览器标签页 {#the-browser-tab}

如果终端支持浏览器会话，可以打开 **+** 菜单（位于**标签页**栏），选择**浏览器**。起始页会列出终端正在提供服务的**端口**。点击端口即可加载，也可直接输入任意 http 或 https 地址。

选项菜单（**...**）用于选择页面加载方式。**Chrome** 在终端上运行 Chrome，并将画面实时传到标签页，提供**移动视图**和画质设置。**代理**通过终端加载页面。终端支持时，新的浏览器标签页默认使用 Chrome，否则使用代理。如果 Chrome 出现故障，标签页会切换到代理并显示 **Chrome failed. Switched to Proxy.**。如果你或终端失去访问权限，正在运行的会话会结束。

## 桌面标签页 {#the-desktop-tab}

在支持该功能的终端上，**+** 菜单还提供 **Desktop**。它显示终端的桌面，可用鼠标和键盘操作，也支持粘贴。如果远程桌面没有自己的剪贴板，系统会将粘贴的文本逐字输入。点击相应按钮可打开全屏视图。如果终端提供桌面音频，点击扬声器按钮（**Unmute** / **Mute**）可播放或静音。

## 还可以尝试这些 {#more-things-to-try}

- **[从对话中运行代码 →](./code-execution.md)**：AI 编写、运行并调试代码
- **[分析文档与数据 →](./file-analysis.md)**：电子表格、PDFs、Word 文档及邮件
- **[自动化任务 →](./system-automation.md)**：文件管理、备份、批量操作
