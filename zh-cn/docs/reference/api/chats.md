---
sidebar_position: 3
title: "聊天"
---

# 聊天 {#chats-overview}


保存的聊天是一棵消息树。本页介绍聊天记录、消息间的连接、写入聊天的请求字段，以及生成回复时 Open WebUI 发送的 Socket.IO 事件。要了解如何通过脚本创建聊天并读取回复，请参阅[通过后端驱动聊天](/tutorials/integrations/backend-driven-chat)。

## 哪些端点用于管理聊天？ {#chats}


| 端点 | 用途 |
| :--- | :--- |
| `GET /api/v1/chats/?page=1` | 列出你的聊天（ID、标题和时间戳）。 |
| `GET /api/v1/chats/search?text=...` | 搜索你的聊天。 |
| `GET /api/v1/chats/{id}` | 读取聊天及其消息树。 |
| `POST /api/v1/chats/new` | 创建聊天，请求体为 `{"chat": {...}}`。 |
| `POST /api/v1/chats/{id}` | 更新聊天。将请求体合并到已存储的聊天。 |
| `POST /api/v1/chats/{id}/messages` | 追加消息，请求体为 `{"messages": {"<id>": {...}}}`。已有的 ID 会被跳过。 |
| `DELETE /api/v1/chats/{id}` | 删除聊天。 |
| `POST /api/v1/chats/{id}/archive` | 归档聊天，已归档时取消归档。归档会停止该聊天中的运行。 |
| `GET /api/v1/chats/{id}/runs` | 列出聊天中仍在生成的回复。参见[运行](/reference/api/tools-and-runs#runs)。 |

## 聊天记录采用什么格式？ {#chat-record}

`GET /api/v1/chats/{id}` 返回：

```json
{
  "id": "6f1c...",
  "user_id": "b2a4...",
  "title": "Capital of France",
  "chat": {
    "title": "Capital of France",
    "models": ["gpt-5.6-sol"],
    "history": {
      "currentId": "a-1",
      "messages": {
        "u-1": {
          "id": "u-1", "parentId": null, "childrenIds": ["a-1"],
          "role": "user", "content": "What is the capital of France?",
          "timestamp": 1720000000, "models": ["gpt-5.6-sol"]
        },
        "a-1": {
          "id": "a-1", "parentId": "u-1", "childrenIds": [],
          "role": "assistant", "content": "Paris.",
          "model": "gpt-5.6-sol", "done": true, "timestamp": 1720000001
        }
      }
    }
  },
  "archived": false,
  "pinned": false,
  "folder_id": null,
  "meta": {},
  "created_at": 1720000000,
  "updated_at": 1720000001,
  "write_access": true,
  "run_ids": []
}
```

聊天以 `chat.history.messages` 为准。`run_ids` 列出此聊天中仍在生成的回复，因此轮询该端点即可确认回复是否完成，并读取内容。为兼容旧客户端，创建聊天时可传入顶层 `chat.messages` 数组。仅在缺少 `history.messages` 时读取该数组，响应中不包含该数组。

## 消息树如何连接？ {#message-tree}

- 每条消息都有 `parentId`（第一条消息为 `null`）和 `childrenIds`（其直接回复的 ID 列表）。重新生成回复或编辑消息会增加同级节点，形成树形结构。
- `history.currentId`（camelCase 命名）是界面所显示分支的最后一条消息。可见对话沿着 `parentId` 从这条消息追溯到根节点。
- 更新聊天时，系统根据每条消息重建 `childrenIds`，依据是该消息的 `parentId`。只需正确设置 `parentId`。

如果父消息缺少 `childrenIds`，或者使用了蛇形命名的 `current_id`，聊天虽然存在，界面却显示空白或起始画面。

## 消息包含哪些字段？ {#message-fields}

| 字段 | 消息类型 | 含义 |
| :--- | :--- | :--- |
| `id` | 所有 | 消息 ID，在聊天内唯一。 |
| `parentId`、`childrenIds` | 所有 | 树中的连接。 |
| `role` | 所有 | `user` 或 `assistant`。 |
| `content` | 所有 | 文本。对于助手消息，是最终回答的纯文本。 |
| `timestamp` | 所有 | Unix 时间，以**秒**为单位。聊天本身的 `timestamp` 以毫秒为单位。 |
| `models` | 用户 | 消息所发送到的模型的 ID。 |
| `files` | 用户 | 附件，格式为 `[{"type": "file", "id": "..."}]`。 |
| `model` | 助手 | 回复所用的模型的 ID。 |
| `modelName`、`modelIdx` | 助手 | 显示名称，以及多个模型并排回答时所在的列。 |
| `done` | 助手 | 生成中为 `false`，完成后为 `true`。 |
| `output` | 助手 | 结构化条目。包括消息、推理，以及工具调用的 `function_call` 和 `function_call_output`。 |
| `usage` | 助手 | 回复报告的词元计数。 |
| `sources` | 助手 | 用作引用的检索文档和工具结果。 |
| `error` | 助手 | 回复失败时设置此字段，错误消息在 `error.content` 中。 |

## 由谁生成 ID？ {#ids-and-timestamps}

由调用方生成。消息 ID 可以是任意唯一的字符串，通常使用 UUID，在发出使用它的请求前创建。补全请求用 `id` 指定要填充的助手消息，用 `user_message.id` 指定所回答的用户消息。补全请求创建聊天时，服务器会生成聊天 ID。调用 `POST /api/v1/chats/new` 创建聊天时，响应也会返回聊天 ID。

## 如何将补全写入聊天？ {#completion-and-chat}

`POST /api/chat/completions` 携带以下字段时，补全会写入已保存的聊天：

| 字段 | 含义 |
| :--- | :--- |
| `chat_id` | 要写入的聊天。省略此字段并发送 `"parent_id": null` 可创建新聊天。响应包含新聊天的 `chat_id`。 |
| `parent_id` | `null` 会启动新聊天。也可以传入新用户消息的上一条消息的 ID。 |
| `user_message` | 本轮新增的用户消息，包含 `id`、`role`、`content`、`parentId`，可选 `files`。 |
| `id` | 助手回复的 ID。服务器会在 `user_message` 下面插入一条空白占位消息。 |
| `session_id` | 任意非空字符串。让回复在后台生成，立即返回 `{"status": true, "run_ids": [...], "chat_id": "..."}`，并开启内置工具。 |
| `messages` | 其中只有系统消息会被使用。发送给模型的对话会从已保存的聊天重新构建，直至 `user_message`。 |

服务器会插入两条消息并连入消息树，无需事先创建或更新聊天。如果自行预先创建助手占位消息，仍要发送 `user_message` 并使用相同的 `id`。保存的回复会据此设置 `parentId`。否则回复会在没有父节点的情况下保存，重新加载后用户消息会消失。

如果提供了 `chat_id` 和 `id`，但未提供 `session_id`，调用会等待回复生成完毕并返回 `null`。两种情况下回复都保存在聊天中，HTTP 响应体不包含回复。将 `chat_id` 设为 `temporary:<socket id>` 可运行相同流程，但不会保存数据，且只向该套接字流式传输。

## 如何更新聊天？ {#updating-a-chat}

| 端点 | 请求体 | 效果 |
| :--- | :--- | :--- |
| `POST /api/v1/chats/new` | `{"chat": {...}}` | 根据完整的聊天对象创建聊天。 |
| `POST /api/v1/chats/{id}` | `{"chat": {...}}` | 合并到已存储的聊天。`history.messages` 中省略的消息会保留。提交的消息会完整替换原消息，因此请发送完整的消息对象。 |
| `POST /api/v1/chats/{id}/messages` | `{"messages": {"<id>": {...}}}` | 无需读取聊天即可追加消息。已存储的 ID 会被跳过。仅限所有者。 |
| `POST /api/v1/chats/{id}/messages/{message_id}` | `{"content": "..."}` | 替换单条消息的内容。 |
| `DELETE /api/v1/chats/{id}/messages/{message_id}` | | 删除消息及其直接回复。更下层的消息会重新挂到被删除消息的父节点。 |

## 如何接收实时事件？ {#real-time-events}

Open WebUI 通过 Socket.IO 推送回复进度、聊天变更和通知。各条消息从 `events` 通道到达，类型位于 `data.type`。

### 建立连接 {#connecting}

- 将 Socket.IO 客户端连接到 Open WebUI 主机的根地址，连接路径设为 `/ws/socket.io`，并将 `{"token": "<token>"}` 作为 `auth` 传入。
- 令牌必须是登录取得的会话令牌。套接字将其解码为 JWT，因此无法使用 API 密钥（`sk-...`）连接。只有角色为 `user` 或 `admin` 的用户可以连接。
- 套接字加入 `user:<user id>` 房间，接收该用户所有会话的所有事件。
- 连接后，发送 `user-join`，载荷为 `{"auth": {"token": "<token>"}}`。它返回 `{"id", "name"}`，并为用户所属的每个频道加入对应的 `channel:<channel id>` 房间。
- 服务器每 30 秒检查各套接字的令牌，断开令牌已失效的套接字。

### 按请求加入的房间 {#rooms-you-join-on-request}

| 发送事件 | 载荷 | 加入的房间 | 条件 |
|---|---|---|---|
| `events:chat` | `{"chat_id": "<id>", "data": {"type": "join"}}` | `chat:<chat id>` | 需要已保存聊天的读取权限。确认响应为 `true` 或 `false`。发送 `{"type": "leave"}` 退出。 |
| `note:join` | `{"note_id": "<id>", "auth": {"token": "<token>"}}` | `note:<note id>` | 需要启用笔记，用户有笔记功能权限，并拥有该笔记或可以读取它。发送 `note:leave` 和载荷 `{"note_id": "<id>"}` 退出。 |
| `comments:join` | `{"resource_type": "<type>", "resource_id": "<id>", "subscription_id": "<name>"}` | 该资源的评论房间 | 需要启用评论，且用户可以读取该资源。`resource_type` 为 `model`、`knowledge`、`prompt`、`skill`、`tool`、`note` 或 `chat`。确认响应为 `{"ok": true}` 或 `{"error": "..."}`。每个套接字最多可有 10 项订阅。发送 `comments:leave` 并使用相同的 `subscription_id` 退出。 |

### 套接字中的回复采用什么格式？ {#chat-output-events}

回复事件发送到 `user:<id>`，格式如下：

```json
{
  "chat_id": "6f1c...",
  "message_id": "a-1",
  "data": { "type": "chat:completion", "data": { "content": "Paris.", "done": true } }
}
```

| `data.type` | `data.data` |
| :--- | :--- |
| `chat:completion` | 回复快照。键包括 `content`、`output`、`done`、`usage`、`sources`、`error`、`finish_reason`、`selected_model_id` 和 `sequence`。`done: true` 表示回复完成。 |
| `response:completion` | Responses API 的一条流式事件，例如文本增量，包含 `sequence` 序号。 |
| `chat:active` | `{"active": true or false, "folder_id", "pending_approval"}`，在聊天开始或停止生成时发送。 |
| `chat:message:error` | `{"error": {"content": "..."}, "done": true}`. |
| `chat:title`、`chat:tags` | 生成的标题或标签。 |
| `chat:messages` | 服务器插入的一轮消息，格式为 `{"currentId", "messages"}`。仅发送到 `chat:<id>` 房间。 |
| `chat:outlet` | `{"messages": [...]}`，即执行 `outlet()` 过滤后的对话。 |
| `status`、`source`、`files` 等 | 工具和函数发送的事件。参见[事件](/reference/plugins/events-and-ui)。 |

对于已保存的聊天，还会将这些事件的副本发送至其他套接字。副本带有 `"shared": true` 和发送者的 `user_id`，目标为 `chat:<id>` 房间，但不会发给发起请求的套接字。

### `events` 通道中的其他消息 {#messages-on-the-events-channel}

`events` 中的每条消息都采用 `{"data": {"type": "<type>", "data": {...}}}` 格式。

| `type` | 发送目标 | `data` |
|---|---|---|
| `chat:presence` | `chat:<id>` | `{"users": [{"id", "name"}]}`，即已打开聊天的用户。 |
| `typing` | `chat:<id>`，发送者除外 | `{"typing": true or false}`。顶层包含 `user`，其中有 `id` 和 `name`。可使用 `events:chat` 和 `{"chat_id": "<id>", "data": {"type": "typing", "data": {"typing": true}}}` 自行发送。发送者需要写入权限，并且已加入房间。 |
| `chat:access` | 重新检查访问权限时，每个打开他人聊天的套接字 | `{}`。重新获取聊天。如果访问权限已撤销，套接字已退出房间。 |
| `chat:list` | `user:<id>` | 可能是 `{"chat_id", "last_read_at", "folder_unread_counts"}`，也可能没有数据。刷新聊天列表。 |
| `chat:reload` | `user:<id>` | 无数据。重新获取聊天。 |
| `note:updated` | `note:<id>` | 笔记内容。在编辑器内修改后返回 `{"id", "page", "updated_at"}`，仅包含已保存的页面。 |
| `note:presence` | `note:<id>` | `{"note_id", "users": [...]}`。每个用户都有 `id` 和 `name`，已知时还包含 `page_id`、`document_id`、`cursor`、`cursor_position` 和 `updated_at`。 |
| `comments:changed` | 评论房间 | `{"resource_type", "resource_id"}`，不含评论正文。再次调用 `GET /api/v1/comments/?resource_type=<type>&resource_id=<id>`。 |
| `comments:unavailable` | 失去访问权限的那个套接字 | `{"resource_type", "resource_id"}`。该套接字已退出房间。 |
| `notifications:changed` | `user:<id>` | 无数据。再次调用 `GET /api/v1/notifications/inbox`。 |
| `access:updated` | 所属群组发生变化的用户的各个套接字。管理员保存默认用户权限时则发给所有套接字。 | 无数据。群组变更后，服务器会在发送此消息后立即断开这些套接字。请重新连接并获取权限。 |
| `machines:changed` | `user:<id>` | 无数据。重新获取设备、模型和工具。 |
| `calendar:alert` | `user:<id>` | `{"event_id", "title", "description", "start_at", "minutes_until", "calendar_id", "location"}`，用于日历提醒。 |
| `channel:app` | `user:<id>` | `{"app_id", "app_name", "channel_id", "message_id", "parent_id", "reply": {"type": "error", "content"}}`，当应用无法在频道内回复时发送。 |
| `encryption:available` | `channel:<id>` | `{"channel", "session"}`，在频道内的私密聊天开始时发送。结束时将 `session` 设为 `null`。其数据包使用单独的 `encryption:event` 通道。 |

### 其他通道 {#other-channels}

- `events:channel` 将频道消息发送至 `channel:<id>` 房间，格式为 `{"channel_id", "message_id", "data": {"type", "data"}}`。类型包括 `message`、`message:update`、`message:reply`、`message:delete`、`message:reaction:add`、`message:reaction:remove` 和 `typing`。`channel:created` 和 `channel:mute` 发送至 `user:<id>`。
- `automation:result` 在自动化运行完成时发送到 `user:<id>`，并携带 `automation_id`、`name` 和 `status`。如果运行创建或继续了聊天，还包含 `chat_id`。
- 协作编辑笔记时，`ydoc:document:*` 和 `ydoc:awareness:update` 向编辑器传递 Yjs 更新。
