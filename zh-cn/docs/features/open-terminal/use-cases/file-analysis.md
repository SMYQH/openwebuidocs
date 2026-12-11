---
sidebar_position: 2
title: "分析文档和数据"
description: "使用 Open Terminal 读取文档、分析表格、从文件中提取信息，并把结果返回到 Open WebUI。"
---

# 分析你的文档和数据 {#analyze-your-documents-and-data}

需要分析一批电子表格、PDFs、Word 文档或邮件？将它们拖到文件浏览器，让 AI 替你阅读。Open Terminal 可以打开并理解这些格式，无需特殊配置。

## 支持读取哪些文件类型？ {#what-file-types-can-it-read}

| 类型 | 格式 |
| :--- | :--- |
| **电子表格** | Excel (.xlsx, .xls), OpenDocument (.ods), CSV |
| **文档** | Word (.docx), OpenDocument (.odt), Rich Text (.rtf), PDF |
| **演示文稿** | PowerPoint (.pptx), OpenDocument (.odp) |
| **其他** | 邮件 (.eml), 电子书 (.epub), 纯文本, HTML, Markdown, JSON, XML |

Open Terminal 会在其执行环境中读取和处理文件。返回给 AI 的内容会发送到为该对话配置的模型端点。如果这些内容必须留在你的基础设施内，请使用本地模型和本地处理服务。参见[聊天数据隐私与加密](/security/chat-data-privacy-and-encryption)。

---

## "总结这份报告" {#summarize-this-report}

> **你：** *(将 PDF 拖放入文件浏览器)*<br/>
> 你能阅读这份季度报告并给我关键要点吗？

AI 会通读 PDF，提取营收数据、关键决策和显著变化等要点，整理成简明摘要。

![AI 读取和分析文件内容](/images/open-terminal-ai-csv-analysis.png)

---

## "查看所有这些发票" {#go-through-all-those-invoices}

> **你：** 有大约 30 张发票，放在 /invoices 文件夹里。能否读取全部发票，并整理成包含供应商名称、日期和金额的电子表格？

AI 会打开文件夹中的每个文件，即使其中混有 PDFs 和 Word 文档，也能提取信息并生成可下载的整洁电子表格。

![AI 列出文件并提供结构化分析](/images/open-terminal-ai-file-listing.png)

---

## "这些邮件关于截止日期说了什么？" {#what-do-these-emails-say-about-the-deadline}

> **你：** *(上传几个 .eml 文件)*<br/>
> 阅读这些邮件，找出任何提及截止日期或到期日的内容。

AI 读取邮件文件（包括发件人、日期、主题和正文）并提取相关信息。

![AI 读取文件并提取特定信息](/images/open-terminal-ai-file-listing.png)

---

## "分析这些数据并制作图表" {#analyze-this-data-and-make-a-chart}

> **你：** *(将 sales_data.xlsx 放入文件浏览器)*<br/>
> 按地区细分销售额并制作饼图。

AI 读取电子表格，处理数据，创建图表，并将其保存为可以预览和下载的图片。

![AI 分析销售数据并按产品汇总](/images/open-terminal-ai-csv-analysis.png)

---

## "搜索所有这些文档" {#search-across-all-these-documents}

> **你：** 搜索 /contracts 文件夹中的所有内容，查找任何提及"termination clause"或"cancellation"的地方。

AI 会搜索所有文件，包括 PDFs、Word 文档、电子表格等，并告诉你找到匹配内容的确切位置。

![AI 跨文件搜索特定内容](/images/open-terminal-ai-file-listing.png)

:::tip 无需索引
与传统搜索或 RAG 系统不同，AI 会在每次收到请求时当场读取文件。它读取的是磁盘上的当前版本，无需重新索引，也没有同步延迟或需要管理的数据库。
:::

---

## 处理大文件 {#working-with-large-files}

如果文档很长，AI 会分段读取。也可以要求它只关注特定部分：

> "只阅读这份报告的执行摘要部分"

> "显示这个电子表格的第 500 到 600 行"

## 更多尝试 {#more-things-to-try}

- **[在聊天中运行代码 →](./code-execution.md)**：AI 编写、运行和调试代码
- **[构建和预览网站 →](./web-development.md)**：创建网页并逐步改进
- **[使用文件浏览器 →](../file-browser.md)**：上传、预览、下载和编辑文件
