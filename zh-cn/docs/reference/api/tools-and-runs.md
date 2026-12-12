---
sidebar_position: 6
title: "工具与运行"
---

# 工具与运行 {#tools--runs}

发送提示词，让 Open WebUI 执行工具，再读取生成完毕的回复。模型决定调用工具后，Open WebUI 会以你的用户权限执行工具，把结果返回给模型，并重复此过程，直到模型生成完毕。支持以下工具：

- **[内置工具](/features/tools/built-in-tools)**，包括网页搜索、知识库、代码解释器、记忆等。
- **[工作空间工具](/features/tools)**，即你自己的 Python 工具。
- [**MCP 服务器**](/features/tools/mcp)和在 Open WebUI 中配置的 OpenAPI 工具服务器。
- [**Open Terminal**](/features/open-terminal)机器。

## 如何选择模式？ {#the-one-rule-that-decides-your-whole-integration}

`POST /api/chat/completions` 根据请求字段采用以下三种方式之一处理工具：

| 你发送的内容 | 由谁运行工具 | 答案从哪里返回 | 内置工具 |
| :--- | :--- | :--- | :--- |
| 已保存的对话（通过 `chat_id` 指定，或通过 `parent_id: null` 创建）+ `id` + `stream: true` + `session_id` | **Open WebUI** 执行完整的多轮循环 | **对话记录**和套接字 | 支持 |
| `params.function_calling: "legacy"` + `tool_ids` | **Open WebUI** 在模型回复前执行一轮工具调用 | **HTTP 响应**，采用 OpenAI 格式 | 不支持 |
| 均未提供 | **无人执行**。原始 `tool_calls` 返回给调用方 | HTTP 响应 | 不支持 |

原生工具调用循环会写入对话，因此请求必须指定对话和助手消息才会运行。你可采用以下两种集成方式：

