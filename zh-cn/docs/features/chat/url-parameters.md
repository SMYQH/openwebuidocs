---
sidebar_position: 7
title: "URL 参数"
---

# URL 参数 {#url-parameters}

在实例地址中添加参数，即可打开一个预先配置好的聊天，例如 `https://your-instance/?model=llama3&web-search=true&q=Hello`。参数值使用 URL 编码，多个参数用 `&` 连接。

| 参数 | 作用 | 示例 |
|---|---|---|
| `models` | 使用指定的模型开启聊天，多个模型用逗号分隔 | `/?models=model1,model2` |
| `model` | 使用指定的单个模型开启聊天 | `/?model=model1` |
| `q` | 将文本填入消息输入框，由用户决定何时发送 | `/?q=Hello%20there` |
| `youtube` | 用户确认后，添加指定 ID 的 YouTube 视频的字幕文本 | `/?youtube=VIDEO_ID` |
| `load-url` | 用户确认后，获取指定网页并将其内容作为文档添加 | `/?load-url=https://example.com` |
| `web-search` | `true` 启用 [Web 搜索](/features/web-search/) | `/?web-search=true` |
| `tools` 或 `tool-ids` | 启用指定的工具，多个 ID 用逗号分隔（见下文） | `/?tools=tool1,tool2` |
| `call` 或 `voice` | `true` 启动 [语音模式](/features/voice/voice-mode)，需要用户确认 | `/?call=true` |
| `temporary-chat` | `true` 开启 [临时聊天](/features/chat/#temporary-chat) | `/?temporary-chat=true` |
| `code-interpreter` | `true` 为下一条提示词启用代码解释器 | `/?code-interpreter=true` |
| `image-generation` | `true` 为下一条提示词启用图像生成 | `/?image-generation=true` |
| `settings` | 打开设置对话框并定位到指定标签页，随后从 URL 中移除此参数（见下文） | `/?settings=admin:documents` |

## 模型 {#models}

未选中有效模型时（例如上次使用的模型已删除或隐藏），不带 `model` 或 `models` 参数的新聊天会回退到 [用户所属群组的默认模型](/features/authentication-access/rbac/groups#default-models-per-group)。如果群组均未设置默认模型，则使用实例的 [选定模型](/features/models/model-settings#set-a-default-model-for-everyone)（[`DEFAULT_MODELS`](/reference/env-configuration#default_models)）。传入任一参数都会禁用回退，新聊天会等待指定的模型。

## 加载内容或启动通话的链接 {#links-that-load-something-or-start-a-call}

`youtube`、`load-url` 和 `call` 均需确认后生效。**打开链接** 对话框会列出待加载的 URLs，也会显示通话所需的麦克风请求。取消后不会加载任何内容，麦克风也不会打开。若同一链接包含多个此类参数，同一对话框会列出所有请求，确认后会一并执行。

通过链接启动通话时，检查与 **语音模式** 按钮相同。用户需具备 [**允许通话**](/features/authentication-access/rbac/permissions#3-chat-permissions) 权限，只能选中一个模型。标准通话模式下，语音转文字引擎不能使用 **Web API**。

## 工具 ID {#tool-ids}

参数值须为 Open WebUI 内部使用的 ID，可能与 **+** 菜单中显示的名称不同。

- 工作区工具使用其原始 ID，例如 `/?tools=my_workspace_tool`。
- MCP 工具服务器连接使用 `server:mcp:<server-id>`，例如 `/?tool-ids=server:mcp:my_mcp_server`。
- OpenAPI 工具服务器连接使用 `server:<server-id>`。未设置 ID 的连接使用其在连接列表中的位置，索引从 `0` 开始。

只有与可用工具匹配的 ID 才会启用该工具。工具列表端点会返回准确的 ID。参见 [Open WebUI 工具（含 MCP）的 API 用法](/reference/api/tools-and-runs#which-tool-ids-can-i-send)。

## 设置标签页 {#settings-tabs}

`settings` 接受个人设置标签页 ID，也可用 `admin:<tab>` 指定管理标签页。

- **个人设置** 包含 `general`（偏好设置）、`notifications`、`shortcuts`、`personalization`、`audio`、`data_controls`、`usage`、`archived_chats`、`account`（个人资料）和 `about`。
- **管理区** 包含 `general`、`authentication`、`users`、`groups`、`teams`、`functions`、`features`、`system-model`、`interface`、`connections`、`models`、`subagents`、`integrations`、`documents`、`web`、`audio`、`images`、`code-execution`、`pipelines`、`analytics` 和 `db`。应用是 `admin:integrations` 下的一个区块，视频设置是 `admin:images` 下的一个区块。

标签页 ID 不存在时会打开 **偏好设置**。非管理员打开 `admin:` 链接时也是如此。每个标签页还有自己的地址，例如 `/settings/keyboard` 或 `/settings/admin/documents`，打开应用时会将对应标签页置于前台。

## 新建笔记 {#new-note}

在 `/notes/new` 地址中添加 `title` 和 `content`，可预填新建 [笔记](/features/notes#quick-creation) 的内容，例如 `/notes/new?title=Meeting&content=Agenda%3A`。**新建笔记** 对话框会显示标题和正文，确认后才会创建笔记并在编辑器中打开。仅提供 `content` 时，标题默认为当天日期。取消会返回笔记列表。

## 示例 {#example}

```bash
/?models=model1&youtube=VIDEO_ID&web-search=true&tools=tool1,tool2&call=true&q=Hello%20there&temporary-chat=true
```

此链接会打开使用 `model1` 的临时聊天，启用 Web 搜索和两个工具，并在消息框中填入 “Hello there”。**打开链接** 对话框会列出 YouTube 视频，并询问是否启动语音通话。确认后会加载字幕文本并打开通话。
