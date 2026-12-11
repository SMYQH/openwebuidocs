---
sidebar_position: 4
title: "自动化任务"
---

# 自动化任务 {#automate-tasks}

Open Terminal 用途远不止编写代码。AI 可以管理文件、整理文件夹、批量处理数据、执行备份和自动完成重复任务，所有操作都可在对话中发起。

---

## "重命名并整理这些文件" {#rename-and-organize-these-files}

> **你：** 有 200 张照片放在 /photos 文件夹里，文件名类似 IMG_4521.jpg。请把日期加到文件名中，并按月份分到不同的文件夹。

AI 读取文件日期，重命名所有文件，并创建按月份分类的文件夹：

![AI 创建和重命名带有日期前缀的文件](/images/open-terminal-ai-file-rename.png)

---

## "查找并删除重复文件" {#find-and-remove-duplicates}

> **你：** 我的文档文件夹中有重复文件吗？

AI 检查文件大小和内容以找到完全相同的重复文件，然后询问你要如何处理：

![AI 分析文件及磁盘使用详情](/images/open-terminal-ai-disk-usage.png)

---

## "备份这个文件夹" {#back-up-this-folder}

> **你：** 创建 /projects 文件夹的 zip 备份，文件名中包含今天的日期。

![AI 执行系统自动化命令](/images/open-terminal-ai-file-rename.png)

---

## "转换这些文件" {#convert-these-files}

> **你：** 将这个文件夹中的所有 .png 截图转换为 .jpg，并将尺寸缩小一半。

AI 使用图像工具（Docker 中已预装）进行批量转换和调整大小：

![AI 将产品照片排成缩略图网格，并在消息内显示](/images/open-terminal-ai-batch-convert.png)

---

## "检查系统状态" {#check-on-the-system}

> **你：** 还剩多少磁盘空间？有没有我应该清理的大文件？

![AI 检查磁盘使用情况并分析存储](/images/open-terminal-ai-disk-usage.png)

---

## "对文件夹中的每个文件执行此操作" {#do-this-to-every-file-in-the-folder}

> **你：** 对于 /data 中的每个 CSV 文件，添加一个包含"Name, Date, Amount"的标题行并保存。

AI 编写脚本，处理每个文件，并返回结果：

![AI 读取和分析 CSV 数据](/images/open-terminal-ai-csv-analysis.png)

---

## 预装工具 {#pre-installed-tools}

Docker 镜像预装了常用的工具：

| 你想做什么 | 可用工具 |
| :--- | :--- |
| 从互联网下载文件 | curl, wget |
| 处理 JSON 数据 | jq |
| 压缩/解压文件 | zip, tar, gzip, 7z |
| 处理图像 | ffmpeg、ImageMagick |
| 操作数据库 | sqlite3 |
| 在服务器间传输文件 | rsync, scp |

如果某个工具未安装，AI 可以即时安装（`sudo apt install ...`）。

## 更多尝试 {#more-things-to-try}

- **[在聊天中运行代码 →](./code-execution.md)**：AI 编写、运行和调试代码
- **[分析文档与数据 →](./file-analysis.md)**：电子表格、PDFs、Word 文档及邮件
- **[构建和预览网站 →](./web-development.md)**：创建网页并逐步改进
