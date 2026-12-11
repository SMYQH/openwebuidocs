---
title: "提示词"
sidebar_position: 1
---

import ThemedImage from '@theme/ThemedImage';
import useBaseUrl from '@docusaurus/useBaseUrl';

# 提示词 {#prompts}

<ThemedImage
  alt="工作空间提示词：一个模板块，下方排列着多个相同的副本"
  sources={{
    light: useBaseUrl('/images/banners/workspace-prompts-light.svg'),
    dark: useBaseUrl('/images/banners/workspace-prompts-dark.svg'),
  }}
  style={{ width: '100%', margin: '0.25rem 0 1.75rem' }}
/>

提示词是可以用斜杠命令发送的预存文本。在任意聊天中输入 `/summarize` 即可插入完整的提示词。添加输入变量后，用户可在发送提示词前填写一份简短表单，其中可包含下拉菜单、日期选择器和文本字段。在**工作空间 > 提示词**中创建和管理提示词。缺陷报告模板、会议纪要、代码审查以及其他需要输入超过两次的文本都适合作为提示词。

![工作空间中已保存的提示词](/images/workspace/prompts-list.png)

## 创建提示词 {#create-a-prompt}

进入**工作空间 > 提示词**，点击搜索栏右侧的 **+** 按钮（**创建**）。

