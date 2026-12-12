---
title: "Open WebUI Tether"
description: "让你的 AI 在你自己的电脑上干活，用手机查看结果，并接入你自己的模型与工具。Tether 提供 macOS、Windows 和 Linux 版本。"
sidebar_position: 3
---

# Open WebUI Tether

**即使你不在电脑前，也能让 AI 在你的电脑上工作。**

让它把一个文件夹中的导出文件整理成报告、修复项目中的错误，或整理你的文件。你可以用手机查看结果，回到电脑前再处理它创建的文件。

Tether 是将你的电脑连接到 Open WebUI 的桌面应用。它让你在聊天中使用电脑上的文件、工具和本地模型，并可通过工作区沙箱限制 AI 的工作范围。

**[下载 macOS、Windows 和 Linux 版本](https://github.com/open-webui/tether/releases/latest)** · **[开始使用](#get-started)**

## 触手可及的工作区 {#your-workspace-within-reach}

项目的依赖已就绪，文档已归档，工具也已安装。Tether 让 AI 通过 **Open Terminal** 在这个环境中工作。你可以在 Open WebUI 中查看命令执行过程、检查文件并提出修改请求。也可以先在终端环境中安装并登录[受支持的智能体，例如 Claude Code 和 Codex](/getting-started/quick-start/connect-an-agent)，再使用它们。

在另一台设备上打开同一个 Open WebUI 实例，用同一个账户登录，再从终端菜单的 **Your devices** 中选择你的电脑。任务会在已连接的电脑上运行。团队成员各自将设备连接到共享 Open WebUI 实例上的个人账户。

Tether 是向外连接的，所以你不需要入站端口，也不需要路由器端口转发。让电脑保持唤醒、联网并运行 Tether。启用 **Run in background**，这样关闭窗口后仍能保持连接；再在 Open WebUI 中开启 **Browser Notifications**，聊天完成或失败时就能收到提醒。系统层面也要允许通知。

## 询问你屏幕上的内容 {#ask-about-whats-on-your-screen}

遇到不认识的报错、看不懂的图表，或其他难以从头描述的屏幕内容，都可以直接提问。

按下 **Cmd+Shift+I**（macOS）或 **Ctrl+Shift+I**（Windows 和 Linux），在当前应用上方打开**Spotlight**。截取屏幕区域或附上剪贴板中的图像，输入问题并发送至 Open WebUI。如需分析截图，请使用支持图像的模型。可在 **Tether 设置 > 常规**中自定义快捷键。

## 给它一个可以工作的文件夹 {#give-it-a-folder-to-work-in}

Tether 的可选**工作空间沙箱**允许你指定任务可用的文件范围。操作系统将 Open Terminal 及其命令的访问范围限制在所选工作空间、临时存储和所需的程序文件内。沙箱中的命令默认无法访问网络，可在任务需要时启用。

沙箱在**macOS 和受支持的 Windows 设备**上原生运行，无需 Docker 或虚拟机。**不支持 Linux**。在 **Tether 设置 > Open Terminal > 沙箱**中选择**限制文件访问**，选择文件夹，再点击**应用并重启**。Tether 会在启动之前检查限制是否生效。请等待**沙箱已启用**状态。

<details>
<summary>Sandbox scope</summary>

工作区内的文件仍然可以被修改或删除。该 Tether 安装中的所有 WebUI 连接共享同一个选定文件夹。沙箱生效期间，浏览器控制、桌面控制和直接 HTTP 访问都会被禁用。

本地 MCP 命令、单独连接的终端和**主机 Shell（不受限制）** 都在沙箱之外。该沙箱只限制 Open Terminal 的访问范围。平台支持和进程生命周期的详情见[沙箱指南](https://github.com/open-webui/tether/blob/main/docs/sandbox.md)。

</details>

## 接入你自己的模型和工具 {#bring-your-own-models-and-tools}

可将运行在 Ollama 或 LM Studio 上的模型接入 Open WebUI。将已安装的 MCP 服务器提供的工具带入聊天，或通过 OpenAPI 连接内部服务。在 **Tether 设置 > 集成**中添加这些连接。Tether 利用现有连接从你的计算机访问它们。本地 MCP 命令无需独立的 HTTP 桥接。参见[MCP 设置指南](https://github.com/open-webui/tether/blob/main/docs/mcp.md)。

对于浏览器相关的工作，Open Terminal 可以使用独立的 Chrome 配置文件，或者在你开启远程调试并同意后使用你正在运行的 Chrome 会话。桌面控制在受支持的系统上可用。两者都要求关闭工作区沙箱。

集成密钥留在运行 Tether 的电脑上。聊天中使用的提示词、文件内容和工具结果仍会经过 Open WebUI 和相关的模型服务。

## 开始使用 {#get-started}

你需要一个现成的 Open WebUI 实例和一个账户。

1. 在你想使用的电脑上[**安装 Tether**](https://github.com/open-webui/tether/releases/latest)。
2. **输入你的 Open WebUI 地址**并登录。
3. 选择 **Install and connect** 以启用本地文件和命令，Tether 会为你安装 Open Terminal。选择 **Not now** 则可以在不启用本地执行的情况下使用桌面聊天。
4. **设置你的访问偏好**，然后在聊天的 **Your devices** 下选择这台电脑。选一个能力足够的工具调用模型，并在[文件浏览器](/features/open-terminal/file-browser)中打开你的文件夹。

![Tether 连接界面，显示 Open WebUI 地址和可选的连接名称](/images/tether-connect.png)

拿工作区里的几份文本文档试试：

> 阅读这些文件，创建 summary.md，为每一份写一段简短摘要。带上源文件名，并保持原文件不变。

打开结果，检查一下，再提出下一步的修改。

个人非商业用途按[个人使用例外条款](https://github.com/open-webui/tether/blob/main/LICENSE)免费。商业或组织内部的生产使用需要 [Open WebUI 企业版许可证](/enterprise)。

## 环境要求与帮助 {#requirements}

<details>
<summary>Connection requirements and troubleshooting</summary>

请使用相互兼容的 Tether、Open WebUI 和 Open Terminal 版本。实例需要 [`ENABLE_WEBSOCKET_SUPPORT`](/reference/env-configuration#enable_websocket_support)；若要访问终端，还需要 [`ENABLE_TOOL_SERVERS`](/reference/env-configuration#enable_tool_servers)。当 [`UVICORN_WORKERS`](/reference/env-configuration#uvicorn_workers) 大于 1 时，还需要 [Redis](/reference/env-configuration#redis_url)。

如果找不到你的计算机，请检查 Tether 和 Open Terminal 是否都在运行并保持连接，以及两个设备是否使用同一实例和账号。如果模型未使用这台计算机，请检查其[机器功能](/features/models#capabilities-and-bindings)和[原生工具调用模式](/features/open-terminal/setup/connecting#8-enable-native-function-calling)。

如果缺少模型或工具，在 Tether 中启用对应的连接，并确认这些服务从那台电脑可以访问。MCP 需要中继支持匹配，并在 Open WebUI 中启用外部工具。

计算机上的工具最多可返回 16 MiB 数据。图像等结果超出限制时，调用会因 `Response too large to buffer` 失败，模型会收到该错误。

</details>

[GitHub](https://github.com/open-webui/tether) · [客户端协议参考](/reference/api/users#native-clients) · [反馈问题](https://github.com/open-webui/tether/issues)
