---
sidebar_position: 500
title: "API 密钥"
---

# 🔑 API 密钥 {#api-keys}

**面向脚本、机器人和集成的 Open WebUI 程序化访问入口。**

API 密钥是个人访问令牌，外部代码可以用它调用网页界面使用的端点。浏览器中可以执行的操作，如聊天补全、列出模型、上传文件和 RAG 查询，都可以由脚本在 `Authorization: Bearer` 请求标头中提供密钥后完成。仅[需要已登录会话的端点](#endpoints-that-need-a-signed-in-session)中列出的少数账户安全端点例外。密钥以创建者的身份执行操作，无需另外了解一套权限模型。

每个账号只能有**一个** API 密钥。已有密钥时，创建新密钥会替换原密钥，原密钥随即失效。

---

## 为什么使用 API 密钥？ {#why-api-keys}

### 无需浏览器的自动化 {#automation-without-a-browser}

脚本、CI/CD 流水线、监控机器人和第三方工具都需要程序化访问。API 密钥为它们提供稳定的凭证，不会随浏览器会话过期。

### 相同权限，不同接口 {#same-permissions-different-interface}

API 密钥代表你执行操作。它继承你的角色和群组权限，每次请求都会重新检查权限，因此权限更改会即时生效。

### 可撤销且可审计 {#revocable-and-auditable}

可以替换或彻底移除密钥。创建新密钥会覆盖旧密钥，删除密钥后账户将不再有密钥。因此，两者都能一步作废泄露的凭据，并立即生效。管理员也可关闭全局的 **API 密钥**开关，一次停用所有密钥。若只需停用某位非管理员用户的密钥，可撤销该用户的功能权限（管理员的密钥不受此权限限制），或[代为删除密钥](#managing-a-users-key-admin)。创建和删除密钥均记录为认证事件。Open WebUI 会保存每个密钥的 SHA-256 哈希及部分字符提示。修改密码或退出登录后，密钥仍然有效。启用[审计日志](/getting-started/advanced-topics/hardening#audit-logging)后，系统会以密钥所有者的身份记录使用密钥发出的请求，无论密钥通过 Bearer 令牌还是 `x-api-key` 标头提供（可通过 [`CUSTOM_API_KEY_HEADER`](/reference/env-configuration#custom_api_key_header)改名）。

---

## 入门指南 {#getting-started}

### 步骤 1：全局启用 API 密钥（管理员操作） {#step-1-enable-api-keys-globally-admin}

1. 以**管理员**身份登录
2. 打开 **设置 > 认证**（管理员区域）
3. 打开 **API 密钥**开关
4. 点击 **保存**

:::info
这是全局主开关。关闭时，任何人——包括管理员——都无法创建或使用密钥，已存在的密钥也会停止通过认证。开启时：
- **管理员**用户可以立即创建密钥
- **非管理员**用户仍须获得 API 密钥功能权限（步骤 2）
:::

*（可选）* 启用 **API 密钥端点限制**，以限制 API 密钥可调用的路由，然后输入以逗号分隔的允许路径（例如 `/api/v1/models,/api/v1/chat/completions`）。该限制作用于实例上的每一个 API 密钥，而不是按密钥分别设置。

### 步骤 2：向非管理员用户授予权限（管理员操作） {#step-2-grant-permission-to-non-admin-users-admin}

非管理员用户需要 **API 密钥**功能权限。可用以下任一方式授予：

#### 方式 A：默认权限（所有用户） {#option-a-default-permissions-all-users}

1. **设置 > 群组 > 所有人**
2. 在**功能权限**下打开 **API 密钥**开关
3. 点击 **保存**

:::warning
这会授予所有具有"user"角色的用户创建 API 密钥的能力。要进行更严格的控制，请使用方式 B。
:::

#### 方式 B：用户组（特定用户） {#option-b-user-groups-specific-users}

1. **设置 > 群组**
2. 选择或创建一个用户组（例如"API 用户"）
3. 在**权限 > 功能权限**下打开 **API 密钥**开关
4. 点击 **保存**

:::tip
创建一个专用的"API 用户"或"监控"用户组，只把需要程序化访问的账号添加进去。这遵循最小权限原则。
:::

### 步骤 3：生成密钥 {#step-3-generate-a-key}

1. 点击**个人资料图标**（左下角侧边栏）
2. 选择**设置 > 个人资料**
3. 滚动至 **API 密钥**部分，点击 **密钥** 旁的**显示**
4. 点击 **创建新的密钥**
5. 用输入框旁的复制按钮复制密钥

创建时请保存密钥。再次打开设置时，Open WebUI 只会显示部分字符。若丢失密钥，请创建一个新密钥。

密钥存在后，其旁边的菜单里是**创建新密钥**（会替换现有密钥）和**删除**（确认后移除）。删除后账号将没有任何密钥，直到你再次创建；此后任何仍在出示旧密钥的请求都会被拒绝。

:::info
管理员会在同一区块看到当前的 **JWT 令牌**。那是浏览器会话令牌，而不是 API 密钥，并且会随会话过期。
:::

:::warning
请像对待密码一样对待 API 密钥。把它存放在密钥管理器中，绝不要提交到版本控制，也绝不要在公共频道分享。如果密钥已经泄露，请立即创建新密钥，这会覆盖泄露的那个。
:::

### 管理用户的密钥（管理员操作） {#managing-a-users-key-admin}

管理员可以替换或移除任意用户的密钥。在**设置 > 用户**中打开该用户的编辑对话框，并点击**轮换**或**删除**。这两个选项位于 **API 密钥**旁。

- **轮换**会签发新密钥并只显示一次，请在关闭对话框前复制它。它需要全局的 **API Keys** 开关已开启，且该用户被允许拥有密钥。
- **删除**会移除密钥，即使 API 密钥功能处于关闭状态也可以使用。
- 只有[主管理员](/features/authentication-access/rbac/roles#the-primary-administrator)才能更改主管理员的密钥。

脚本可通过管理员的 API 密钥调用用户 API，执行相同操作。

---

## 使用 API 密钥 {#using-your-api-key}

在 `Authorization` 请求标头中将密钥作为 Bearer 令牌 传递：

```bash
curl -H "Authorization: Bearer YOUR_API_KEY" \
  http://localhost:8080/api/models
```

```python
import requests

response = requests.get(
    "http://localhost:8080/api/models",
    headers={"Authorization": "Bearer YOUR_API_KEY"}
)
print(response.json())
```

密钥以 `sk-` 开头，后接 32 个十六进制字符。

完整的端点参考涵盖聊天补全、Ollama 代理、RAG、文件管理等，参见 [API 端点](/reference/api)。

### 反向代理占用 `Authorization` 请求头怎么办？ {#behind-a-reverse-proxy-that-consumes-authorization}

如果 Open WebUI 部署在使用 `Authorization` 头进行自身认证的网关之后（basic auth、SSO sidecar、企业 API 网关、mutual-TLS 适配器等），客户端可以改用一个专用 header 来传递 API 密钥。中间件会按以下顺序检查：`Authorization: Bearer`、`token` cookie，以及一个可配置的自定义 header。

该自定义 header 默认是 `x-api-key`，管理员可通过 [`CUSTOM_API_KEY_HEADER`](/reference/env-configuration#custom_api_key_header) 环境变量重命名它，避免与请求链中其他组件冲突。

```bash
curl -H "X-OpenWebUI-Key: YOUR_API_KEY" \
  http://openwebui.internal/api/models
```

```
# Open WebUI container env
CUSTOM_API_KEY_HEADER=X-OpenWebUI-Key
```

---

## 最佳实践 {#best-practices}

### 专用服务账户 {#dedicated-service-accounts}

每个账户只能持有一个密钥，因此请为每项集成创建单独的**非管理员账户**（例如 `monitoring-bot`、`ci-pipeline`），再用该账户创建密钥。这样可以轮换或撤销单个集成的密钥，而不影响其他集成。如果某个密钥泄露，暴露的也只有该用户拥有的权限。

### 端点限制 {#endpoint-restrictions}

启用 **API 密钥端点限制**，仅列出集成真正需要的路由。请求路径与列表条目完全匹配，或位于该条目的子路径上，即可通过限制。因此，`/api/v1/models` 也涵盖 `/api/v1/models/anything`。监控机器人只需要 `/api/models` 和 `/api/chat/completions`，无需开放 `/api/v1/files/` 或管理员端点。允许列表适用于整个实例，所以必须包含所有集成需要的路由。当配置了 [Open Terminal](/features/open-terminal#open-webui-from-the-machine) 的机器上的 Shell 或编码智能体以该用户的身份调用 Open WebUI 时，允许列表同样限制其访问范围。

### 密钥轮换 {#key-rotation}

定期轮换长期运行的集成所用的密钥。在集成专用账号中选择**创建新密钥**，即可替换旧密钥。每次只轮换一个账号的密钥，并立即更新使用该密钥的集成，因为新密钥一经签发，旧密钥就会失效。

要永久停用某个集成，请点击**删除**，结束该账户通过密钥进行的访问。轮换仅为账户换发新凭据。

---

## 故障排查 {#troubleshooting}

**设置 > 个人资料中的 API 密钥区域为空？**

- **点击显示：** 该部分折叠在 **密钥** 旁的**显示**按钮之后。只有展开之后，密钥输入框和**创建新的密钥**按钮才会显示。

**设置 > 个人资料中完全没有 API 密钥区域？**

- **检查全局开关：**确认管理员已启用 API 密钥，位置在管理设置的**设置 > 身份验证**。参见 [`ENABLE_API_KEYS`](/reference/env-configuration#enable_api_keys)。
- **检查权限（仅非管理员用户）：**确认你的账户或群组拥有 **API 密钥**功能权限。此权限位于**功能权限**下。参见 [`USER_PERMISSIONS_FEATURES_API_KEYS`](/reference/env-configuration#user_permissions_features_api_keys)。

**收到 `401 Unauthorized` 响应？**

- 验证密钥格式是否正确：`Authorization: Bearer sk-...`
- 检查该密钥是否已被同一账号上的更新密钥替换
- 确认该账号仍然存在且不处于待审批状态

**收到 `403 Forbidden` 响应？**

- 全局的 **API Keys** 开关可能已被关闭，这会使已有密钥失效
- 密钥所有者可能已失去 **API Keys** 功能权限
- 如果启用了端点限制，确认您调用的路由在允许列表中
- 如果响应正文为 `A human session is required.`，说明该路由完全不接受 API 密钥。参见[需要已登录会话的端点](#endpoints-that-need-a-signed-in-session)

---

## 限制 {#limitations}

### 每个账户一个密钥 {#one-key-per-account}

每项集成使用单独的账户，因为每个账户只有一个不具名密钥。

### 不支持按密钥设置权限 {#no-per-key-permissions}

密钥继承创建者的全部权限。端点限制适用于整个实例。

### 需要已登录会话的端点 {#endpoints-that-need-a-signed-in-session}

部分账户安全路由只接受浏览器登录。无论所有者具有什么角色或权限，使用 API 密钥都会收到 `403` 和 `A human session is required.`。可让智能体从后端代码读取当前路由。

### 不会自动过期 {#no-automatic-expiration}

密钥在轮换或删除前保持有效。轮换需要手动执行。
