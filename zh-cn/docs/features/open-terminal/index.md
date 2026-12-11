---
sidebar_position: 3
title: "Open Terminal"
---

import ThemedImage from '@theme/ThemedImage';
import useBaseUrl from '@docusaurus/useBaseUrl';

# Open Terminal {#open-terminal}

<ThemedImage
  alt="终端：一个带有光标的屏幕块"
  sources={{
    light: useBaseUrl('/images/banners/terminal-light.svg'),
    dark: useBaseUrl('/images/banners/terminal-dark.svg'),
  }}
  style={{ width: '100%', margin: '0.25rem 0 1.75rem' }}
/>

**让 Open WebUI 成为一个完整的智能体框架。**

[在 GitHub 上查看 →](https://github.com/open-webui/open-terminal)

智能体框架是围绕模型的那套系统，让模型能够真正完成工作：指令、上下文、工具、状态、权限、反馈回路、可观测性，以及执行环境。Open WebUI 已经提供了这套框架的控制侧：模型、对话、知识库、提示词、工具、MCP 连接、记忆、用户、权限、自动化以及共享的工作流控件。Open Terminal 补上了大多数聊天产品仍然缺失的那部分：真正以计算机为底座的执行环境，行动在其中运行，证据由此返回。

这意味着智能体自己完成工作。它可以规划、创建文件、运行代码、检查输出、安装依赖、启动服务器、渲染预览、从错误中恢复，并持续进行，直到产出一个可用的成果物：脚本、报告、补丁、图表、网站、迁移脚本，或整理好的文件夹。

Open Terminal 是类计算机的工作区，让 Open WebUI 的智能体循环能够作用于文件、代码、软件包、服务器、文档和生成的成果物。你可以把它运行在 Docker 中以获得隔离，也可以在裸机上运行，让智能体直接作用于宿主机。

![在 Open WebUI 中开启一个新的聊天窗口，此时已选中“Open Terminal”，且“文件”选项卡在聊天窗口旁处于打开状态。](/images/open-terminal-file-browser.png)

## 正确的心智模型 {#the-right-mental-model}

现代智能体工作流通过循环保存和更新状态：

1. 理解目标。
2. 检查工作区。
3. 选择一个行动。
4. 执行该行动。
5. 观察结果。
6. 修复、继续或验证。

Open WebUI 负责协调这个循环。Open Terminal 则为循环提供了一个真正发生的场所：可供检查的文件、可供运行的代码、可供验证的输出，以及可以交回的成果物。两者合在一起构成完整的框架：模型、上下文、工具、状态、行动、观察和验证。

---

## 各部分如何组合在一起 {#how-the-harness-fits-together}

| | Open WebUI | Open Terminal |
| :--- | :--- | :--- |
| 承担的角色 | 控制层：提示词、上下文、工具、状态、权限、用户以及工作流界面 | 动作层：模型可以在其中活动的类计算机工作区 |
| 上下文 | 对话、上传的文件、知识库、记忆、笔记、频道 | 文件、文件夹、终端输出、日志、预览、文档以及生成的工件 |
| 动作 | 内置工具、MCP/OpenAPI 工具、自动化、子代理 | 创建文件、运行命令、安装软件包、执行代码、启动服务器、使用 Git、处理文档 |
| 反馈回路 | 工具调用、对话状态、模型路由以及工作流推进 | 观察工作区、修改它、运行它、检查结果、修复、重试、验证 |
| 边界 | Open WebUI 的权限与配置 | Docker 沙箱或直接的主机访问 |

---

## 智能体工作负载 {#agent-workloads}

### 数据分析与报告 {#data-analysis-and-reporting}

上传电子表格、CSV 文件、数据库或导出的日志。智能体可以检查文件、编写分析代码、安装库、生成图表，并交付完整报告。

![AI 分析电子表格数据](/images/open-terminal-ai-csv-analysis.png)

### 文档搜索与提取 {#document-search-and-extraction}

将智能体指向包含 PDFs、Word 文档、电子表格或邮件的文件夹。它可以搜索、提取、转换、总结和交叉比对这些资料，并生成结构化结果。

![AI 阅读一个合同文件文件夹并总结续约情况](/images/open-terminal-document-search.png)

### Web 开发与实时预览 {#web-development-with-live-preview}

描述你想构建的网站或应用。智能体可以创建文件、安装依赖、启动开发服务器，并在 Open WebUI 内显示预览。在聊天中描述想改的地方，即可继续迭代。

![聊天界面旁边是 AI 正在提供服务的活动网站的实时预览](/images/open-terminal-live-site-preview.png)

### 软件开发 {#software-development}

智能体可以克隆仓库、检查架构、运行测试套件、排查失败、重构代码及使用 Git。它会运行并验证自己编写的代码。

### 文件与系统自动化 {#file-and-system-automation}

批量重命名、排序、去重、转换、压缩和组织文件。管理磁盘用量、处理日志、准备导出文件并自动执行重复操作。

![AI 将 43 张照片重命名并在文件名前加上日期](/images/open-terminal-bulk-rename.png)

### 长时间运行的命令 {#long-running-commands}

模型调用返回时，尚未完成的命令会继续运行。命令退出后，结果会显示在聊天中并触发模型下一次回复。因此，模型可以启动构建或服务器，然后继续做其他工作。此功能仅适用于已保存的聊天。输出过长时只显示末尾部分，模型可查看日志获取其余内容。

### 在机器上调用 Open WebUI {#open-webui-from-the-machine}

模型运行的命令以及机器上的编码智能体都能以你的用户身份回调 Open WebUI，使用 `owui` 命令列出和下载文件、搜索知识库、调用工具和连接器、读取技能和更新任务。Open WebUI 主动建立到机器的连接，机器通过这条连接回调 Open WebUI。此功能需要 Open Terminal 0.19.0 或更高版本。管理员可以限制机器可访问的内容。参见[`owui` 可访问的内容](/features/open-terminal/advanced/security#what-owui-can-reach)。

---

## 开始使用 {#get-started}

**[安装 →](/features/open-terminal/setup/installation)** · **[连接到 Open WebUI →](/features/open-terminal/setup/connecting)**

如果想在自己的服务器或笔记本电脑上运行 Open Terminal 且不使用 Docker，请[添加 SSH 机器](/features/open-terminal/setup/ssh-machines)。如果想直接在 Open WebUI 服务器上运行，请[添加本地机器](/features/open-terminal/setup/local-machine)，Open WebUI 在 Docker 中运行时也支持此方式。

:::info 模型要求
Open Terminal 需要具备智能体级工具调用能力的模型。使用计算机环境需要反复执行多个步骤：选择操作，观察文件或输出，判断变化，从错误中恢复，再在后续轮次重复这些步骤。即使能生成有效的工具调用，小模型通常也难以完成整套流程。复杂的软件、数据和自动化工作宜使用能力强的前沿模型。默认使用原生工具调用。如果工具没有触发，请[检查模型的工具调用模式](/features/open-terminal/setup/connecting#8-enable-native-function-calling)。
:::

---

## 使用场景 {#use-cases}

- **[代码执行](/features/open-terminal/use-cases/code-execution)**：编写、运行和调试脚本
- **[软件开发](/features/open-terminal/use-cases/software-development)**：仓库、测试、调试、重构、Git
- **[文档与数据分析](/features/open-terminal/use-cases/file-analysis)**：电子表格、PDFs、Word 文档及邮件
- **[Web 开发](/features/open-terminal/use-cases/web-development)**：构建网站并在浏览器标签页中预览
- **[系统自动化](/features/open-terminal/use-cases/system-automation)**：文件管理、备份、批量操作
- **[高级工作流](/features/open-terminal/use-cases/advanced-workflows)**：数据报告、研究、代码审查等技能
- **[智能体](/features/open-terminal/agents)**：在模型选择器中使用 Claude Code、Codex 或 Goose 等智能体
- **[文件浏览器](/features/open-terminal/file-browser)**：上传、预览、编辑文件，使用 Git

---

## 企业多用户 {#enterprise-multi-user}

需要为团队提供彼此隔离的智能体工作区吗？**[Terminals](/features/open-terminal/terminals/)** 是 Open Terminal 的编排器。它可以为每个用户、聊天或模型启动独立实例，支持自动生命周期管理、资源限制、自定义镜像和持久存储。终端可共享，并各自拥有独立的环境。
