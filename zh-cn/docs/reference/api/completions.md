---
sidebar_position: 2
title: "补全"
---

# 补全 {#completions}

向 Open WebUI 中的任意模型发送提示词，或生成嵌入向量。使用 `/api/chat/completions` 供兼容 OpenAI 的代码调用，使用 `/api/v1/messages` 供 Anthropic SDK 和 Claude Code 调用，使用 `/ollama` 供原生 Ollama 客户端调用。只有 `/api/chat/completions` 会应用工作区模型、过滤器、工具和知识库。

## `POST /api/chat/completions` {#chat-completions}

兼容 OpenAI 的聊天端点，适用于 Open WebUI 中的每种模型：Ollama、兼容 OpenAI 的连接、工作区模型和 Function 模型。`/api/v1/chat/completions` 是别名。设置 `"stream": true` 可启用流式响应。通过 Responses API 连接的模型也以 Chat Completions 格式回复。回复被截断时，`finish_reason` 设为 `length` 或 `content_filter`。

Open WebUI 向 OpenAI 请求添加以下字段：

| 字段 | 用途 |
| :--- | :--- |
| `files` | 要搜索的文件和知识库，格式为 `[{"type": "file", "id": "..."}]` 或 `[{"type": "collection", "id": "..."}]`。请参阅[向模型询问文件内容](#ask-a-model-about-files-and-knowledge)。 |
| `tool_ids` | 要在服务端运行的工作区工具和工具服务器。请参阅[工具与运行](/reference/api/tools-and-runs)。 |
| `features` | 开启 `web_search`、`code_interpreter`、`image_generation` 或 `memory`。 |
| `filter_ids` | 要运行的可切换过滤器。适用于全局过滤器和模型挂载的过滤器。 |
| `params` | Open WebUI 参数，例如 `function_calling` 和 `model_controls`。 |
| `chat_id`、`id`、`user_message`、`parent_id`、`session_id` | 将回复写入保存的聊天，响应中不返回回复。请参阅[聊天](/reference/api/chats#completion-and-chat)。 |

**哪个路由会应用工作区模型**？只有此端点会同时应用工作区模型的基础模型、系统提示词、参数和过滤器。`/openai` 下的代理路由只应用其中部分设置：

| 路由 | 如何处理工作区模型 |
| :--- | :--- |
| `POST /api/chat/completions` | 应用基础模型、系统提示词、参数和过滤器。工具、知识库和默认功能只有在请求指定时才应用。 |
| `POST /openai/chat/completions` | 换用基础模型，应用系统提示词和参数。 |
| `POST /openai/responses` | 不应用工作区模型的设置。请发送提供商自己的模型 ID。工作区模型 ID 会发送给第一个 OpenAI 连接，通常会被拒绝。 |

在这两个 `/openai` 路由上，非管理员请求没有保存模型记录的模型时，会收到 `403` 和 `Model not found`，除非启用了 [`BYPASS_MODEL_ACCESS_CONTROL`](/reference/env-configuration#bypass_model_access_control)。

## 普通 API 调用会缺少哪些设置？ {#what-does-a-plain-api-call-leave-out}

网页界面构建请求时会填入部分模型设置。通过 API 调用时，需要自行传入这些设置：

- **工具。**把模型的**工具** ID 放入 `tool_ids`。`GET /api/v1/models/model?id=<model-id>` 会在 `meta.toolIds` 中列出这些 ID。
- **默认功能。**把模型的**默认功能**放入 `features`。
- **知识库与网页搜索。**在默认的原生函数调用模式下，只有带 `session_id` 的请求才能使用知识库搜索、网页搜索等内置工具。如果没有该字段，请发送 `"params": {"function_calling": "legacy"}`。Open WebUI 会在模型回答前搜索其知识库，并根据 `features` 中的设置执行网页搜索或图像生成。无论使用哪种方式，系统都会搜索 `files` 列出的文件和知识库，除非模型关闭了**预加载文件**。
- **过滤器。**全局过滤器和模型挂载的过滤器都会运行。可切换的过滤器只有在其 ID 出现在 `filter_ids` 中时才运行。仅网页界面会添加标记为**新聊天中默认启用**的过滤器。

## 哪些参数优先？ {#which-parameters-win}

以请求为准。工作区模型保存的参数，以及**模型默认值**（实例级，位于**设置 > 模型**）只会补齐请求未提供的参数。因此 `temperature`、`max_tokens`、`top_p`、`seed`、`stop`、`reasoning_effort`、`response_format`、`logit_bias` 和 Ollama 模型的 `options` 都保留请求中的值。对于 Ollama 模型，`max_tokens` 或 `max_completion_tokens` 传给 Ollama 时会转换为 `num_predict`。两项都传入时，`max_completion_tokens` 优先。`reasoning_effort` 和 `logit_bias` 不会转发。模型的**流式聊天响应**参数是例外：无论 `stream` 的值是什么，都由该参数决定是否流式传输回复。

设有[模型控件](/features/models#model-controls)的模型也会在 API 调用中应用各控件的默认选项。要选择其他选项，请在 `params.model_controls` 下以模型 ID 为键发送控件和选项 ID。`GET /api/models` 在 `info.params.model_controls` 中列出模型的控件。

```json
{
  "model": "gpt-5",
  "messages": [{ "role": "user", "content": "Plan a three-day trip to Lisbon." }],
  "params": { "model_controls": { "gpt-5": { "thinking": "high" } } }
}
```

任何有权访问模型的调用方都可选择选项，无论其聊天控件权限如何。模型中已不存在的控件会被忽略。指定控件中已不存在的选项时返回 `400`。

## 如何读取 `usage`？ {#how-do-i-read-usage}

模型启用了相关能力时，Open WebUI 会向提供商请求流式回复的用量。这项能力是**用量**，系统会自行设置 `stream_options.include_usage`。使用工具的回复涉及多次模型调用。`input_tokens`、`output_tokens`、`total_tokens` 和 `cost` 汇总全部调用，`prompt_tokens` 和 `completion_tokens` 仅记录最后一次调用。

提供商拒绝请求时，端点会返回其状态码和错误，例如触发速率限制会返回 `429`，并原样转发 `Retry-After` 和 `retry-after-ms`。OpenAI、Ollama 和 Anthropic 的代理路由也会转发这些响应头。

## API 调用会运行过滤器吗？ {#do-filters-run-on-api-calls}

`inlet()` 和 `stream()` 始终运行。`outlet()` 默认在 `/api/chat/completions` 之后运行，无论是否流式传输，由 [`ENABLE_API_OUTLET_FILTERS`](/reference/env-configuration#enable_api_outlet_filters) 控制。它只修改已存储的聊天，并发出 `chat:outlet` 事件。客户端接收到的是出口过滤前的内容。要通过 HTTP 获取过滤后的文本，请在补全后调用 `POST /api/chat/completed`，它会对你发送的载荷执行 `outlet()` 并返回结果。该端点已标为弃用，但目前仍可完成此操作。

```bash
curl -s -X POST "$OWUI_URL/api/chat/completed" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "gpt-5.6-sol",
       "messages": [{"role": "user", "content": "Hello"}, {"role": "assistant", "content": "Hi! How can I help?"}]}'
```

[过滤函数](/reference/plugins/functions#filter-api-requests)详细介绍了过滤器的行为。

## 向模型询问文件和知识库内容 {#ask-a-model-about-files-and-knowledge}

在 `files` 中指定文件或知识库。检索会在模型回答前运行。

```bash
curl -s "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "gpt-5.6-sol",
       "messages": [{"role": "user", "content": "What changed in the Q3 policy?"}],
       "files": [{"type": "collection", "id": "KNOWLEDGE_ID"}]}'
```

## 如何读取引用？ {#reading-the-citations-in-the-response}

检索到内容时，普通 API 请求的响应会带有来源（请求不含 `session_id` 和 `chat_id`）：

- **非流式**：顶层的 `sources` 键，与 `choices` 同级。
- **流式**：第一个事件是 `data: {"sources": [...]}`，早于模型的第一个数据块。它不包含 `choices`。如果从每个事件读取 `choices[0].delta.content`，请跳过此事件。

每个条目包含 `source`（文件或集合）、`document`（检索到的文本块）和 `metadata`（每个文本块对应一个对象）。如果向量数据库返回距离，还会包含 `distances`。未检索到任何内容时不会返回来源字段。

## 生成嵌入向量 {#embeddings}

`POST /api/embeddings` 接受 OpenAI 格式的请求体 `{"model": "...", "input": [...]}`，并通过 `data[].embedding` 返回向量。`/api/v1/embeddings` 是别名。`model` 必须是 `GET /api/models` 返回的模型之一。**设置 > 文档**中的嵌入模型独立配置，仅供检索使用。要使用 Ollama 原生嵌入格式，请调用 [Ollama API](#ollama)。

## 使用 Anthropic Messages API {#anthropic}


Open WebUI 提供 Anthropic Messages API，端点为 `POST /api/v1/messages`。Anthropic SDK 和 Claude Code 因此可以使用 Open WebUI 中的任意模型，包括本地模型。

### 如何将 Claude Code 连接到 Open WebUI？ {#how-do-i-point-claude-code-at-open-webui}

```bash
export ANTHROPIC_BASE_URL="http://localhost:3000/api"
export ANTHROPIC_API_KEY="YOUR_OPEN_WEBUI_API_KEY"
claude
```

也可以在 `~/.claude/settings.json` 中完成一次性配置：

```json
{
  "env": {
    "ANTHROPIC_BASE_URL": "http://localhost:3000/api",
    "ANTHROPIC_AUTH_TOKEN": "YOUR_OPEN_WEBUI_API_KEY"
  }
}
```

基础 URL 应以 `/api` 结尾，勿使用 `/api/v1`。客户端会自行追加 `/v1/messages`。请求须通过 Open WebUI 的身份验证和模型访问控制。密钥的配置见[如何获取 API 密钥？](/reference/api#authentication)。

### 如何使用 Anthropic SDK？ {#how-do-i-use-the-anthropic-sdk}

```python
from anthropic import Anthropic

client = Anthropic(api_key="YOUR_OPEN_WEBUI_API_KEY", base_url="http://localhost:3000/api")

message = client.messages.create(
    model="gpt-5.6-sol",
    max_tokens=1024,
    messages=[{"role": "user", "content": "Why is the sky blue?"}],
)
print(message.content[0].text)
```

`model` 是 Open WebUI 在 `GET /api/models` 中列出的模型 ID。

### 端点支持什么？ {#what-does-the-endpoint-accept}

| | |
| :--- | :--- |
| 路径 | `POST /api/v1/messages`，别名为 `POST /api/message` |
| 身份验证 | `x-api-key: <key>` 或 `Authorization: Bearer <key>` |
| 流式传输 | `"stream": true` 返回 Anthropic 服务器发送事件 |
| 工具 | `tools` 和 `tool_choice`。以 `tool_use` 块返回工具调用 |
| 思考 | 以 `thinking` 块返回模型的推理 |
| 推理力度 | `reasoning_effort` 和 `output_config.effort` 映射到模型的推理力度 |
| 结构化输出 | `output_config.format`（`json_schema` 或 `json_object`）映射到响应格式 |

```bash
curl -s http://localhost:3000/api/v1/messages \
  -H "x-api-key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "gpt-5.6-sol", "max_tokens": 1024,
       "messages": [{"role": "user", "content": "Why is the sky blue?"}]}'
```

### 如何处理请求？ {#what-happens-to-the-request}

对于大多数连接，Open WebUI 会将请求转换为 Chat Completions 格式，通过 [`/api/chat/completions`](/reference/api/completions#chat-completions) 应用模型的过滤器并运行，再将回复转换回原格式。请求发送的参数（例如 `max_tokens`）会原样传给提供商。标准转换范围之外的参数会被丢弃，除非在连接的**透传参数**中列出（`passthrough_params`，以逗号分隔，或用 `*` 表示全部）。

如果连接本身支持 Anthropic Messages API，则会原样转发请求，没有转换造成的损失。这适用于使用 Anthropic 基础 URL 的连接，或将**提供商**设为 **LiteLLM** 的连接（位于**高级**设置中）。这种方式不会运行过滤器、工具和知识库。其他提供商请参阅[提供商设置](/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible#the-provider-setting)。

### 如何报告用量？ {#how-is-usage-reported}

流式传输时，最后一个 `message_delta` 带有用量。否则用量位于 `usage`。如果提供商发来缓存计数（`cache_creation_input_tokens`、`cache_read_input_tokens`）、`output_tokens_details`、`server_tool_use` 和 `service_tier`，会原样传递。兼容 OpenAI 的提供商的 `prompt_tokens_details.cached_tokens` 会转换为 `cache_read_input_tokens`，而 `input_tokens` 仅计入未缓存的提示词。

只有在模型编辑器中启用了**用量**能力时，才会请求提供商的用量数据。否则使用 Open WebUI 自行计算的计数。系统会在发出请求前尽可能统计输入词元，统计失败也不会影响请求。

### 如何在发送前统计词元？ {#how-do-i-count-tokens-before-sending}

`POST /api/v1/messages/count_tokens`（别名 `/api/message/count_tokens`）接受相同的请求体，返回 `{"input_tokens": <int>}`，无需运行模型。

```bash
curl -s http://localhost:3000/api/v1/messages/count_tokens \
  -H "x-api-key: YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "gpt-5.6-sol", "messages": [{"role": "user", "content": "Why is the sky blue?"}]}'
```

计数由模型所用的提供商给出。如果提供商不支持词元统计，调用会失败并返回 `502`。


## 使用 Ollama API {#ollama}


Open WebUI 转发 Ollama 自身的 API，使用 `/ollama` 路由前缀，并执行身份验证和模型访问控制。将原生 Ollama 客户端指向 `http://localhost:3000/ollama`，并以 Bearer 令牌发送你的 [API 密钥](/reference/api#authentication)。

```bash
curl http://localhost:3000/ollama/api/generate \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "qwen3.6:27b", "prompt": "Why is the sky blue?"}'
```

POST 请求必须提供 `Content-Type: application/json`，否则请求体可能无法解析。请求格式遵循 [Ollama 的规定](https://github.com/ollama/ollama/blob/main/docs/api.md)。

要使用过滤器、工具和知识库，请调用 [`/api/chat/completions`](/reference/api/completions#chat-completions)。代理不会应用这些功能。

### 代理了哪些原生路由？ {#which-native-routes-are-proxied}

| 路由 | 谁可以调用 |
| :--- | :--- |
| `GET /ollama/api/tags` | 所有用户。列出模型 |
| `POST /ollama/api/generate`、`/api/chat` | 有权访问模型的任何用户 |
| `POST /ollama/api/embed`、`/api/embeddings` | 有权访问模型的任何用户 |
| `POST /ollama/api/show` | 所有用户 |
| `GET /ollama/api/version` | 所有用户 |
| `GET /ollama/api/ps`、`POST /api/pull`、`/api/create`、`/api/copy`、`/api/unload`、`DELETE /api/delete`、`/api/push` | 仅限管理员 |

多数路由可添加 `/{url_idx}` 后缀来指定一个 Ollama 连接，例如 `/ollama/api/tags/0`。

```bash
curl -X POST http://localhost:3000/ollama/api/embed \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "nomic-embed-text", "input": ["Open WebUI is great!", "Second text"]}'
```

### 代理了哪些兼容 OpenAI 的路由？ {#which-openai-compatible-routes-does-it-proxy}

Ollama 的 `/v1` 路由由代理转发，并应用 Open WebUI 的模型解析和访问控制。对于 POST 路由，非管理员需要具备指定工作区模型的读取权限。请求抵达提供商前会从模型 ID 中删除连接的**前缀 ID**，再将其发送给 Ollama。

| 路由 | Open WebUI 应用的设置 |
| :--- | :--- |
| `POST /ollama/v1/chat/completions` | 将工作区模型替换为其基础模型，并应用其系统提示词和参数。 |
| `POST /ollama/v1/completions` | 换用基础模型并应用参数，但不应用系统提示词。 |
| `POST /ollama/v1/responses` | Responses API，供 Codex 等客户端使用。模型解析与聊天补全相同。 |
| `POST /ollama/v1/messages` | Anthropic Messages 格式。换用基础模型，其余内容原样转发。 |
| `POST /ollama/v1/embeddings` | OpenAI 格式的嵌入向量，适用于 Ollama 托管的嵌入模型。 |
| `GET /ollama/v1/models` | 返回所有已启用的 Ollama 连接中的模型，采用 OpenAI 格式。角色为 `user` 的用户只能看到拥有可读记录的模型，除非启用了 [`BYPASS_MODEL_ACCESS_CONTROL`](/reference/env-configuration#bypass_model_access_control)。使用 `/{url_idx}` 时仅限管理员调用。 |

每个路由都可以添加 `/{url_idx}` 后缀，例如 `/ollama/v1/chat/completions/0`。`/v1/messages` 和 `/v1/embeddings` 会返回 `503`，条件是已关闭 Ollama 集成。

```bash
curl -X POST http://localhost:3000/ollama/v1/responses \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "qwen3.6:27b", "input": "Why is the sky blue?"}'
```
