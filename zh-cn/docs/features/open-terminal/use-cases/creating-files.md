---
sidebar_position: 5
title: "创建文档和文件"
---

# 创建文档和文件 {#create-documents-and-files}

读取文件只是其中一项功能。Open Terminal 还可以**写入**文件，例如 Word 文档、PDF、演示文稿、图表或脚本。AI 使用镜像自带的常用 Python 库创建文件，将其保存到工作区，也可直接放进聊天中供你下载。

这项功能使用默认镜像，无需配置，也无需额外服务。

## 它能产出什么 {#what-it-can-produce}

| 类型 | 格式 |
| :--- | :--- |
| **文档** | Word（.docx）、PDF、Markdown、纯文本、HTML |
| **电子表格** | Excel（.xlsx）、CSV |
| **演示文稿** | PowerPoint（.pptx） |
| **图形** | SVG、PNG 图表、缩放与转换后的图片 |
| **代码** | Python、shell 脚本、配置文件，以及其他一切基于文本的内容 |

默认镜像自带 `python-docx`、`python-pptx`、`weasyprint`、`pypdf`、`openpyxl` 和 `matplotlib`，覆盖上述所有用途。缺少的工具可随时安装。

---

## "把这个放进一个 Word 文档" {#put-this-in-a-word-document}

> **你：** 把各站点的读数整理成一页 Word 文档，包含一段摘要和一张各站点合计的表格，然后展示给我看。

AI 读取数据，生成包含标题、摘要段落和原生表格的 `.docx` 文件，并在聊天中显示它。

![AI 生成一份 Word 文档并在聊天窗口中显示](/images/open-terminal-create-docx.png)

---

## "给我做个 PDF" {#make-me-a-pdf}

> **你：** 用同样的读数做一页 PDF，带一个标题和各站点的合计。

![AI 生成 PDF 文件并在聊天中显示](/images/open-terminal-create-pdf.png)

长文档会从你指定的那一页打开。参见[聊天消息中显示的文件](../file-browser.md#files-shown-in-the-chat-message)。

---

## "把它做成幻灯片" {#turn-it-into-a-deck}

> **你：** 做一份三页的幻灯片，涵盖这些读数：标题页、各站点的合计，以及需要关注的站点。

这份幻灯片带着幻灯片导航栏和翻页控件，因此你无需离开对话即可逐页浏览。

![AI 生成 PowerPoint 演示文稿并在聊天中显示](/images/open-terminal-create-pptx.png)

---

## "把它画成 SVG" {#draw-it-as-an-svg}

> **你：** 把各站点的输出画成一个柱状图，存成纯 SVG 文件，不引用任何外部资源。

矢量图以文本形式写入文件，AI 随后可像编辑其他文件一样编辑它。让 AI 换个颜色或添加标签，它会改写相应的图形。

![AI 生成 SVG 图表并在聊天中显示](/images/open-terminal-create-svg.png)

---

## "给我写个脚本" {#write-me-a-script-for-it}

> **你：** 给我写一个脚本，用原始 CSV 重新生成这份调研报告，这样下个季度我还能再跑一次。

代码会保存为工作区中的文件，可立即运行和编辑。

![AI 正在将一个 Python 脚本写入工作区](/images/open-terminal-create-python.png)

---

## "帮我写成 wiki 文档" {#write-it-up-for-the-wiki}

> **你：** 把这次调研的结论写成 markdown，用于 wiki。

Markdown 会在预览中渲染，因此你可以在粘贴到任何地方之前先读一遍成稿。

![AI 将调查结果写成 markdown](/images/open-terminal-create-markdown.png)

---

## 把文件取出来 {#getting-the-file-out}

聊天中显示的每个文件，其卡片右上角都有一个**下载按钮**，紧挨着在文件浏览器中打开它的控件。

![聊天界面中显示的文件上的下载按钮](/images/open-terminal-inline-download-button.png)

该文件同时也放在你的工作区里，因此[文件浏览器](../file-browser.md)中也能看到它，与 AI 生成的其他一切并列。在聊天中索取它，只是省得你去找。

:::tip 直接说明你想要的格式
可以直接说“做成 Word 文档”“做成 PDF”“做成演示文稿”或“输出为 SVG”。如果不指定格式，AI 通常会选择 Markdown，适合阅读，但转发给他人时未必方便。
:::

---

## 相关阅读 {#related}

- [分析文档与数据](./file-analysis.md)
- [文件浏览器](../file-browser.md)
