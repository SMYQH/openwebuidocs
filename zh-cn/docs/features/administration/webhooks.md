---
sidebar_position: 17
title: "Webhook 集成"
---

## 概述 {#overview}

Open WebUI 提供三种不同的 Webhook 集成，帮助您随时了解实例内发生的事件，并支持外部服务集成。这些 Webhook 允许您在 Discord、Slack 或任何支持传入 Webhook 的应用程序等外部服务中接收自动通知，也可以让外部服务向 Open WebUI 频道发送消息。

共有三种类型的 Webhook：

1.  **事件 Webhook：** 由管理员配置，用于接收事件目录中的事件，包括注册、用户变更、聊天、频道、文件、模型、配置、日历、自动化、提示词、启动和关闭。每个 Webhook 均有名称、URL、事件筛选条件和受众。
2.  **用户 Webhook：** 当对话响应就绪时通知单个用户的个人 Webhook，对于长时间运行的任务特别有用。
3.  **频道 Webhooks：** 允许外部服务向特定频道发送消息的传入 Webhook。

## 1. 管理员 Webhook：新用户通知 {#1-admin-webhook-new-user-notifications}

此 Webhook 专为管理员设计，用于监控 Open WebUI 实例上的新用户注册情况。

### 使用场景 {#use-case}

- **用户注册跟踪：** 每当有新用户创建账户时，在专用的 Slack 或 Discord 频道中接收实时通知。这有助于您跟踪用户群并欢迎新成员。

### 配置 {#configuration}

您可以通过两种方式配置管理员 Webhook：

#### 方案 1：通过设置 {#option-1-through-settings}

1.  以管理员身份登录。
2.  导航到 **设置 > 通用**（管理员区域）。
3.  滚动到**事件** > **Webhook**，点击 **+**。填写 Webhook 的名称和 URL，选择**发送事件的对象**和**事件**，然后保存。对已有条目可执行**配置**和**删除**操作。
4.  点击**保存**。

