---
sidebar_position: 8
title: "RAG 调优"
description: "根据模型上下文窗口的大小，为文档检索选择分块大小、Top K 和嵌入模型。"
---

默认检索设置较为保守，适用于各种环境。请在**设置 > 文档**中根据所用模型调整。如果功能出现故障，参见[文档与知识](/troubleshooting/feature-not-working#documents)。

如果模型使用原生函数调用，也请设置 [`ENABLE_KB_EXEC=True`](/reference/env-configuration#enable_kb_exec)。它为模型提供类似文件系统的知识访问界面（`ls`、`tree`、`grep`、`cat` 和逐行读取）。相比单独的搜索工具，有能力的模型可以更可靠地串联使用这些操作。此设置仅适用于原生模式。参见[文件系统式访问](/features/tools/built-in-tools#knowledge)。

## 为小上下文（8K token 或更少）的本地模型调优 {#tune-for-local-models-with-small-context-8k-tokens-or-less}

消费级硬件上的 Ollama 模型通常属于这一类，例如 Qwen 3.5 4B、Gemma 4 12B 和 Muse Glimmer 30B。

| 设置 | 值 | 原因 |
|---------|-------|-----|
| **文本分割器** | `token` | 分块大小与实际 token 数一致 |
| **Markdown 标题文本分割器** | 开启 | 保留文档结构 |
| **分块大小** | `1000` | 每项结果都能轻松放入上下文 |
| **分块重叠量** | `100` | 标准重叠量 |
| **Top K** | `3` 至 `5` | 为较小的上下文留出余量 |
| **始终使用全文** | 关闭 | 上下文容纳不下完整文档 |

计算上下文预算：每块 1000 token，Top K 为 `5` 时，会注入约 5,000 token。开启混合搜索时，改用 **Top K 重排序器**控制发送给模型的分块数量。再算上系统提示词和对话历史，8K 窗口可给对话留下约 2 至 3K token。如果追问被截断，请降低 Top K。

## 为大上下文（32K token 或更多）的托管模型调优 {#tune-for-hosted-models-with-large-context-32k-tokens-or-more}

OpenAI（GPT-5.6）、Anthropic（Claude）、Google（Gemini）、DeepSeek 等提供商的模型通常有 32K 至 1M 以上 token 的窗口。

| 设置 | 值 | 原因 |
|---------|-------|-----|
| **文本分割器** | `token` | 让分块大小一致 |
| **Markdown 标题文本分割器** | 开启 | 保留文档结构 |
| **分块大小** | `2000` | 为每条命中保留更多上下文 |
| **分块重叠量** | `200` | 减少断句 |
| **Top K** | `15` 至 `25` | 上下文预算允许扩大检索范围 |
| **始终使用全文** | 小文档可考虑开启 | 约 20K token 以下时，全文效果可能优于检索 |

**全文阈值**按字符数或 token 数决定哪些文件会全文发送，无需开启**始终使用全文**。如果只有一个中小型文档（不到约 50 页），且模型拥有较大的上下文，全文通常效果更好，因为模型可以看到文档的全部内容。只对某个文件使用全文时，开启该附件的**全文**开关。要对所有文件使用全文，请开启**始终使用全文**。

## 为本地和托管模型混用的场景调优 {#tune-for-a-mix-of-local-and-hosted-models}

按最小的上下文窗口配置，再按模型或聊天覆盖设置。

| 设置 | 值 | 原因 |
|---------|-------|-----|
| **文本分割器** | `token` | 同时适用于两种模型 |
| **Markdown 标题文本分割器** | 开启 | 同时适用于两种模型 |
| **分块大小** | `1500` | 折中值 |
| **分块重叠量** | `200` | 稳妥的默认值 |
| **Top K** | `10` | 折中值 |

## 选择嵌入模型 {#choose-an-embedding-model}

嵌入模型决定检索能找到什么内容。

| 场景 | 模型 | 原因 |
|----------|-------|-----|
| 单用户，刚入门 | `all-MiniLM-L6-v2`（默认） | 在本地运行，无需配置 |
| 多用户，且可用 Ollama | 通过 Ollama 使用 `nomic-embed-text` | 将工作交给 Ollama，释放 Open WebUI 内存 |
| 有 API 预算的生产环境 | 通过 OpenAI 使用 `text-embedding-3-small` | 检索质量性价比最高 |
| 隔离网络或自托管 | 通过 Ollama 使用 `nomic-embed-text` 或 `mxbai-embed-large` | 不会向外部发送请求 |

更换嵌入模型后，在**设置 > 文档**中为所有现有文档重建索引，让新的嵌入生效。