- **[完整智能体循环](#path-a-full-agentic-loop)**：通过几次请求即可使用所有工具。
- **[单次请求](#path-b-one-request-answer-in-the-body)**：回复在响应正文中，只执行一轮工具调用，不支持内置工具。

## 前置条件 {#before-you-start}

| 你需要 | 在哪里获取 |
| :--- | :--- |
| API 密钥 | [如何获取 API 密钥？](/reference/api#authentication) |
| 工具所需权限 | 密钥以你的身份执行操作。网页搜索、代码解释器、图像生成、笔记、频道、记忆和文件上传各自需要相应的[用户权限](/features/authentication-access/rbac/permissions)，并且需要在实例级启用。你无法在浏览器中执行的操作，使用密钥也无法执行。 |
| 使用**原生**函数调用的模型 | 这是默认模式，也是唯一支持内置工具和多轮循环的模式。请参阅[原生还是旧版工具调用？](/features/tools#tool-calling-modes-default-vs-native) |
| 已为模型启用内置工具 | 检查模型的**内置工具**类别。请参阅[内置工具的启用条件](/features/tools/built-in-tools#what-turns-a-built-in-tool-on)。 |

## 可以发送哪些工具 ID？ {#which-tool-ids-can-i-send}

```bash
# Workspace tools and tool servers you can use (.id goes in tool_ids)
curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/tools/" | jq '.[] | {id, name}'

# Machines you can use (.id goes in machine_id)
curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/machines/" | jq '.[] | {id, name, scope}'

# The tools one MCP server offers
curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/tools/id/server:mcp:<server-id>/specs"
```

- **工作空间工具**使用各自的工具 ID。**MCP 服务器**使用 `server:mcp:<server-id>`。请先在 Open WebUI 中配置服务器，参阅[模型上下文协议（MCP）](/features/tools/mcp)。
- Open WebUI 在解析每个工具服务器前，会检查你是否有权访问。对于受 OAuth 保护的 MCP 服务器，密钥所属用户必须先在浏览器中完成一次 OAuth 登录。
- 查询工具规范会返回 `{"specs": [{"name", "description"}]}`。其他 ID 或无法访问的服务器会返回 `404`。尚未登录的 OAuth 服务器会返回 `401`，未在 15 秒内响应的服务器会返回 `504`，其他故障会返回 `502`。

**模型的默认值只在浏览器中生效。** Web 界面将模型的**工具**（`meta.toolIds`）复制到 `tool_ids`，将**默认功能**复制到 `features`，将机器（`meta.machineId`）复制到 `machine_id`。请通过 `GET /api/v1/models/model?id=<model-id>` 读取这些值并自行发送。缺少 `machine_id` 时，模型无法使用机器工具。

**请勿发送自定义 `tools` 数组。** 如果请求包含 `tools` 键，服务器会跳过所有工具解析，直接把你的定义转发给模型。如需为单次请求禁用内置工具，请发送 `"tools": []`。保存在模型上的 `tools` 自定义参数行为不同，Open WebUI 仍会解析自身的工具，并把两组工具一起发送。

### 哪些机器需要已保存的对话？ {#machine-scope}

机器的 `scope` 决定请求必须携带哪些信息：

| `scope` | 请求所需信息 |
| :--- | :--- |
| `null` 或 `user` | 无需额外信息 |
| `chat` | 已保存的对话。每个对话各有一个机器实例 |
| `model` | 你有权访问的模型 |

`chat` 作用域的机器仅可用于[完整智能体循环](#path-a-full-agentic-loop)，因为单次请求模式不会保存对话。[创建机器](/features/open-terminal/terminals/orchestration/creating-terminals#machine-scope)介绍了各作用域。

## 执行完整智能体循环 {#path-a-full-agentic-loop}

这与 Web 界面的工作流程相同，无需打开浏览器。启动回复，等待运行完成，然后读取对话。

### 启动回复 {#a2-fire-the-completion}

发送 `"parent_id": null` 且不指定 `chat_id` 时，服务器会创建对话。服务器写入你的用户消息，并按你指定的 `id` 写入一条空白助手消息。

```bash
USER_MSG_ID=$(uuidgen); ASSISTANT_MSG_ID=$(uuidgen)
PROMPT="Search the web for the latest Open WebUI release and summarize it."

CHAT_ID=$(curl -s -X POST "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d "{
    \"model\": \"gpt-5.6-sol\",
    \"messages\": [{\"role\": \"user\", \"content\": \"$PROMPT\"}],
    \"stream\": true,
    \"parent_id\": null,
    \"user_message\": {\"id\": \"$USER_MSG_ID\", \"role\": \"user\", \"content\": \"$PROMPT\", \"parentId\": null},
    \"id\": \"$ASSISTANT_MSG_ID\",
    \"session_id\": \"api-$(uuidgen)\",
    \"features\": {\"web_search\": true, \"code_interpreter\": true},
    \"tool_ids\": [\"my_workspace_tool\", \"server:mcp:my_mcp_server\"],
    \"machine_id\": \"open-terminal\",
    \"background_tasks\": {\"title_generation\": false, \"tags_generation\": false, \"follow_up_generation\": false}
  }" | jq -r '.chat_id')
```

服务器立即返回 `{"status": true, "run_ids": ["..."], "chat_id": "..."}`。

| 字段 | 用途 |
| :--- | :--- |
| `stream: true` | 原生工具调用循环只在流式响应路径中运行。 |
| `parent_id: null` 或 `chat_id` | 创建对话，或指定需要写入的已保存对话。没有对话时，服务器不会执行工具。 |
| `id` | 用于写入回复的助手消息。 |
| `user_message` | 这条回复所回答的用户消息。如果使用现有对话，请将它的 `parentId` 设为上一条助手消息。 |
| `session_id` | 任意非空字符串。启用内置工具并在后台生成回复。 |
| `features` | 启用 `web_search`、`code_interpreter`、`image_generation` 或 `memory`。其他内置工具（知识库、文件、笔记、频道、日历、自动化、对话、时间、待办事项、任务、子智能体）无需标志，实例设置、用户权限和模型均允许时即可使用。待办事项还需要已保存的对话。 |
| `tool_ids` | 工作区工具和 MCP 服务器。可选。 |
| `machine_id` | 机器。可选。 |
| `background_tasks` | 如果无需额外的模型调用，请关闭标题、标签和后续问题生成。 |

[对话](/reference/api/chats#completion-and-chat)介绍了这些字段及其构造的消息树。

### 等待运行完成 {#a3-wait-for-it-to-finish}

`GET /api/v1/chats/{id}` 返回的 `run_ids` 表示仍在生成的回复。该列表为空时，同一响应中即可读取回复：

```bash
while :; do
  CHAT=$(curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/chats/$CHAT_ID")
  [ "$(echo "$CHAT" | jq '.run_ids | length')" = "0" ] && break
  sleep 2
done
echo "$CHAT" | jq -r ".chat.history.messages[\"$ASSISTANT_MSG_ID\"].content"
```

`content` 是纯文本回复。这条消息还包含 `output`（推理过程、工具调用及其结果）、`usage` 和 `sources`。如需实时跟踪回复，可监听[套接字](/reference/api/chats#chat-output-events)，无需轮询。

### 不保留对话 {#a5-if-you-did-not-want-the-chat-saved}

循环会向用户的对话列表写入一条真实对话。用完后可删除：

```bash
curl -s -X DELETE -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/chats/$CHAT_ID"
```

将 `chat_id` 设为 `temporary:<session_id>`，同时将相同的会话 ID 作为 `session_id` 发送，可执行完整循环而不保存对话。`<session_id>` 必须是你本人已登录客户端的 Socket.IO 会话 ID，输出仅发送到对应的套接字。其他 `temporary:` ID 均返回 `404`。

### 不发送 `session_id` {#blocking-variant-no-session_id}

不发送 `session_id` 时，请求会阻塞到循环完成，然后返回 `null`，且只会执行 `tool_ids`、`machine_id` 和 MCP 对应的工具。响应不包含 `chat_id`，因此请将此方式用于通过 `POST /api/v1/chats/new` 创建的对话。

## 通过单次请求获取回复 {#path-b-one-request-answer-in-the-body}

将请求切换为旧版函数调用，即可获取已利用工具结果生成的标准 OpenAI 补全：

```bash
curl -s -X POST "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-5.6-sol",
    "messages": [{"role": "user", "content": "What does my_workspace_tool say about order 4711?"}],
    "params": {"function_calling": "legacy"},
    "tool_ids": ["my_workspace_tool", "server:mcp:my_mcp_server"]
  }'
```

Open WebUI 询问系统模型需要调用哪些工具，执行这些工具，把结果添加到提示词后，再执行补全。整个过程不会保存对话。响应的顶层 `sources` 数组包含每个工具的结果。使用 `"stream": true` 时，工具执行完毕后首先发送 `sources` 帧。

此模式只执行一轮工具调用，不支持内置工具或 `chat` 作用域的机器。旧版模式要求系统模型能够稳定返回 JSON。请参阅[原生还是旧版工具调用？](/features/tools#tool-calling-modes-default-vs-native)

## 各模式的响应 {#what-you-actually-get-back-by-mode}

| 请求 | HTTP 响应 |
| :--- | :--- |
| 智能体循环，包含 `session_id` | 立即返回 `{"status": true, "run_ids": [...], "chat_id": "..."}` |
| 智能体循环，无 `session_id` | 循环结束后返回 `null` |
| 单次请求，`stream: false` | 对话补全对象和 `sources` |
| 单次请求，`stream: true` | SSE，依次发送 `sources` 帧、OpenAI 增量和 `[DONE]` |
| 原生模式，无对话 | OpenAI 响应，包含**未执行**的 `tool_calls` |

## 运行 {#runs}

一次运行是仍在后台生成的回复或子智能体任务。配置 Redis 后，运行信息存储在其中，因此任何实例均可列出或停止运行。

| 端点 | 用途 |
| :--- | :--- |
| `GET /api/v1/chats/{id}/runs` | 返回 `{"run_ids": [...]}`，列出你在对话中的运行。没有回复正在生成或你没有写入权限时，列表为空。 |
| `GET /api/v1/chats/{id}` | 返回对话，其中包含同样的 `run_ids`。 |
| `POST /api/v1/chats/{id}/runs/cancel` | 停止你在对话中的运行。等待工具审批的回复会结束，尚待审批的调用会标记为已拒绝。 |
| `POST /api/v1/chats/{id}/runs/resume` | 针对 `temporary:` 对话，发送请求正文 `{"session_id": "..."}`，重新关联新的套接字，并获取 `run_ids` 和已缓冲的 `streams`。对话过期后返回 `404`。 |
| `GET /api/v1/runs` | 仅限管理员。以 `{"runs": [...]}` 格式列出实例上的所有活动运行。 |
| `POST /api/v1/runs/{run_id}/cancel` | 仅限管理员。停止单次运行。运行不存在时返回 `404`。 |

## 审批或回答工具调用 {#tool-approvals}

启用[工具审批](/features/tools#tool-approval)后，回复可能会停在需要决定的工具调用处。请求的 `params.tool_approval_mode` 选择 `full`、`ask` 或 `auto`，实例设置可以降低此模式的权限。等待处理的调用以 `function_call` 项的形式记录在助手消息的 `output` 中，其 `status` 为 `pending` 或 `requires_approval`，`chat:active` 事件会携带 `pending_approval: true`。

```bash
curl -s -X POST "$OWUI_URL/api/v1/chats/$CHAT_ID/messages/$ASSISTANT_MSG_ID/resolve" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"call_id": "call_abc123", "action": "approve"}'
```

`action` 可设为 `approve` 或 `reject`，也可设为 `answer` 来回答 `ask_user` 问题，答案以对象形式放在 `answers` 中。最后一个待处理调用解决后，回复将继续生成，响应会携带新的 `run_ids`。

## 可复用脚本 {#reusable-script}

设置常量并调用 `run()`。

```python
"""Run a prompt through Open WebUI with server-side tool calling."""

import time
import uuid

import requests

OWUI_URL = "http://localhost:3000"
OWUI_KEY = "sk-..."
MODEL = "gpt-5.6-sol"
DELETE_CHAT_WHEN_DONE = True  # False keeps the conversation in the user's chat list

HEADERS = {"Authorization": f"Bearer {OWUI_KEY}", "Content-Type": "application/json"}


def run(prompt, tool_ids=None, machine_id=None, features=None, system=None, timeout=600):
    """Return the finished assistant message (content, output, usage, sources)."""
    user_msg_id, assistant_msg_id = str(uuid.uuid4()), str(uuid.uuid4())
    body = {
        "model": MODEL,
        "messages": ([{"role": "system", "content": system}] if system else [])
        + [{"role": "user", "content": prompt}],
        "stream": True,
        "parent_id": None,  # create a new chat
        "user_message": {"id": user_msg_id, "role": "user", "content": prompt, "parentId": None},
        "id": assistant_msg_id,
        "session_id": f"api-{uuid.uuid4()}",  # built-in tools, background run
        "features": features or {"web_search": True, "code_interpreter": True},
        "background_tasks": {
            "title_generation": False,
            "tags_generation": False,
            "follow_up_generation": False,
        },
    }
    if tool_ids:
        body["tool_ids"] = tool_ids
    if machine_id:
        body["machine_id"] = machine_id

    started = requests.post(f"{OWUI_URL}/api/chat/completions", headers=HEADERS, json=body)
    started.raise_for_status()
    chat_id = started.json()["chat_id"]

    deadline = time.time() + timeout
    while True:
        chat = requests.get(f"{OWUI_URL}/api/v1/chats/{chat_id}", headers=HEADERS)
        chat.raise_for_status()
        chat = chat.json()
        if not chat.get("run_ids"):
            break
        if time.time() > deadline:
            raise TimeoutError(f"chat {chat_id} did not finish within {timeout}s")
        time.sleep(2)

    if DELETE_CHAT_WHEN_DONE:
        requests.delete(f"{OWUI_URL}/api/v1/chats/{chat_id}", headers=HEADERS)

    return chat["chat"]["history"]["messages"][assistant_msg_id]


def run_single_request(prompt, tool_ids=None, machine_id=None):
    """One call, completion in the body. One tool round, no built-in tools."""
    body = {
        "model": MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "params": {"function_calling": "legacy"},
    }
    if tool_ids:
        body["tool_ids"] = tool_ids
    if machine_id:
        body["machine_id"] = machine_id
    response = requests.post(f"{OWUI_URL}/api/chat/completions", headers=HEADERS, json=body)
    response.raise_for_status()
    return response.json()


if __name__ == "__main__":
    print(run("Search the web for the newest Open WebUI release, then write a three-bullet summary.")["content"])
```

如需继续对话，请发送下一轮消息，指定 `chat_id`、新的 `id` 和 `user_message`，并将其 `parentId` 指向上一条助手消息。示例请参阅[从后端驱动对话](/tutorials/integrations/backend-driven-chat#send-a-follow-up)。

## 工具为何没有运行？ {#gotchas}

| 现象 | 原因 | 解决方法 |
| :--- | :--- | :--- |
| 响应包含需要你执行的 `tool_calls` | 原生模式下未指定对话 | 使用智能体循环或旧版模式 |
| 未调用工具，`stream` 为 `false` | 原生循环仅在流式响应路径中运行 | 发送 `stream: true` |
| 已发送 `stream: true`，但未收到流式响应 | 模型的**流式对话响应**参数覆盖了请求 | 清除此模型参数 |
| 网页搜索、代码解释器、记忆或图像生成始终不可用 | 缺少 `session_id`、缺少相应的 `features` 标志、缺少权限、实例未启用，或模型的相应**内置工具**类别已关闭 | 按此顺序检查 |
| `execute_code` 返回 "WebSocket connection required" | 代码解释器使用在浏览器中运行的 `pyodide` 引擎 | 将引擎切换为 **Jupyter**，设置位于**设置 > 代码执行**，或移除 `code_interpreter`（位于 `features` 中） |
| 文件工具（`view_file`、`grep_chat_files` 等）不可用 | 请求必须包含 `files` 和 `session_id`，模型需开启**文件上传**能力，并关闭**预加载文件** | 请参阅[提示词缓存与上下文优化](/features/models/prompt-caching) |
| `Machine unavailable: ...` | 机器无法访问、已禁用或未与你共享。单次请求模式返回 `503`，智能体循环在回复中显示错误 | 检查使用此密钥调用 `GET /api/v1/machines/` 时是否会返回该 ID |
| `Machine unavailable: 409: This machine requires a saved chat` | 使用 `chat` 作用域的机器时未指定已保存的对话 | 使用智能体循环或换一台机器 |
| MCP 工具连接失败 | 密钥所属用户尚未登录采用 OAuth 的 MCP 服务器 | 使用该用户在浏览器中完成一次 OAuth 流程 |
| 回复一直等待 | 工具调用正在等待审批 | [处理该调用](#tool-approvals)，或取消运行 |
