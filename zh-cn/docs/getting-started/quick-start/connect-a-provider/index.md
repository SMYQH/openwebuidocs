---
sidebar_position: 0
title: "连接本地与云端模型"
sidebar_label: "连接提供商"
description: "将本地模型服务器和托管 API 连接到 Open WebUI，在同一个界面中切换模型并比较回复。"
---

# 连接本地与云端模型 {#connect-a-provider}

将本地模型服务器与云端 API 连接到同一个 Open WebUI 实例。为每个提供商添加一条连接，然后选择在对话中使用哪个模型。

Open WebUI 支持 **Ollama**、**OpenAI 兼容 API** 和 **Open Responses** 等连接协议。只要采用其中一种协议，云端 API 或本地服务器就可以直接连接。添加 URL 和 API 密钥后，模型就会出现在下拉列表中。

---

## 工作原理 {#how-it-works}

```mermaid
flowchart LR
    A["Open WebUI<br/>(frontend)"]
    B["Provider API<br/>(cloud / local)"]
    C["Model<br/>(LLM / VLM)"]

    A -- HTTP --> B
    B -- Inference --> C
    C -- Tokens --> B
    B -- Stream --> A
```

![管理设置中的提供商连接](/images/admin/admin-connections.png)

1. **你在 Open WebUI 中输入消息**
2. Open WebUI 将消息发送到你的提供商 API 端点
3. 提供商在所选模型上执行推理
4. token **实时流式返回**到 Open WebUI
5. 你在聊天界面中看到回复

:::tip
在 **设置 > 连接**（管理员区域）中输入 URL 和 API 密钥，即可添加提供商。Open WebUI 可自动检测大多数提供商的可用模型。
:::

---

## 同时使用本地与云端模型 {#use-local-and-cloud-models-together}

你需要：一个正在运行的 Open WebUI 实例、管理员权限、一个可访问的本地模型服务器，以及你所选择的托管提供商的 API 密钥。