| 字段 | 描述 |
| :--- | :--- |
| **名称** | 用于标识的描述性标题 |
| **标签** | 用于过滤的分类 |
| **访问权限** | 控制谁可以查看和使用该提示词。需要 [**共享提示词**](/features/authentication-access/rbac/permissions#2-sharing-permissions) 权限 |
| **命令** | 斜杠命令触发器（例如 `/summarize`） |
| **提示词内容** | 发送给模型的实际文本，包含变量 |
| **提交信息** | 可选的版本跟踪变更描述 |

点击提示词内容上方的 **对比修订**，可在当前内容旁打开空白的 **建议修订** 窗格。将修改版本粘贴到该窗格，例如模型撰写的版本。点击 **对比** 标出更改，再使用箭头逐项查看。点击 **应用到草稿** 将右侧窗格的内容填入编辑器，随后保存提示词。

请使用 `{{your_name}}` 之类清晰的变量名，添加明确的 `placeholder` 文本，按需提供 `default` 值，只将必要字段标为 `:required`。可用启用或停用开关暂时停用不常用的提示词。

## 共享提示词 {#share-a-prompt}

提示词默认为私有，可共享给指定用户或群组，也可设为公开。公开提示词会出现在所有人的 `/` 建议中。拥有**共享提示词**权限时，点击编辑器中的**访问权限**，或在 **⋯** 菜单（位于**工作空间 > 提示词**列表）中选择该项，即可打开[共享设置](/features/authentication-access/rbac/groups#resource-access-rbac)。更改会立即保存。


## 变量 {#variables}

### 系统变量 {#system-variables}

在运行时自动替换为对应的值：

| 变量 | 说明 |
| :--- | :--- |
| `{{CLIPBOARD}}` | 剪贴板中的内容。读取剪贴板需要 HTTPS 或 `localhost`。浏览器阻止读取时（例如在局域网的 `http://` 地址上），Open WebUI 会提示 `Failed to read clipboard contents`，并把 `{{CLIPBOARD}}` 原样留在提示词中 |
| `{{CURRENT_DATE}}` | 当前日期 |
| `{{CURRENT_DATETIME}}` | 当前日期和时间 |
| `{{CURRENT_TIME}}` | 当前时间 |
| `{{CURRENT_TIMEZONE}}` | 当前时区 |
| `{{CURRENT_WEEKDAY}}` | 当前星期几 |
| `{{USER_NAME}}` | 你的显示名称 |
| `{{USER_EMAIL}}` | 你的邮箱地址 |
| `{{USER_ROLE}}` | 你的角色，例如 `admin` 或 `user` |
| `{{USER_BIO}}` | 来自“设置 > 个人资料”的个人简介，未设置时保留原样 |
| `{{USER_GENDER}}` | 来自“设置 > 个人资料”的性别，未设置时保留原样 |
| `{{USER_BIRTH_DATE}}` | 来自“设置 > 个人资料”的出生日期，未设置时保留原样 |
| `{{USER_AGE}}` | 根据出生日期计算的年龄（未设置则不替换） |
| `{{USER_LANGUAGE}}` | 你选择的语言 |
| `{{USER_LOCATION}}` | 你的位置。需要 HTTPS 或 `localhost`。无可用位置时，Open WebUI 显示 `Location access not allowed` 并插入 `LOCATION_UNKNOWN`。**允许获取用户位置**开关位于**设置 > 偏好设置**，只控制随聊天请求发送的位置信息 |
| `{{USER_GROUPS}}` | 用户所属群组的逗号分隔列表，包括经由父群组继承的群组。没有群组时为空。只在模型系统提示词和任务模板中填充。使用 `/` 插入提示词时保留原样。 |

### 自定义输入变量 {#custom-input-variables}

在提示词内容中添加变量，用户使用斜杠命令时会看到弹出表单。

:::info 此语法仅适用于提示词内容

本页的语法适用于保存的提示词内容。在模型的系统提示词中，`{{name | text:required}}` 会原样传给模型。

系统提示词应改用[聊天变量](/features/models/system-prompts-and-parameters#chat-variables)，它们是相同的字段类型，只是带有 `chat.variables.` 前缀，因此上面的示例会变成 `{{chat.variables.name | text:required}}`。

:::

**简单输入**创建单行文本字段：
```
{{variable_name}}
```

**类型化输入**创建具有配置属性的特定字段类型：
```
{{variable_name | type:property="value"}}
```

所有自定义变量**默认为可选**。添加 `:required` 使字段为必填：
```
{{title | text:required}}
{{notes | textarea:placeholder="Additional context (optional)"}}
```

### 可用输入类型 {#available-input-types}

| 类型 | 说明 | 示例 |
| :--- | :--- | :--- |
| **text** | 单行文本（默认） | `{{name \| text:placeholder="Enter name":required}}` |
| **textarea** | 多行文本 | `{{description \| textarea:required}}` |
| **select** | 下拉菜单 | `{{priority \| select:options=["High","Medium","Low"]:required}}` |
| **number** | 数字输入 | `{{count \| number:min=1:max=100:default=5}}` |
| **checkbox** | 布尔开关 | `{{include_details \| checkbox:label="Include analysis"}}` |
| **date** | 日期选择器 | `{{start_date \| date:required}}` |
| **datetime-local** | 日期和时间选择器 | `{{appointment \| datetime-local}}` |
| **color** | 颜色选择器 | `{{brand_color \| color:default="#FFFFFF"}}` |
| **email** | 带验证的邮箱字段 | `{{email \| email:required}}` |
| **range** | 滑块 | `{{rating \| range:min=1:max=10}}` |
| **tel** | 电话号码 | `{{phone \| tel}}` |
| **time** | 时间选择器 | `{{meeting_time \| time}}` |
| **url** | 带验证的 URL | `{{website \| url:required}}` |
| **month** | 月份和年份（仅 Chrome/Edge，Firefox/Safari 降级为文本） | `{{billing_month \| month}}` |
| **map** | 用于坐标的交互式地图（实验性） | `{{location \| map}}` |

## 回退到较早版本 {#version-history}

每次保存提示词内容的改动时都会创建新版本，记录修改者和**提交信息**。重命名、更改标签或命令不会创建新版本。取消勾选**设为生产版本**（位于**保存**旁）即可保存版本而不启用它。编辑提示词时，内容上方的历史菜单默认显示**当前生效**，也就是现用的生产版本。打开菜单后，可按从新到旧查看版本及其提交信息和作者，悬停可查看日期。点击**加载更多**可查看较早版本。

- 点击任一版本即可 **预览**，内容以只读方式打开。
- **与当前版本比较**会显示所选版本与生效版本之间的差异。先并排显示名称和标签，再显示提示词内容的差异。可在布局菜单中切换**分栏**和**统一**视图，浏览器会记住选择。如果只有换行符不同，系统会提示**Only line endings changed**。任一版本的内容超过 5000 行时无法比较（`Diff is limited to 5000 lines per version`）。
- **编辑为新版本** 可让预览中的内容变为可编辑，保存后会基于它创建新版本。此处 **保存** 旁边的 **设为生产版本** 复选框默认未勾选，因此 当前生效的提示词会保持不变，直到你勾选它。
- **设为生产版本** 可将该版本恢复为当前生效的版本。
- 在版本菜单中选择**删除**（位于 **⋯** 内），然后在**删除版本**对话框中确认。当前生效的版本无法删除。

![在提示词编辑器中进行对比，采用“分栏”布局，左侧显示旧版本，右侧显示生产版本](/images/workspace/prompt-version-compare.webp)

如果有未保存的改动，切换版本或离开编辑器时会先询问是否丢弃改动。任何能查看提示词的人都可打开并比较其版本。编辑、启用版本和删除需要写入权限。

## 导入和导出提示词 {#import-and-export}

**导出 JSON**位于 **+** 按钮旁的菜单中。可从**工作空间 > 提示词**将所有你有权读取的提示词保存到一个 JSON 文件。点击**导出**（位于单条提示词的 **⋯** 菜单中）只保存该条提示词。两种方式都需要[**导出提示词**](/features/authentication-access/rbac/permissions#1-workspace-permissions)权限。**导入 JSON**需要**导入提示词**权限。管理员始终能看到这三项操作。

导出文件包含每条提示词的命令、名称、内容、标签、其他设置和访问授权。

**导入 JSON**只读取文件中每条提示词的 `command`、`name`、`content` 和 `tags`，忽略其他字段。导入的提示词会启用，默认仅自己可见。导入后请重新配置共享。如果文件不是有效的 JSON，界面会显示 **Invalid JSON file**，且不会导入任何内容。

若某个提示词的命令在实例上已存在（无论属于哪个用户），它会被跳过并提示 `Uh-oh! This command is already registered. Please choose another command string.`，文件中的其余内容仍会导入。

## 示例 {#examples}

### 缺陷报告生成器（`/bug_report`） {#bug-report-generator-bug\_report}

带有必填摘要、优先级下拉菜单和重现步骤的结构化表单，以及可选上下文字段：

```txt
Generate a bug report with the following details:

**Summary:** {{summary | text:placeholder="A brief summary of the issue":required}}
**Priority:** {{priority | select:options=["Critical","High","Medium","Low"]:default="Medium":required}}
**Steps to Reproduce:**
{{steps | textarea:placeholder="1. Go to...\n2. Click on...\n3. See error...":required}}

**Additional Context:** {{additional_context | textarea:placeholder="Browser version, OS, screenshots, etc."}}
**Workaround:** {{workaround | textarea:placeholder="Any temporary solutions found"}}

Please format this into a clear and complete bug report document.
```

### 会议纪要（`/meeting_minutes`） {#meeting-minutes-meeting\_minutes}

日期和时间选择器、必填参与者和议程、可选决定和行动项：

```txt
# Meeting Minutes

**Date:** {{meeting_date | date:required}}
**Time:** {{meeting_time | time:required}}
**Title:** {{title | text:placeholder="e.g., Weekly Team Sync":required}}
**Attendees:** {{attendees | text:placeholder="Comma-separated list of names":required}}

## Agenda / Key Discussion Points
{{agenda_items | textarea:placeholder="Paste the agenda or list the key topics discussed.":required}}

## Decisions Made
{{decisions | textarea:placeholder="Key decisions and outcomes"}}

## Action Items
{{action_items | textarea:placeholder="Action item, assignee, and deadline for each."}}

## Next Meeting
**Date:** {{next_meeting | date}}
**Topics:** {{next_topics | text:placeholder="Items to discuss next time"}}

Please format this into a clean and professional meeting summary.
```

## 为什么提示词没有显示或运行？ {#slash-command-namespace}

过多的公开提示词会让菜单变得杂乱。通过启用或停用开关，可将不常用的提示词从建议中隐藏。

[内置斜杠命令](/features/chat/)的名称实际上是保留名称。同名的提示词仍会在菜单中显示，且从菜单中选中时仍可使用。但直接输入名称并发送会运行内置命令。请另选一个命令名。
