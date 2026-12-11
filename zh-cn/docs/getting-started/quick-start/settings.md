---
sidebar_position: 100
title: "理解设置"
---

# 理解设置 {#understanding-settings}

**Open WebUI 有两个设置区域。**

Open WebUI 从一开始就支持多人使用。即使现在只有你一个人在用，其架构也允许多个用户共用同一个实例。因此，平台有两层配置：管理员控制整个实例，用户控制各自的使用体验。

---

## 两个设置区域 {#the-two-settings-areas}

### 管理员设置（全局） {#admin-settings-global}

| | |
| :--- | :--- |
| **位置** | 个人资料头像 > **Settings**，然后进入 **Admin** 区域 |
| **访问权限** | 仅管理员 |
| **作用范围** | 整个实例和所有用户 |

管理员区域控制整个 Open WebUI 实例，包括 API 连接、功能开关、安全策略和默认行为。它像是**整栋楼的控制面板**，决定为所有人安装和提供哪些功能。

**典型示例：**

- 与 Ollama、OpenAI 及其他提供商的连接
- 启用或禁用网页搜索、图片生成与代码执行
- [已选择和置顶的模型](/features/models/model-settings#set-a-default-model-for-everyone)与参数预设
- RBAC 策略、SSO 配置和注册限制

---

### 用户设置（个人） {#user-settings-personal}

| | |
| :--- | :--- |
| **位置** | 头像菜单 > **Settings** |
| **访问权限** | 所有用户（包括管理员） |
| **作用范围** | 仅当前用户本人 |

用户设置控制的是个人偏好：你的默认模型、界面主题、语言、通知偏好，以及管理员已开启功能上的个人开关。你可以把它理解为**自己房间里的恒温器**——你可以调整属于自己的体验，但前提仍由整栋楼的基础设施决定。

**典型示例：**

- 系统提示词，以及在模型选择器中用**设为默认**保存的默认模型
- 界面主题与语言
- 自动补全、富文本输入等功能的个人开关

**设置 > 偏好设置**中的 **主题**和 **语言**仅保存在当前浏览器中。首次打开 Open WebUI 时，浏览器使用 **系统**主题，并使用 [`DEFAULT_LOCALE`](/reference/env-configuration#default_locale) 指定的语言。管理员未设置时，使用浏览器语言。

对于从右向左书写的语言，可以用 **布局方向**跟随语言，也可以选择 **从右到左**或 **从左到右**。此选项保存在浏览器中。

**主题**下方的 **颜色**可为当前模式设置**背景**和**文本**颜色，Open WebUI 根据这两种颜色调配其余界面颜色。浅色和深色模式各自保存一对颜色。点击 **重置**，可恢复当前模式的标准配色。这些颜色也保存在浏览器中。

---

## 它们如何协同工作 {#how-they-work-together}

很多功能都遵循一种**双层模式**：

1. 管理员决定某项功能是否**可用**（管理员区域）
2. 每位用户决定自己是否**要使用**（用户设置）

**示例：自动补全（AI 驱动的输入建议）**

| 层级 | 设置位置 | 效果 |
|-------|-----------------|--------|
| 管理员启用 | 设置 > 系统模型（管理员区域） | 让自动补全功能在实例中**可用** |
| 用户启用 | 设置 > 偏好设置 | **只为你自己开启**自动补全 |

:::important 关键规则
如果管理员在全局范围**关闭**某个功能，用户**无法**自行启用它。管理员设置永远是上限。
:::

这一模式适用于网页搜索、图像生成、代码解释器等功能。管理员决定**可以使用哪些功能**，用户决定**要使用哪些功能**。

---

## 实例级起始值 {#instance-wide-starting-values}

功能开关决定用户能用哪些功能。有一项管理员设置的作用不同。**默认界面设置**决定所有用户的 **设置 > 偏好设置**初始值，用户仍可自行修改任何选项。用户从未更改过的选项会继续跟随管理员默认值，因此管理员后来修改默认值也会对这些用户生效。

在 **设置 > 界面**（管理员区域）的 **自定义 > 默认界面设置**中配置，或使用 `DEFAULT_INTERFACE_SETTINGS` 环境变量。

[**了解默认界面设置 →**](/features/administration/interface-defaults)

---

## 快速对照 {#quick-reference}

| | 管理员区域 | 用户设置 |
|---|---|---|
| **作用范围** | 整个实例（所有用户） | 单个用户 |
| **访问权限** | 仅管理员 | 所有人 |
| **控制内容** | API 连接、功能开关、安全、默认值 | 主题、默认模型、个人偏好 |
| **覆盖行为** | 用户无法覆盖 | 可在管理员允许范围内自定义 |

特意设置的例外是[默认界面设置](/features/administration/interface-defaults)。管理员设置起始值，用户仍可自行修改任意选项。

---

## 常见场景 {#common-scenarios}

**“我在自己的设置里打开了某个功能，但它不生效。”**
请先确认管理员是否已在全局范围内启用该功能。只有当管理员先让实例层面可用时，你的个人开关才会生效。

**“我是管理员。OpenAI 或 Ollama 的连接要在哪里配置？”**
前往 设置 > 连接（管理员区域）。这些连接是实例级的，会被所有用户共享。

**“我想用自己的 API 密钥，但不想和服务器共享。”**
在 Tether 应用中添加的连接会将密钥保存在你的电脑上，参见[自带模型与工具](/ecosystem/tether#bring-your-own-models-and-tools)。管理员可在 **Settings > Connections**（管理员区域）中添加共享连接。

**“我设置了系统提示词，但管理员的模型设置覆盖了它。”**
Open WebUI 按顺序组合工作区模型的系统提示词、文件夹提示词（如有），以及当前对话的提示词或账户提示词。当前对话没有自己的提示词时，会使用账户提示词。参阅[系统提示词与参数](/features/models/system-prompts-and-parameters#how-system-prompts-combine)。

**“设置 > 偏好设置里的开关旁显示‘默认’。这是什么意思？”**
这表示你从未修改该选项，因此它会跟随管理员配置的实例级[默认界面设置](/features/administration/interface-defaults)。修改后，系统会采用你的个人设置。设回当前默认值后，该选项会恢复跟随管理员默认值。

**“界面太小，看起来不太舒服。”**
在 **设置 > 偏好设置**的 **显示**区域顶部，调高 **界面缩放**。它会放大整个应用界面，并随账户保存。

点击 **界面缩放**旁的 **默认**显示滑块，范围为 `1x` 到 `1.5x`。旁边的减号和加号每次调整 `0.1`，屏幕阅读器会分别读作 **减小界面缩放**和 **增大界面缩放**。点击数值即可恢复默认设置。

**“我能改字体吗？”**
**字体系列**位于 **设置 > 偏好设置**中界面缩放的正下方。点击 **默认**显示文本框，输入字体名称，例如 `Aptos`。

该字体必须已经安装在你当前使用的电脑上。系统不会下载字体，因此输入一个未安装的名称只会保留标准字体且不会报错。清空输入框即可恢复。预格式化代码块无论如何都会保持标准字体。

**“Floating Quick Actions 和 Image Compression 旁边的 Manage 按钮是做什么的？”**
每个按钮只在对应的开关打开时才会出现。屏幕阅读器会朗读为 **Open Modal To Manage Floating Quick Actions** 和 **Open Modal To Manage Image Compression**。

- **浮动快捷操作**位于 **聊天**区域，控制选中已完成回复中的文本时出现的工具栏。点击 **管理**打开 **快捷操作**对话框，查看工具栏按钮。点击 **默认**切换到 **自定义**，初始包含内置的 **提问**和 **解释**按钮。使用加号添加按钮，为每个按钮填写 **按钮标签**、**按钮 ID** 和 **按钮提示词**，然后点击 **保存**。再次点击 **自定义**即可切回内置按钮，列表为空时也使用内置按钮。点击按钮会将提示词填入聊天输入框，系统不会立即发送。提示词中的 `{{CONTENT}}` 会替换为选中的文本，`{{SELECTED_CONTENT}}` 会替换为用 `>` 引用的选中文本，`{{INPUT_CONTENT}}` 则会先打开 **提问**框，再插入你输入的内容。请为每个按钮分配独立的 **按钮 ID**。如果两个按钮共用一个 ID，两者都会使用第一个按钮的提示词。
- **Image Compression** 位于 **File** 区域，在图片发送或存储之前缩小它们。它的 **Manage** 对话框以像素为单位设置 **Image Max Compression Size** 的 **Width** 和 **Height**。图片会保持宽高比，已经同时满足两个限制的图片保持原样。它适用于聊天和笔记中附加的图片，以及开启 **Compress Images in Channels** 时频道中的图片。

**“在设置 > 个人资料中输入新密码并点击保存后，为何旧密码仍能使用？”**
**设置 > 个人资料**底部的 **保存**仅保存个人资料、用户变量和高级设置。要更改密码，请在 **密码**区域点击 **显示**，展开 **更改密码**，填写 **当前密码**、**新密码**和 **确认密码**，再点击下方的 **更新密码**。

成功后你会看到 `Password updated. Please sign in again.`，Open WebUI 会把你登出。任何设备上登录你账户的其他会话会同时失效，因此请在使用 Open WebUI 的每个地方用新密码重新登录。API 密钥仍然有效。

| 消息 | 原因 |
| :--- | :--- |
| `The passwords you entered don't quite match. Please double-check and try again.` | **New Password** 与 **Confirm Password** 不一致。没有发送任何内容。 |
| `The password provided is incorrect. Please check for typos and try again.` | **Current Password** 与你账户存储的密码不匹配。 |
| `The password does not meet the required validation criteria.`，或管理员自己的提示 | 新密码未通过 [`ENABLE_PASSWORD_VALIDATION`](/reference/env-configuration#enable_password_validation) 的规则集。 |
| `The requested action has been restricted as a security measure.` | 该实例使用受信任标头登录（[`WEBUI_AUTH_TRUSTED_EMAIL_HEADER`](/reference/env-configuration#webui_auth_trusted_email_header)），因此密码由 Open WebUI 前面的代理管理。 |

通过 OAuth 或 LDAP 首次登录时，Open WebUI 会为自动创建的账户分配一个任何人都看不到的随机密码。因此，**当前密码**始终无法匹配，并会提示密码错误。管理员可在 **设置 > 用户**中的 **编辑用户**对话框内，通过 **新密码**为该账户设置密码。之后可在此处将该密码用作 **当前密码**。当管理员关闭 [`ENABLE_LOGIN_FORM`](/reference/env-configuration#enable_login_form) 或 [`ENABLE_PASSWORD_CHANGE_FORM`](/reference/env-configuration#enable_password_change_form) 时，整个 **密码**区域会隐藏。

**“我是管理员。能让所有人使用相同的界面选项开始吗？”**
可以，通过[默认界面设置](/features/administration/interface-defaults)指定所有用户的初始设置。用户之后仍可自行修改。

:::tip 第一次当管理员？
先在 **设置 > 连接**（管理员区域）中连接模型提供商（Ollama、OpenAI 等），再到 **设置 > 功能**（管理员区域）中为用户启用或禁用功能。
:::
