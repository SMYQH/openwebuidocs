---
sidebar_position: 60
title: "通过后端驱动聊天"
---

# 通过后端驱动聊天 {#drive-a-chat-from-your-backend}

通过脚本发起对话，让模型作答，并让对话出现在用户侧边栏中，效果与用户亲自输入相同。用户稍后可以在浏览器中打开对话并继续聊天。本教程所用的字段见[聊天](/reference/api/chats)参考文档。

你需要 Open WebUI 的 URL、[API 密钥](/reference/api#authentication)、从 `GET /api/models` 获取的模型 ID，以及 `curl`、`jq` 和 `uuidgen`。

```bash
export OWUI_URL=http://localhost:3000
export OWUI_KEY=sk-...
export MODEL=gpt-5.6-sol
```

## 1. 发起聊天 {#start-the-chat}

一次请求即可创建聊天、保存用户消息、添加空白的助手消息并开始生成回复。两个消息 ID 均由你指定。

```bash
USER_MSG_ID=$(uuidgen)
ASSISTANT_MSG_ID=$(uuidgen)

CHAT_ID=$(curl -s -X POST "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "'"$MODEL"'",
    "messages": [{"role": "user", "content": "What is the capital of France?"}],
    "stream": true,
    "parent_id": null,
    "user_message": {
      "id": "'"$USER_MSG_ID"'",
      "role": "user",
      "content": "What is the capital of France?",
      "parentId": null
    },
    "id": "'"$ASSISTANT_MSG_ID"'",
    "session_id": "'"$(uuidgen)"'",
    "background_tasks": {"title_generation": true}
  }' | jq -r '.chat_id')
echo "$CHAT_ID"
```

请求立即返回，其中包含 `{"status": true, "run_ids": [...], "chat_id": "..."}`。服务器继续生成回复，此时用户侧边栏已显示此聊天。

- 发送 `"parent_id": null` 且省略 `chat_id` 即可创建新聊天。
- `session_id` 让回复在后台生成。任意唯一字符串均可。
- `title_generation` 根据第一轮对话生成聊天标题。省略此字段可保留“新聊天”。

## 2. 等待回复 {#wait-for-the-reply}

聊天在 `run_ids` 中列出尚未完成的回复。持续轮询，直到列表为空：

```bash
while [ "$(curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/chats/$CHAT_ID" \
  | jq '.run_ids | length')" != "0" ]; do
  sleep 2
done
```

如果想在回复生成的同时显示它，请参见[实时跟踪回复](#stream-the-reply)。

## 3. 读取回复 {#read-the-reply}

```bash
curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/chats/$CHAT_ID" \
  | jq -r ".chat.history.messages[\"$ASSISTANT_MSG_ID\"] | .content, .error"
```

`content` 是回复内容。回复失败时会设置 `error`。同一条消息上的 `output`、`usage` 和 `sources` 分别记录工具调用、token 数和引用。

## 发送后续问题 {#send-a-follow-up}

将下一轮消息发到同一聊天。新的用户消息关联到前一条助手消息之下，服务器会根据已保存的聊天重建对话，因此 `messages` 只需包含新问题。

```bash
NEXT_USER_MSG_ID=$(uuidgen)
NEXT_ASSISTANT_MSG_ID=$(uuidgen)

curl -s -X POST "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "'"$MODEL"'",
    "messages": [{"role": "user", "content": "Tell me more about it."}],
    "stream": true,
    "chat_id": "'"$CHAT_ID"'",
    "parent_id": "'"$ASSISTANT_MSG_ID"'",
    "user_message": {
      "id": "'"$NEXT_USER_MSG_ID"'",
      "role": "user",
      "content": "Tell me more about it.",
      "parentId": "'"$ASSISTANT_MSG_ID"'"
    },
    "id": "'"$NEXT_ASSISTANT_MSG_ID"'",
    "session_id": "'"$(uuidgen)"'"
  }'
```

然后按第 2 步和第 3 步等待并读取回复，使用 `NEXT_ASSISTANT_MSG_ID`。

## 让回复基于知识库 {#use-a-knowledge-base}

在补全请求中添加 `files`。使用 `"type": "collection"` 并提供知识库 ID，或使用 `"type": "file"` 并提供[已处理的文件](/reference/api/files-and-knowledge#checking-file-processing-status)：

```json
"files": [{"type": "collection", "id": "KNOWLEDGE_ID"}]
```

若要在聊天中的用户消息上显示附件，也要将同一条目放入 `user_message.files`。

## 先自行创建聊天 {#pre-create-the-chat}

如果要设置标题或文件夹，或希望在执行任何操作前显示问题，请在开始生成回复之前创建聊天。`POST /api/v1/chats/new` 接收完整的聊天对象，其中两条消息须互相关联：

```bash
TS=$(date +%s)
CHAT_ID=$(curl -s -X POST "$OWUI_URL/api/v1/chats/new" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"chat": {
    "title": "Capital cities",
    "models": ["'"$MODEL"'"],
    "history": {
      "currentId": "'"$ASSISTANT_MSG_ID"'",
      "messages": {
        "'"$USER_MSG_ID"'": {"id": "'"$USER_MSG_ID"'", "parentId": null, "childrenIds": ["'"$ASSISTANT_MSG_ID"'"],
          "role": "user", "content": "What is the capital of France?", "timestamp": '"$TS"', "models": ["'"$MODEL"'"]},
        "'"$ASSISTANT_MSG_ID"'": {"id": "'"$ASSISTANT_MSG_ID"'", "parentId": "'"$USER_MSG_ID"'", "childrenIds": [],
          "role": "assistant", "content": "", "model": "'"$MODEL"'", "done": false, "timestamp": '"$TS"'}
      }
    }
  }}' | jq -r '.id')
```

接着按第 1 步开始生成回复，以 `"chat_id": "'"$CHAT_ID"'"` 替代 `"parent_id": null`，并沿用相同的 `user_message` 和 `id`。一定要发送 `user_message`，因为保存的回复会据此确定其父消息。省略后重新加载聊天时，问题将不再显示。

## 实时跟踪回复 {#stream-the-reply}

生成回复时，Open WebUI 通过 Socket.IO 推送内容。套接字需要会话 token，API 密钥无法使用，因此请先登录。示例使用 [python-socketio](https://pypi.org/project/python-socketio/)：

```python
import requests
import socketio

URL = "http://localhost:3000"
token = requests.post(f"{URL}/api/v1/auths/signin",
                      json={"email": "you@example.com", "password": "..."}).json()["token"]

sio = socketio.Client()

@sio.on("events")
def on_event(message):
    event = message["data"]
    if event["type"] == "chat:completion":
        data = event["data"]
        print(data.get("content", ""), end="\r")
        if data.get("done"):
            print()

sio.connect(URL, socketio_path="/ws/socket.io", auth={"token": token}, transports=["websocket"])
sio.wait()
```

每个 `chat:completion` 事件都携带当前已生成的回复，末尾带有 `done: true`。同时生成多个回复时，按 `message["chat_id"]` 和 `message["message_id"]` 筛选。[套接字上的回复格式是什么？](/reference/api/chats#chat-output-events)列出了所有类型。

## 聊天为什么没有正确显示？ {#troubleshooting}

| 症状 | 原因 | 修复方式 |
| :--- | :--- | :--- |
| 聊天已存在，但在浏览器中显示为空 | 预先创建的消息缺少 `parentId`，或父消息的 `childrenIds` 没有列出该消息 | 为每条消息建立双向关联，或让补全请求自行创建消息 |
| 聊天显示起始界面 | 使用了 `current_id` 而非 `currentId` | 使用 camelCase `currentId` |
| 重新加载后问题消失 | 补全请求缺少 `user_message` | 发送 `user_message`，并填入用户消息的 `id` |
| 回复只显示为通知 | 聊天中没有助手消息，也未发送 `user_message` | 在补全请求中发送 `user_message` 和 `id` |
| 响应缺少 `chat_id` | 缺少 `session_id`，调用因此阻塞并返回 `null` | 发送一个 `session_id` |

若要让模型在同一流程中使用工具、Web 搜索或机器，请添加[工具与运行](/reference/api/tools-and-runs)中介绍的字段。
