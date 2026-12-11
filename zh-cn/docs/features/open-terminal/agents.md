---
sidebar_position: 9
title: "智能体"
---

# 智能体 {#agents}

所选 Open Terminal 报告的智能体会与常规模型一起出现在模型选择器中。选择其中一个后，智能体会在机器的工作区中使用该环境的文件和工具。

可用的智能体和模型取决于你选择的 Open Terminal。选择器只列出机器报告为可用的智能体。

可以让智能体总结项目文件、准备报告，或修复缺陷并运行测试。你可以在聊天中跟进它的工作、回答问题并审查工具请求。

有关安装、登录和连接步骤，请先阅读[连接智能体](/getting-started/quick-start/connect-an-agent#quick-start-with-open-terminal)。

## 支持的智能体 {#supported-agents}

Open Terminal 通过下表列出的接口启动已安装的 CLI。请以运行终端的用户身份安装 CLI 并完成身份验证。`:agents` Docker 镜像内置 Codex 和 Claude Code。

| 智能体 | 接口 | 可执行文件 |
| :--- | :--- | :--- |
| [Codex](/getting-started/quick-start/connect-an-agent/codex-cli) | 原生 app-server 协议 | `codex` |
| [Claude Code](/getting-started/quick-start/connect-an-agent/claude-code) | 原生流式 JSON 协议 | `claude` |
| [Pi](/getting-started/quick-start/connect-an-agent/pi) | 原生 RPC 协议 | `pi` |
| [Cursor](/getting-started/quick-start/connect-an-agent/cursor-cli) | 支持 ACP | `agent` |
| [Grok](/getting-started/quick-start/connect-an-agent/grok-build) | 支持 ACP | `grok` |
| [OpenCode](/getting-started/quick-start/connect-an-agent/opencode) | 支持 ACP | `opencode` |
| [Cline](/getting-started/quick-start/connect-an-agent/cline) | 支持 ACP | `cline` |
| [Gemini CLI](/getting-started/quick-start/connect-an-agent/gemini-cli) | 支持 ACP | `gemini` |
| [Hermes](/getting-started/quick-start/connect-an-agent/hermes-agent) | 支持 ACP | `hermes` |
| [Antigravity](/getting-started/quick-start/connect-an-agent/antigravity) | 支持 ACP | `agy` |
| [GitHub Copilot](/getting-started/quick-start/connect-an-agent/github-copilot) | 支持 ACP | `copilot` |
| [Goose](/getting-started/quick-start/connect-an-agent/goose) | 支持 ACP | `goose` |
| [Qwen Code](/getting-started/quick-start/connect-an-agent/qwen-code) | 支持 ACP | `qwen` |

[Agent Client Protocol (ACP)](https://agentclientprotocol.com/get-started/introduction) 规范化了智能体与其客户端之间的通信。这些集成使用 ACP v1。Open Terminal 负责启动智能体进程，Open WebUI 负责处理其协议消息，包括聊天输出、工具审批和会话延续。其余三个智能体有专用的协议适配器。

可用模型来自各 CLI 的发现响应。推理控制和会话恢复等功能取决于智能体及其版本。请使用支持目标集成的 Open WebUI、Open Terminal 和 CLI 版本。[Open Terminal 智能体参考](https://github.com/open-webui/open-terminal#coding-agents-in-chat)列出了启动命令和可执行文件覆盖方式。

## 添加另一个 ACP 智能体 {#add-another-acp-agent}

先在终端环境中安装并配置智能体。然后设置 `OPEN_TERMINAL_ACP_AGENTS`，位置是 **Open Terminal 服务器**，值为包含 ID、显示名称和启动命令的 JSON 对象。以已安装的 Kiro CLI 为例：

```bash
export OPEN_TERMINAL_ACP_AGENTS='{"kiro":{"name":"Kiro","command":"kiro-cli acp"}}'
```

如果使用 Docker，请通过容器环境传入同一个变量。重启 Open Terminal 以加载变量，再在 Open WebUI 中选择机器。发现的模型显示为 `acp-kiro/<model>`。

此命令必须启动通过标准输入输出通信的 ACP v1 智能体。该命令使用终端用户的文件、环境和凭据运行。智能体必须在发现过程中成功报告模型，才会出现在选择器中。

## 选择智能体 {#picking-an-agent}

在聊天中选择一台机器，然后打开模型选择器。每个智能体模型的名称格式为 `<agent>/<model>`。

- **每个会话只能使用一个智能体。** 一个聊天中只添加一个智能体模型。在多模型聊天中，智能体不能与其他模型组合使用。
- **重新生成、编辑或分支。** 你可以重新生成回复、编辑较早的消息，也可以为智能体聊天创建分支或副本。使用最新的 Codex CLI 时，Codex 可从选中的轮次恢复会话。Claude Code 需要最新版 [Open Terminal](/features/open-terminal/setup/updating) 才能执行相同操作。其他智能体会使用截至该轮次的聊天记录启动新会话。文件改动留在工作区中。
- **智能体不可用。** 如果机器或其智能体模型不可用，智能体会从当前选择中移除，系统会使用默认模型。
- **仅支持已保存的聊天。** 智能体会话需要在已保存的聊天中使用。

## 供智能体使用的聊天工具 {#chat-tools-for-the-agent}

Claude Code、Codex 和 ACP 智能体通过一个 MCP 服务器获取聊天工具，服务器名为 `open-webui`。启用 [API 密钥端点限制](/features/authentication-access/api-keys#endpoint-restrictions)时，请允许 `/api/v1/mcp`，使智能体能够使用这些工具。所需条件和 `owui` 命令见[在机器上调用 Open WebUI](/features/open-terminal#open-webui-from-the-machine)。

## 查看执行步骤 {#reading-the-steps}

智能体的步骤和普通模型的终端工具调用会显示为易读的卡片，例如命令及其输出，或每个改动文件的差异。

## 模型 ID {#model-ids}

智能体模型 ID 中的模型部分只含字母、数字、连字符和下划线。模型名称含有句点等其他字符时，这些字符会替换成连字符并加上短后缀。置顶项、默认模型和[自动化](/features/automations/#running-a-coding-agent)都使用该 ID。

## 选项 {#options}

如果智能体为所选模型提供了这些选项，**推理强度** 与 **服务层级** 就会出现在消息输入框的模型控制菜单中。你的选择会保存到设置中。

在聊天控制或模型的高级参数中手动设置**推理强度**后，该值也会传给智能体。名为 `reasoningEffort` 或 `reasoning_effort` 的自定义参数也按同样方式读取。如果所选模型在该智能体中不支持选定的级别，回复会失败并显示 **Agent does not support the selected reasoning effort for this model**。请选择其他级别或清除此参数。

## 与智能体协作 {#working-with-an-agent}

- **附件。** 附加的文件会上传到机器，系统会将这些文件的路径告知智能体。图像（PNG、JPEG、GIF 和 WebP）也会发送给智能体本身，每条消息合计最多 10 MB。
- **工作区。** 新会话从消息输入框中 **选择工作目录** 下所选的文件夹开始。已有的智能体会话会保留它自己的工作区，即使你在[文件浏览器](./file-browser.md)中浏览到其他文件夹也是如此。
- **工具请求。** 智能体请求运行工具时，请求会显示在聊天中，并遵循[工具权限模式](/features/tools#tool-approval)。使用**自动**模式时（启用 [`ENABLE_TOOL_PERMISSIONS`](/reference/env-configuration#enable_tool_permissions) 和 [`ENABLE_TOOL_PERMISSIONS_AUTO`](/reference/env-configuration#enable_tool_permissions_auto) 后可用），Codex 使用自己的审核器，仅转交它认为需要进一步审批的操作。支持此功能的 Claude Code 和 Grok 版本也采用此方式。转交的操作仍需通过 Open WebUI 的审批检查。其他 ACP 智能体在**自动**模式下仍会请求批准，除非管理员设置了**引擎**，位于[自动权限](/features/tools#auto)下。
- **工作期间接收消息。** 开启[消息队列](/features/chat/#send-while-a-reply-is-still-running)后，Claude Code 或 Codex 在工作时会在下一次工具操作中收到你发送的消息，其接下来的操作会成为这条消息的回复。如果消息有附件，则要等智能体的轮次结束。其他智能体和旧版本 Claude Code 会在轮次结束后回复排队的消息。
- **提问。** 当智能体向你提问时，问题会出现在聊天中，智能体会等待你的回答。无论设置的是哪种权限模式，问题始终会显示。
- **语音。** 选定机器后，可在[实时语音通话](/features/voice/realtime-voice)中使用智能体。
- **聊天标题。** 新聊天以首条消息的前 50 个字符作为标题。设置[系统模型](/features/models/model-settings#system-model)并开启自动生成标题后，生成的标题会替换原先的标题。
