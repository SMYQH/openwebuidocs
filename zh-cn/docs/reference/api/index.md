---
sidebar_position: 1
title: "快速入门"
---

# 快速入门 {#quickstart}

Open WebUI 在同一主机上提供兼容 OpenAI 的 API 和自己的 REST API。每次调用均需提供 Bearer 令牌，并以令牌所属用户的身份运行，使用该用户的模型、文件和权限。

## 如何获取 API 密钥？ {#authentication}

1. 请管理员启用 **API 密钥**。此选项在 **设置 > 身份验证**中。
2. 非管理员用户还需要 **API 密钥**功能权限。在 **设置 > 群组**中，可通过 **默认权限**或具体群组授予此权限。
3. 打开 **设置 > 个人资料**，找到 **API 密钥**。点击 **显示**（位于 **密钥**旁），再点击 **创建新密钥**。复制 `sk-...` 密钥。

通过 `Authorization: Bearer sk-...` 发送密钥。如果反向代理自身占用了 `Authorization`，请改用 `x-api-key`，或通过 [`CUSTOM_API_KEY_HEADER`](/reference/env-configuration#custom_api_key_header)重命名该请求头。同一位置标为 **JWT 令牌**的会话令牌也可以用于调用。[实时套接字](/reference/api/chats#real-time-events)只接受此令牌。有关轮换和代理配置，请参阅[API 密钥](/features/authentication-access/api-keys)。

启用 **API 密钥端点限制**后（位于 **设置 > 身份验证**），密钥只能调用 **允许的端点**中列出的路径。系统检查调用的确切路径，因此 `/api/chat/completions` 不涵盖它的别名 `/api/v1/chat/completions`。

## 首次调用 {#quickstart-1}

```bash
export OWUI_URL=http://localhost:3000
export OWUI_KEY=sk-...

# List the models you can use
curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/models" | jq -r '.data[].id'

# Ask a model something
curl -s "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "gpt-5.6-sol", "messages": [{"role": "user", "content": "Why is the sky blue?"}]}' \
  | jq -r '.choices[0].message.content'

# Upload a file, wait for it to be indexed, then ask about it
FILE_ID=$(curl -s -H "Authorization: Bearer $OWUI_KEY" \
  -F "file=@report.pdf" \
  "$OWUI_URL/api/v1/files/?process_in_background=false" | jq -r '.id')

curl -s "$OWUI_URL/api/chat/completions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"model\": \"gpt-5.6-sol\",
       \"messages\": [{\"role\": \"user\", \"content\": \"Summarize this report.\"}],
       \"files\": [{\"type\": \"file\", \"id\": \"$FILE_ID\"}]}" \
  | jq -r '.choices[0].message.content'
```

兼容 OpenAI 的客户端如果会将 `/models` 和 `/chat/completions` 拼接到基础 URL 后，可使用基础 URL `$OWUI_URL/api/v1`。有关 Anthropic SDK 和 Claude Code，请参阅[Anthropic Messages API](/reference/api/completions#anthropic)。有关原生 Ollama 客户端，请参阅[Ollama 代理](/reference/api/completions#ollama)。

## 在哪里查看完整的端点列表？ {#where-is-the-full-list-of-endpoints}

后端在 `/docs` 提供 Swagger UI，在 `/openapi.json` 提供 OpenAPI 结构定义。这两项功能仅在 `ENV=dev` 下开启。Docker 镜像设置了 `ENV=prod`，因此两者均关闭。要在测试实例上查看，请设置 `ENV=dev` 并重新创建容器。生产环境请保持 `ENV=prod`。

本页列出集成最常用的端点。`/api/v1` 下的路径可能随版本变更。如果发现不一致，请查看当前版本的 `/docs`。

## 各页面介绍哪些内容？ {#which-page-covers-what}

| 任务 | 参考文档 |
| :--- | :--- |
| 从 OpenAI、Anthropic 或 Ollama 代码发送提示词，或生成嵌入向量 | [补全](/reference/api/completions) |
| 将回答保存到聊天，读取消息树，跟踪实时事件 | [聊天](/reference/api/chats) |
| 列出、创建、导出或同步模型 | [模型](/reference/api/models) |
| 上传文件，构建并搜索知识库 | [文件与知识库](/reference/api/files-and-knowledge) |
| 让 Open WebUI 执行工具，跟踪和取消运行 | [工具与运行](/reference/api/tools-and-runs) |
| 转录或合成语音，生成或编辑图像 | [音频与图像](/reference/api/audio-and-images) |
| 管理用户和群组，使用原生应用登录 | [用户与身份验证](/reference/api/users) |
| 将自有搜索服务接入网页搜索 | [搜索服务提供商](/reference/api/search-provider) |