1. [连接 Ollama](/getting-started/quick-start/connect-a-provider/starting-with-ollama)，并确认已下载的本地模型出现在模型选择器中。
2. 按照 [OpenAI](/getting-started/quick-start/connect-a-provider/starting-with-openai)、[Anthropic](/getting-started/quick-start/connect-a-provider/starting-with-anthropic) 或[兼容 OpenAI 的提供商](/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible) 指南添加一条托管连接。
3. 开始一段对话，选择本地模型，发送一条简短的测试消息。然后另起一段对话选择托管模型，确认它也能正常回复。
4. 若要把同一条提示词同时发送给两个模型，请使用[多模型对话](/features/chat/#compare-models)。

选中的端点决定推理在何处执行。选择云端模型时，提示词和随附的上下文会发送给该提供商。对比多个模型时，提示词会发送到每个选中端点。单独配置的云端工具、内容提取和嵌入服务会继续使用各自的端点，无论本地使用哪个模型。为敏感内容选择提供商时，请参阅[聊天数据隐私与加密](/security/chat-data-privacy-and-encryption)。

## 选择合适的连接设置 {#choose-the-right-connection-settings}

大多数提供商只需要 URL 和 API 密钥。少数提供商还需通过连接对话框中的一个选项让 Open WebUI 知道对端是哪种服务器。在 **设置 > 连接**（管理员区域）中点击 **+**，Ollama 服务器选 **Ollama**，其余选 **OpenAI 兼容（Chat Completions）**。再根据下表配置提供商所需的选项。菜单顶部的 **搜索提供商**列出已知提供商，并为选中的提供商填入 URL 和 API 类型。该选项在[离线模式](/tutorials/maintenance/offline-mode)下隐藏。

![已填写 URL 和 API 密钥的添加连接对话框](/images/getting-started/quick-start/connection-dialog.png)

| 要连接的服务 | 添加位置 | 要更改的设置 |
|---|---|---|
| **Ollama** | Ollama | 只需填写 URL。Open WebUI 会自行识别 Ollama。参阅 [Ollama 入门](/getting-started/quick-start/connect-a-provider/starting-with-ollama)。 |
| **OpenAI、Anthropic、Gemini、Mistral、Groq、xAI 和其他使用 OpenAI 格式的服务器** | OpenAI 兼容 | URL 和 API 密钥。**提供商**保留为**默认**。 |
| **OpenRouter 和 vLLM** | OpenAI 兼容 | 输入 URL 和 API 密钥，再选择 **高级 > 提供商 > OpenRouter** 或 **vLLM**。这些选项会把已保存的推理内容发回模型。 |
| **DeepSeek（托管 API）** | OpenAI 兼容 | 输入 URL 和 API 密钥，再选 **高级 > 提供商 > llama.cpp**。DeepSeek 思考模式需要在每轮工具调用时传回之前的推理内容，llama.cpp 选项会发送这些内容。 |
| **Azure OpenAI** | OpenAI 兼容 | 选择 **高级 > 提供商 > Azure OpenAI**，填写 **API 版本**，并在 **模型 ID** 中输入部署名称。遇到符合 Azure 格式的 URL 时，Open WebUI 也会自动切换到 Azure 模式。 |
| **llama.cpp 服务器** | OpenAI 兼容 | 选择 **高级 > 提供商 > llama.cpp**，即可通过 Open WebUI 管理模型。参阅 [llama.cpp 入门](/getting-started/quick-start/connect-a-provider/starting-with-llama-cpp)。 |
| **LM Studio** | OpenAI 兼容 | 选择 **高级 > 提供商 > LM Studio**，即可通过 Open WebUI 管理模型。 |
| **LiteLLM 代理** | OpenAI 兼容 | 选择 **高级 > 提供商 > LiteLLM**。 |
| **提供 Responses API 的提供商** | OpenAI 兼容（Responses） | 选择 **API 类型 > Responses**。参阅 [Open Responses](/getting-started/quick-start/connect-a-provider/starting-with-open-responses)。 |

**提供商**设置指定 Open WebUI 发送请求时使用的格式。支持 llama.cpp 格式的服务器都可以使用该选项，包括 DeepSeek 托管 API。**默认**选项发送所有 OpenAI 兼容服务器都能接受的标准 OpenAI 格式。[提供商设置](/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible#the-provider-setting)列出了各选项启用的功能。[推理内容如何发回模型](/features/models/reasoning-models#how-reasoning-is-sent-back)介绍每个提供商使用哪个字段发回推理内容。

要修改此设置，请打开 **设置 > 连接**（管理员区域），点击连接旁的齿轮图标。新建连接时，点击 **+** 再选 **OpenAI 兼容（Chat Completions）**。展开 **高级**，从 **提供商**中选择相应选项。保存对话框，再保存连接列表。该下拉菜单仅在 OpenAI 兼容连接中显示。

![连接的 Advanced 区域，其中 Provider 设为 llama.cpp](/images/getting-started/quick-start/connection-provider-setting.png)

对话框中的其他设置：

| 设置 | 用途 |
|---|---|
| **Connection Type** | 将连接标为 **Local** 或 **External**。模型选择器用此标签进行 Local 和 External 筛选。 |
| **认证** | **Bearer** 会发送 API 密钥。**无**表示不带密钥调用服务器。**会话**、**OAuth** 和 **Entra ID** 会转发已登录用户的凭据或 Azure 身份。**AWS SigV4** 使用服务器的 AWS 凭据为每个发往 Amazon Bedrock 的请求签名。 |
| **API 类型** | 默认为 **Chat Completions**。**Responses** 将连接切换至 Responses API。输入 `api.openai.com` URL 时会自动选择该项。 |
| **Forward cookies** | 将发往 Open WebUI 的请求中的 Cookie 转发给此服务器。 |
| **Headers** | JSON 格式的额外请求头。 |
| **Prefix ID** | 为此连接的每个模型的 ID 和显示名称添加前缀和一个点，例如 `work.gpt-5.6`，从而区分两个连接提供的同一模型。在 **Settings > Models**（管理员区域）中为该模型保存的名称会替换带前缀的名称。 |
| **Model IDs** | 要显示的模型列表。留空时显示服务器上报的所有模型。 |

---

## 云端提供商 {#cloud-providers}

需要账户和 API 密钥的托管 API。无需自备硬件。

| 提供商 | 模型 | 指南 |
|----------|--------|-------|
| **OpenAI** | GPT-5.6 Sol、GPT-5.6 Terra、GPT-5.6 Luna | [从 OpenAI 开始 →](/getting-started/quick-start/connect-a-provider/starting-with-openai) |
| **Anthropic** | Claude Opus 5、Sonnet 5、Haiku 4.5 | [从 Anthropic 开始 →](/getting-started/quick-start/connect-a-provider/starting-with-anthropic) |
| **兼容 OpenAI** | DeepSeek、Mistral、Groq、OpenRouter、Vercel AI Gateway、Amazon Bedrock、Azure 等 | [兼容 OpenAI 的提供商 →](/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible) |

---

## 本地服务器 {#local-servers}

在你自己的硬件上运行已下载的模型。认证方式取决于本地服务器的配置方式。

| 服务器 | 说明 | 指南 |
|--------|-------------|-------|
| **Ollama** | 在本地运行和管理已下载的模型 | [从 Ollama 开始 →](/getting-started/quick-start/connect-a-provider/starting-with-ollama) |
| **llama.cpp** | 通过兼容 OpenAI 的 API 高效进行 GGUF 模型推理 | [从 llama.cpp 开始 →](/getting-started/quick-start/connect-a-provider/starting-with-llama-cpp) |
| **vLLM** | 面向生产负载的高吞吐推理引擎 | [从 vLLM 开始 →](/getting-started/quick-start/connect-a-provider/starting-with-vllm) |

更多本地服务器（LM Studio、LocalAI、Docker Model Runner、Lemonade）可参见[兼容 OpenAI 的提供商](/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible#local-servers)指南。

---

## 其他连接方式 {#other-connection-methods}

| 功能 | 说明 | 指南 |
|---------|-------------|-------|
| **Open Responses** | 通过 Open Responses 规范连接提供商 | [从 Open Responses 开始 →](/getting-started/quick-start/connect-a-provider/starting-with-open-responses) |
| **Functions** | 通过自定义 pipe functions 将任意后端接入 Open WebUI | [从 Functions 开始 →](/getting-started/quick-start/connect-a-provider/starting-with-functions) |

---

## 在找 Agent？ {#looking-for-agents}

如果你想连接的是一个自主 AI Agent（具备终端访问、文件操作、网页搜索等能力），而不是普通的模型提供商，请参阅[**连接 Agent**](/getting-started/quick-start/connect-an-agent)。