保存时，Open WebUI 会检查 URL。地址必须使用 `http` 或 `https`。凡是解析到私有地址、环回地址或容器地址的 URL 均会被拒绝，除非启用了 [`ENABLE_LOCAL_WEB_FETCH`](/reference/env-configuration#enable_local_web_fetch)。被拒绝的 URL 不会保存，并会显示 **The URL you provided is invalid. Please double-check and try again.**

**发送事件的对象**决定事件覆盖范围。**所有用户和系统事件**会发送所有符合事件筛选条件的事件。**仅系统事件**只发送与用户无关的事件，例如启动和关闭。**指定用户或群组**只发送所选用户或群组成员参与的事件，例如他们拥有的自动化运行失败。

#### 方式 2：通过环境变量 {#option-2-through-environment-variables}

启动时会将 `WEBHOOK_URL` 环境变量一次性迁移为订阅所有事件的**默认 Webhook**。如果仅需注册事件，请将其限制为 `auth.signed_up` 或 `user.created`。有关详情，请参阅[环境变量配置](https://docs.openwebui.com/reference/env-configuration/#webhook_url)文档。

### 负载格式 {#payload-format}

匹配事件触发后，Open WebUI 会发送 `POST` 请求至配置的 URL。通过表单注册会依次触发 `user.created` 和 `auth.signed_up`，因此订阅所有事件的 Webhook 会发送两次。通过 OAuth、LDAP、SCIM 或由管理员创建的用户仅触发 `user.created`，并相应设置 `source`。通用 URLs 接收事件封装。Slack 和 Google Chat 接收 `{"text": ...}`，Discord 接收 `{"content": ...}`，Teams 接收 MessageCard。

**负载示例：**

```json
{
  "schema": "0.13.5",
  "id": "8b1f...",
  "event": "auth.signed_up",
  "resource": "auth",
  "operation": "signed_up",
  "created_at": 1758150000,
  "source": "api",
  "actor": {"type": "user", "id": "...", "name": "Tim", "email": "tim@example.com", "role": "pending"},
  "subject": {"type": "user", "id": "..."},
  "data": {"email": "tim@example.com"}
}
```

## 2. 用户 Webhook：通知目标 {#2-user-webhook-notification-targets}

此 Webhook 允许单个用户在关心的事情发生时收到通知，例如模型完成一次长时间响应、收到频道消息，或日历提醒触发。当你已离开 Open WebUI 标签页时，它尤其有用。

每位用户在 **设置 > 通知** 中配置一个或多个**通知目标**，并为每个目标选择它接收哪些事件，以及只在离开时触发还是始终触发。模型也可以通过 `notify` 工具自行发送通知。

请参阅 **[通知](/features/chat/#notifications)**，了解通知目标、可订阅事件、送达模式、URL 掩码和 `notify` 工具。

### 使用场景 {#use-case-1}

- **长时间任务提醒：** 如果您提交了需要数分钟处理的复杂提示词，可以关闭浏览器标签页，仍会在响应就绪时立即收到通知。这让您可以处理其他任务，无需不断查看 Open WebUI 界面。

### 工作原理 {#how-it-works}

默认使用 **离开时**模式。仅在**未主动使用 WebUI**时发送通知，以免提醒你正在查看的内容。将目标设为**始终**可随时发送。频道消息忽略送达模式，包括群组频道和私信。这些通知仅在没有打开任何 Open WebUI 标签页时发送，且仅针对用户发布的消息。对于标准频道，你打开过该频道或在其中发过消息后才会收到通知。设为 [**仅提及**](/features/channels#muting-a-channel)的频道只发送 @提及你的消息。

### 启用/禁用用户 Webhook {#enablingdisabling-user-webhooks}

用户 Webhook 默认禁用。管理员可以在需要时为所有用户启用此功能，也可以保持禁用以防止外部请求。

可通过两种方式操作：

1.  **直接在设置中操作：**
    - 打开管理区的**设置 > 功能 > 通知**。
    - 切换 **"用户 Webhook"** 开关。

2.  **使用环境变量：**
    - `ENABLE_USER_WEBHOOKS` 默认为 `False`，**用户 Webhook**权限默认也关闭。要开放此功能，请设置 `ENABLE_USER_WEBHOOKS=True` 或启用开关，然后授予权限。将其设为 `False` 会关闭功能，并隐藏**设置 > 通知**中的通知目标。

用户还需要 `features.webhooks` 权限（[`USER_PERMISSIONS_FEATURES_USER_WEBHOOKS`](/reference/env-configuration#user_permissions_features_user_webhooks)）。管理员始终拥有此权限。

### 配置 {#configuration-1}

1.  点击左下角的头像打开设置菜单。
2.  导航到 **设置 > 通知**。
3.  添加一个目标并填入您的 webhook URL，然后选择它应接收哪些事件。
4.  点击**发送测试通知**，确认配置有效。

## 3. 频道 Webhooks：外部消息集成 {#3-channel-webhooks-external-message-integration}

频道 Webhooks 让外部服务、自动化工具或脚本直接向 Open WebUI 频道发布消息，例如来自监控系统、CI/CD 流水线、通知服务或任何自定义自动化工具。一个 webhook 会把消息发布到某一个频道。如果某个服务还需要响应 `@mentions` 或发布带按钮的消息，请把它构建为 [App](/features/channels/apps)。

### 使用场景 {#use-cases}

- **系统监控：** 将监控工具（Prometheus、Grafana、Nagios）的告警直接发送到团队频道。
- **CI/CD 集成：** 将来自 GitHub Actions、GitLab CI 或 Jenkins 的构建状态通知发送到开发频道。
- **自定义自动化：** 与 n8n、Zapier 或自定义脚本集成，自动化消息发送。
- **外部通知：** 将外部服务的通知转发到您的 Open WebUI 工作空间。

### 工作原理 {#how-it-works-1}

每个频道可以有多个 Webhook。每个 Webhook 具有：
- 供外部服务通过 POST 请求调用的唯一 **Webhook URL**
- 显示为消息作者的**显示名称**
- 可选的**头像图片**，用于直观识别 Webhook 来源
- **最后使用时间戳**，用于跟踪 Webhook 活动

通过 Webhook 发布的消息使用该 Webhook 的名称和头像显示在频道中，表明消息来自外部服务。

### 管理频道 Webhooks {#managing-channel-webhooks}

频道创建者、频道管理员和**管理员**可以为频道创建和管理 Webhook。

#### 创建 Webhook {#creating-a-webhook}

1.  导航到要添加 Webhook 的频道。
2.  在侧栏中打开频道的 **...** 菜单，选择**编辑频道**。
3.  在频道设置模态框中，找到 **Webhooks** 部分。
4.  点击 **管理** 打开 Webhooks 模态框。
5.  点击**新建 Webhook**，会立即创建一个名为「New Webhook」的可用 Webhook。**保存**仅应用后续对名称和图片的修改。
6.  配置 Webhook：
    - **名称：** 将显示为消息作者的显示名称
    - **头像图片：** （可选）上传图片以代表此 Webhook
7.  点击**保存**以应用名称和图片。
8.  复制生成的 Webhook URL。点击**复制 URL**按钮即可。

#### Webhook URL 格式 {#webhook-url-format}

```
{WEBUI_API_BASE_URL}/channels/webhooks/{webhook_id}/{token}
```

此 URL 是唯一的，包含身份验证令牌。任何拥有此 URL 的人都可以向频道发送消息，请妥善保管。

#### 更新 Webhook {#updating-a-webhook}

1.  从频道设置中打开 **Webhooks** 模态框。
2.  点击要编辑的 Webhook 展开它。
3.  根据需要修改**名称**或**头像图片**。
4.  点击 **保存** 应用更改。

更新名称或图片时，Webhook URL 保持不变。由该 Webhook 发布的所有消息（包括更早发布的消息）都会显示它当前的名称和图片。

#### 删除 Webhook {#deleting-a-webhook}

1.  从频道设置中打开 **Webhooks** 模态框。
2.  点击要删除的 Webhook 展开它。
3.  点击 **删除**（垃圾桶）图标。
4.  确认删除。

删除后，Webhook URL 立即停止工作。此前由该 Webhook 发送的消息仍保留在频道中，但作者显示为"已删除的 Webhook"。

### 通过 Webhook 发送消息 {#posting-messages-via-webhook}

要从外部服务发送消息，请发送 `POST` 请求到 Webhook URL，并附带 JSON 负载。

#### 请求格式 {#request-format}

**端点：** `POST {webhook_url}`
**请求头：** `Content-Type: application/json`
**请求体：**

```json
{
  "content": "Your message content here"
}
```

#### 示例：使用 cURL {#example-using-curl}

```bash
curl -X POST "https://your-instance.com/api/v1/channels/webhooks/{webhook_id}/{token}" \
  -H "Content-Type: application/json" \
  -d '{"content": "Deployment to production completed successfully!"}'
```

#### 示例：使用 Python {#example-using-python}

```python
import requests

webhook_url = "https://your-instance.com/api/v1/channels/webhooks/{webhook_id}/{token}"
message = {
    "content": "Build #1234 failed: Unit tests did not pass."
}

response = requests.post(webhook_url, json=message)
print(response.json())
```

#### 响应格式 {#response-format}

成功时，Webhook 将返回：

```json
{
  "success": true,
  "message_id": "abc-123-def-456"
}
```

### 安全注意事项 {#security-considerations}

-   **URL 保护：** Webhook URLs 含有身份验证令牌。请妥善保管，切勿在公共仓库或日志中暴露。
-   **频道访问：** 任何拥有 Webhook URL 的人都可以向频道发送消息。仅与可信服务共享 URL。
-   **消息内容：** 在发送端验证和过滤消息内容，防止注入攻击。
-   **重新生成：** 如果 Webhook URL 泄露，请删除该 Webhook 并创建新的。

### Webhook 身份 {#webhook-identity}

通过 Webhook 发送的消息具有特殊的身份系统：
- 消息以 Webhook 的**名称**和**头像图片**显示
- 用户角色标记为 **"webhook"**，以区别于普通用户
- 如果 Webhook 被删除，其消息仍然可见，但显示"已删除的 Webhook"并使用默认头像

## 故障排查 {#troubleshooting}

如果您没有收到 Webhook 通知，请检查以下几点：

-   **验证 URL：** 确保 Webhook URL 正确并已正确粘贴到设置字段中。
-   **服务配置：** 仔细检查 Webhook 是否在外部服务（例如 Discord、Slack）中正确设置。
-   **防火墙/代理：** 确保您的网络或防火墙没有阻止来自 Open WebUI 服务器的传出请求。
-   **Open WebUI 日志：** 检查 Open WebUI 服务器日志中与 Webhook 失败相关的错误消息。
