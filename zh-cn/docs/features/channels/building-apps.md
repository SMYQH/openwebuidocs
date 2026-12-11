---
sidebar_position: 3
title: "构建应用"
---

# 构建应用 {#building-apps}

应用是 Open WebUI 连接的服务器。管理员负责安装，管理员和频道创建者可将应用添加到频道。参见[应用](/features/channels/apps)。

## 使用 oix 快速上手 {#quick-start-with-oix}

构建应用最快的方式是使用 [oix](https://github.com/open-webui/oix#readme)——Python SDK（需要 Python 3.11 或更高版本）。它实现了本页描述的协议，因此你的代码只需处理事件：

```bash
python -m pip install oix
```

```python
from oix import App

app = App(
    manifest_id="hello",
    name="Hello",
    scopes=["channels:messages:read", "channels:messages:write"],
)


@app.on("channel.message.created")
async def hello(event):
    if event.content == "hello":
        await event.reply("Hello!")


if __name__ == "__main__":
    app.run()
```

将其保存为 `app.py`。应用的 API 密钥从 `API_KEY` 读取，私钥从 `APP_PRIVATE_KEY_FILE` 指定的文件读取。oix 的 README 提供脚本，可一次性将这两个配置写入 `.env`。用 `. ./.env && python app.py` 启动应用。它在端口 `8000` 上监听，地址为 `/events`。将应用部署在 HTTPS 后面，启用 WebSocket 升级。应用 URL 可以是 `https://hello.example.com/events`。[安装应用](/features/channels/apps#install-an-app)时，使用该 URL 和 API 密钥，再将它添加到频道并发送 `hello`。

若要连接本地的 Open WebUI 进行测试，请同时遵循 oix 的[本地开发](https://github.com/open-webui/oix#local-development)步骤与[私有与明文 HTTP 的应用服务器](/features/channels/apps#private-and-plain-http-app-servers)。

使用其他语言编写的应用可直接实现下面的协议。

## 应用需要提供什么 {#what-an-app-provides}

1. 可选的**清单**，由应用 URL 提供。
2. 一个 **Socket.IO 服务器**，运行在应用 URL 的路径下，使用命名空间 `/apps`。
3. 准备一对 **Ed25519 密钥**，例如用 `openssl genpkey -algorithm ED25519 > app-private-key.pem` 生成，并从 `openssl pkey -in app-private-key.pem -pubout` 获取公钥。将公钥放入清单，用私钥签署连接证明。
4. 一个 **API key**：由你创建的随机机密，例如用 `openssl rand -hex 32` 生成，并交给管理员。Open WebUI 会在清单请求和 Socket.IO 握手中以 `Authorization: Bearer <API key>` 的形式发送它。没有该密钥的请求应予拒绝。

## 清单 {#manifest}

Open WebUI 发送 `GET <App URL>` 时会带上 API 密钥。回复须包含 HTTP 200 和一个 JSON 对象，大小不得超过 256 KiB，并须在 10 秒内发出：

```json
{
  "id": "hello",
  "name": "Hello",
  "description": "Says hello.",
  "profile_image_url": "https://example.com/hello.png",
  "public_key": "-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----\n",
  "requested_scopes": ["channels:mentions:read", "channels:messages:write"]
}
```

| 字段 | 规则 |
|-------|-------|
| `id` | 必填，1 到 100 个字符。用于标识该应用，应用安装后此 ID 必须保持不变。 |
| `name` | 必填，1 到 100 个字符。 |
| `description` | 可选，最多 2,000 个字符。 |
| `profile_image_url` | 可选。无凭据的 `http(s)` URL，最多 2,048 个字符，或 base64 编码的 `data:image/png`、`jpeg`、`gif` 或 `webp` URL。总大小不超过 192 KiB。用户的浏览器直接加载图标。 |
| `public_key` | 必填。PEM 格式的 Ed25519 公钥（`-----BEGIN PUBLIC KEY-----`）。Open WebUI 会在安装时将其固定。 |
| `requested_scopes` | 必填。[权限范围](/features/channels/apps#scopes)列表。 |

出现未知字段会使该清单无效。

## 连接 {#connection}

当应用 URL 为 `https://app.example.com/events` 时，Open WebUI 以 Socket.IO 客户端身份连接到 `https://app.example.com`，Socket.IO 路径为 `/events/socket.io`，仅用 WebSocket 传输，并使用命名空间 `/apps` 和 `Authorization: Bearer <API key>` 标头。如果应用位于反向代理之后，代理必须在 Socket.IO 路径上转发 WebSocket 升级请求。随后，通过带有确认回执的 Socket.IO 事件完成握手：

1. Open WebUI 发出 `app:connect`，其中包含：

   ```json
   { "app_id": "<id Open WebUI assigned>", "challenge": "<random UUID>", "connection_token": null }
   ```

   `connection_token` 为 `null` 表示 Open WebUI 没有令牌。这种情况出现在首次连接时、管理员输入新的 API 密钥后、应用公钥变更后，或应用卸载后。其他情况下，此值是上次管理员点击**连接**时应用返回的令牌。

2. 应用会返回如下确认信息：

   ```json
   { "status": 200, "data": { "installation_id": "<UUID>", "connection_token": "<string>", "proof": "<JWT>" } }
   ```

   应用选择 `installation_id`（此次安装期间固定的 UUID）和 `connection_token`（最多 8,192 个字符）。Open WebUI 在管理员点击**连接**时加密存储令牌，此后每次重新连接都发送该令牌。自动重连时，它使用已存储的令牌，忽略应用返回的令牌。因此，应用必须继续接受自己已签发的令牌。

   **应用**负责为 `proof` 签名，使用的是自己的 **Ed25519 私钥**（JWT 算法 `EdDSA`，标头 `typ` `oix-connect+jwt`）。Open WebUI 使用清单中固定的公钥进行验证。必需的声明如下：

   | 声明 | 取值 |
   |-------|-------|
   | `aud` | `oix:connect` |
   | `sub` | 该 `installation_id` |
   | `app_id` | `app_id`，取自 `app:connect` |
   | `manifest_id` | 清单中的 `id` |
   | `challenge` | `challenge`，取自 `app:connect` |
   | `token_hash` | SHA-256 十六进制摘要，对此确认回执中的 `connection_token` 计算 |
   | `iat`、`exp` | 均为整数，`exp` 最多可以晚 60 秒（以 `iat` 为基准） |

   只要 Open WebUI 持有令牌，`installation_id` 就必须保持不变。当它发送 `null` 时，该应用可以用新的 `installation_id` 作答。

3. Open WebUI 发出 `app:ready`，内容为 `{}`。该应用必须以 `{"status": 200, "data": {"received": true}}` 精确确认。

此时连接已建立。Open WebUI 用 API 密钥验证自身身份，应用则用经过签名的证明验证自身身份。每个 Open WebUI 工作进程都会建立自己的连接，因此，应用必须允许同一个安装实例建立多个连接。

整个连接过程必须在 20 秒内完成，每次确认必须在 10 秒内完成。在 Open WebUI 验证证明之前，每个 `app:request` 都会失败并提示 `App connection is not ready`。从验证通过到该应用确认 `app:ready` 之间，只有 `ping` 可用。

## 事件 {#events}

Open WebUI 发出 `app:event` 并等待确认。每个事件都携带 `type`、`app_id`（Open WebUI 为该应用分配的 id）和 `installation_id`。

**交互**事件为 `channel.mention` 与 `channel.action`：

```json
{
  "id": "<operation id>",
  "type": "channel.mention",
  "actor": { "id": "<user id>", "name": "Ada", "is_admin": false },
  "channel": { "id": "<channel id>" },
  "data": { "text": "<@A:<app_id>|Hello> hi", "message_id": "<id>", "parent_id": null },
  "execution_token": "<token>",
  "source": null,
  "app_id": "<app id>",
  "installation_id": "<installation id>"
}
```

- `channel.mention`：有用户提及了应用。`data.text` 是原始消息，提及在其中以 `<@A:<app_id>|<name>>` 表示。如果提及发在消息串中，`data.parent_id` 就是该消息串的首条消息。需要 `channels:mentions:read` 或 `channels:messages:read`。在 **10 秒**内发送确认，内容必须正好是 `{"status": 200, "data": {"received": true}}`。该响应只确认收件。之后用 `create_message` 操作发送回复，这需要 `channels:messages:write`。要在原位置回复，请将 `data.message_id` 作为 `reply_to_id` 传入，并将 `data.parent_id` 作为 `parent_id` 传入。
- `channel.action`：有用户点击了按钮。`data` 包含 `message_id`、`etag`、`parent_id`、`action_id` 和按钮的 `context`。`source` 包含消息的 `id` 和 `updated_at`。在 **3 秒**内发送[回复](#replying-to-interactions)。

**消息事件**会发给拥有 `channels:messages:read` 权限的应用，覆盖应用所在频道里的每条消息，包括应用自己发的消息。事件包括 `channel.message.created`、`channel.message.updated` 和 `channel.message.deleted`。用 2xx `status` 确认，须在 10 秒内回复。

```json
{
  "id": "<event id>",
  "type": "channel.message.created",
  "channel": { "id": "<channel id>" },
  "message": {
    "id": "<id>", "channel_id": "<id>", "author": { "type": "user", "id": "<id>" },
    "content": "...", "parent_id": null, "reply_to_id": null, "files": [], "actions": [], "embeds": [],
    "created_at": "<ns>", "updated_at": "<ns>", "etag": "<ns>"
  },
  "event_token": "<token>",
  "app_id": "<app id>",
  "installation_id": "<installation id>"
}
```

`author.type` 的值可以是 `user`、`model`、`webhook` 或 `app`。`model` 和 `webhook` 以消息上存储的标签为准。只有 Open WebUI 可以设置此标签。`webhook` 标记通过频道 webhook 发送的消息，`model` 标记模型的回复。发布或编辑消息的请求中附带的标签会被忽略。触发 `model` 消息的提及者和管理员仍可编辑该消息的正文，创建 webhook 的账户仍可编辑 `webhook` 消息的正文。对于模型回复，要等回复完成才会发送 `channel.message.updated`。删除消息的事件仅包含 `id`、`channel_id`、`parent_id`、`author` 和 `updated_at`。消息事件尽力投递，每个事件仅发送一次。发送失败或应用断开期间发生的事件会被丢弃。

对拥有 `channels:messages:read` 的应用而言，一次提及会到达两次：一次是 `channel.mention`，另一次是 `channel.message.created`。请在两个处理器中的任意一个中作答。

`execution_token` 与 `event_token` 都由 Open WebUI 签名。该应用通过下文中的 `authorize` 或 `verify_event` 操作把它们发回以进行校验。`execution_token` 有效期为 24 小时，`event_token` 为 5 分钟。当该应用的 API key 或公钥变化时，两者都会失效。

## 回复交互 {#replying-to-interactions}

对按钮点击（`channel.action`）的确认应使用 `{"status": 200, "data": <reply>}`，最多 256 KiB：

```json
{
  "status": 200,
  "data": {
    "type": "message",
    "visibility": "channel",
    "content": "Ready to publish?",
    "actions": [{ "action_id": "publish", "label": "Publish", "context": { "draft": 42 } }]
  }
}
```

| 字段 | 含义 |
|-------|---------|
| `type` | `message`（默认）、`update`、`ack`、`download` 或 `error`。 |
| `visibility` | `private`（默认，仅点击者可见）或 `channel`。 |
| `content` | Markdown，最多 32,000 个字符。 |
| `title` | 私下回复的可选标题，最多 200 个字符。 |
| `actions` | 最多 30 个按钮。每个按钮都包含 `label`（最多 200 个字符），并且包含以下两项中的一项：`action_id`（最多 100 个字符），可附加 `context` 对象，该对象会在 `channel.action` 中回传。另一项为 `url`，即不含凭据的 `http(s)` 链接，最多 2,048 个字符，在新标签页打开。仅可用于 `message` 或 `update`，且要求 `visibility` 为 `channel`。 |
| `embeds` | 最多 10 张卡片，可用于 `message` 或 `update`。每张卡片接受 `title`（最多 256 个字符）、`description`（Markdown，最多 4,096）、`url`（给标题添加链接）、`color`（强调色条使用的整数，范围为 `0` 到 `0xFFFFFF`）、`author`（`{"name": ...}`，最多 256）、`footer`（`{"text": ...}`，最多 2,048）、`thumbnail`（`{"url": ...}`），以及最多 25 个 `fields`（`name` 最多 256，`value` 使用 Markdown，最多 1,024，可选 `inline`）。单条消息的所有卡片最多包含 6,000 个文本字符。URLs 必须为无凭据的 `http(s)`，最多 2,048 个字符。用户的浏览器直接加载缩略图。 |
| `parent_id`、`reply_to_id` | 将回复发到消息串，或设为对某条消息的回复。未指定 `parent_id` 的频道回复会发到频道的主时间线。 |
| `filename` | 用于 `download`：字母、数字、`_`、`.` 和 `-`，以 `.md` 结尾。默认 `report.md`。 |

- `message` 配合 `visibility` `channel` 可发送频道消息，需要 `channels:messages:write`。
- `update` 会替换被点击按钮所在消息的内容、按钮和卡片。需要 `channels:messages:write`。请将 `visibility` 设为 `channel`。使用默认值 `private` 时，不接受按钮，且用户会私下收到一份消息内容。
- `download` 会把 `content` 以 Markdown 文件的形式交给用户。
- `error` 向用户显示 `content`。也可显示 `The app could not complete this operation.`，前提是 `content` 为空。
- 发送 `download` 时请将 `visibility` 设为默认值 `private`。设为 `channel` 时，不会在任何位置显示。无论哪种可见性设置，`error` 都只对点击按钮的用户显示。
- `ack` 不显示任何内容。请以 `{"type": "ack"}` 发送。

出现未知字段会使该回复无效。

要拒绝提及或按钮点击，请在确认回执中提供错误 `status` 和 `error` 字符串，例如 `{"status": 403, "error": "Only the on-call team can run this."}`。Open WebUI 最多显示该字符串的前 2,000 个字符。若没有字符串，则显示该状态码对应的消息。收到提及后，Open WebUI 以应用名义在频道中发出一条以 `App error:` 开头的回复，频道中的所有人都能看到。如果应用无法在频道发布，只有提及应用的用户能看到。点击按钮后，只有点击者能看到这条消息。[故障排查](/features/channels/apps#troubleshooting)列出了管理员和用户能看到的消息。

## 调用 Open WebUI {#calling-open-webui}

该应用在同一条连接上发出 `app:request`，格式为 `{"operation": "<name>", "arguments": {...}}`。确认格式为 `{"status": 200, "data": ...}` 或 `{"status": <code>, "error": "<message>"}`。每个请求必须在 10 秒内完成。请求只在该应用作为成员的频道中生效。

| 操作 | 参数 | 权限范围 | 返回值 |
|-----------|-----------|-------|---------|
| `ping` | `{}` | 无 | `{"received": true}` |
| `get_me` | 无 | 无 | 该应用的记录 |
| `list_channels` | 无 | `channels:read` | 已加入的频道：`id`、`name`、`type`、`is_private` |
| `list_messages` | `channel_id`，可选的 `parent_id`、`before`、`limit`（1 到 100，默认 50） | `channels:messages:read` | 按最新优先排列的 `messages` 以及 `next_cursor` |
| `create_message` | `channel_id`，可选的 `content`、`actions`、`embeds`、`parent_id`、`reply_to_id` | `channels:messages:write` | 新消息，含其 `etag` |
| `update_message` | `message_id`、`etag`，可选的 `content`、`actions`、`embeds` | `channels:messages:write` | 更新后的消息 |
| `authorize` | `token`：一个 `execution_token` | 该交互的权限范围 | `authorized`、`operation_id`、`actor`、`channel_id`、`type`、`data` |
| `verify_event` | `token`：一个 `event_token` | `channels:messages:read` | 校验通过的事件 |

`update_message` 只能编辑该应用自己的消息。`content`、`actions` 和 `embeds` 会替换旧值，因此未提供的项会被清空。如果自读取 `etag` 以来消息发生了变化，该请求会以状态码 412（`Message changed`）失败。

## 长时间运行的工作 {#long-running-work}

提及只需送达回执，因此该应用可以随后再执行任务，并用 `create_message` 发布结果。而按钮点击必须在 3 秒内作答。对于更慢的工作：

1. 立即回复 `{"type": "ack"}`。用户看不到任何东西。
2. 执行任务。
3. 可选择调用 `authorize`，传入事件的 `execution_token`（有效期 24 小时），以确认用户仍可使用应用并阅读频道内容。
4. 用 `create_message` 操作发布结果，并使用事件中的 `data.parent_id` 以留在该消息串内。这需要 `channels:messages:write`，结果是一条频道消息，频道中的所有人都能看到。私下回复只能作为对按钮点击的直接应答。

## 限制 {#limits}

| 限制 | 取值 |
|-------|-------|
| Socket.IO 数据包 | 16 MiB，仅限 JSON 文本。二进制数据包会被拒绝。 |
| 发给该应用的事件 | 1 MiB |

清单、回复、消息、确认回执和令牌的大小和时限见上文各节。
