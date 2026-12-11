---
sidebar_position: 200
title: "双因素登录（MFA）"
---

# 双因素登录（MFA） {#two-factor-sign-in-mfa}

**要求每位用户每次登录时都提供来自身份验证器应用的验证码。**

开启多因素身份验证（MFA）后，登录分两步。第一步照常使用密码（或通过 LDAP、SSO 或受信任标头登录）。第二步输入手机或计算机上身份验证器应用生成的六位验证码。任何支持基于时间的一次性验证码的应用都可以使用，例如 Proton Authenticator、Aegis、Bitwarden、Bitwarden Authenticator、Microsoft Authenticator、1Password 或 Google Authenticator。此时仅凭泄露的密码无法登入账户。

该设置覆盖实例上的每一位用户。尚未设置身份验证器的用户会在下次登录时被引导完成设置。

---

## 环境要求 {#requirements}

- **已开启认证。** [`WEBUI_AUTH`](/reference/env-configuration#webui_auth) 必须保持默认的 `True`。
- **已开启持久化配置。** [`ENABLE_PERSISTENT_CONFIG`](/reference/env-configuration#enable_persistent_config) 必须保持默认的 `True`。
- **稳定的加密密钥。** 每位用户的身份验证器密钥均加密保存到数据库。加密密钥从 [`WEBUI_SECRET_KEY`](/reference/env-configuration#webui_secret_key)派生，也可通过设置 [`MFA_ENCRYPTION_KEY`](/reference/env-configuration#mfa_encryption_key)直接提供。如果加密密钥在用户完成绑定后发生更改，已保存的身份验证器密钥将无法读取。

在 MFA 开启期间，Open WebUI 会在启动时检查以上全部条件，并在认证或持久化配置关闭、`MFA_ENCRYPTION_KEY` 不是有效密钥、或已存储的身份验证器密钥无法用当前密钥解密时拒绝启动。在最后一种情况下，日志会显示 `ValueError: Stored MFA secrets cannot be decrypted. Restore the WEBUI_SECRET_KEY or MFA_ENCRYPTION_KEY they were encrypted with.`。请恢复先前的密钥，让实例重新运行起来。

---

## 开启 {#turning-it-on}

1. 打开**设置 > 身份验证**（管理员区域）。
2. 在**多因素身份验证**区域，开启**要求所有用户使用身份验证器**。
3. 可选地打开其下方出现的一项或两项豁免：
   - **允许使用 OAuth 登录，无需身份验证器**：通过你的 OAuth 或 OIDC 提供方登录的用户可跳过验证码。当提供方本身已经强制要求第二重验证时使用它。
   - **允许使用受信任请求头登录，无需身份验证器**：通过[受信任请求头身份验证](/features/authentication-access/auth/sso#trusted-header)进入的用户可跳过验证码。当你的认证代理已经强制要求第二重验证时使用它。
4. 点击**保存**。

![设置 > 身份验证（管理员区域）中的多因素身份验证区域，其中“要求所有用户使用身份验证器”已开启，下方列有 OAuth 和受信任请求头登录的豁免选项](/images/features/auth/mfa-admin-setting.webp)

:::warning 保存改动会让所有人退出登录
更改这三个开关中的任何一个都会让所有用户（包括你）在所有设备上退出登录，你会返回登录页面。已绑定身份验证器的用户需要输入验证码，尚未绑定的用户需要当场设置。
:::

只有通过管理员的登录会话才能更改这些开关。使用 API 密钥的请求会被拒绝。

相同的开关也有对应的环境变量：[`ENABLE_MFA`](/reference/env-configuration#enable_mfa)、[`MFA_ALLOW_OAUTH_BYPASS`](/reference/env-configuration#mfa_allow_oauth_bypass) 和 [`MFA_ALLOW_TRUSTED_HEADER_BYPASS`](/reference/env-configuration#mfa_allow_trusted_header_bypass)。环境变量指定首次启动时的初始值，此后以设置中保存的值为准。

---

## 登录 {#signing-in}

在 MFA 开启期间，仍在等待管理员审批的账户不会获得会话：对它的每次登录都会停在登录页并显示固定提示 **Your account is awaiting administrator approval.**。通过 [`PENDING_USER_OVERLAY_TITLE`](/reference/env-configuration#pending_user_overlay_title) 和 [`PENDING_USER_OVERLAY_CONTENT`](/reference/env-configuration#pending_user_overlay_content) 设置的自定义待审批浮层需要会话才能显示，因此它只在 MFA 关闭时出现。

### 设置身份验证器 {#setting-up-an-authenticator}

MFA 开启后用户第一次登录时：

1. 他们像平时一样用密码登录。
2. Open WebUI 显示带有二维码的 **设置身份验证器**。他们用身份验证器应用扫描该二维码，或打开 **手动输入密钥** 把密钥手动输入应用。该条目在应用中显示为 **Open WebUI**，并附带他们的邮箱地址。
3. 他们输入应用上显示的六位验证码。
4. Open WebUI 一次性显示十个**恢复码**。他们可以下载这些恢复码，必须确认已保存好，随后即完成登录。

![设置身份验证器界面，含二维码、“手动输入密钥”选项及身份验证器验证码输入框](/images/features/auth/mfa-setup-qr.webp)

![保存恢复码界面，列出十个恢复码，并提供“下载恢复码”选项与确认复选框](/images/features/auth/mfa-recovery-codes.webp)

每个恢复码只能使用一次，可以替代身份验证器验证码使用。它们是手机丢失后重新登录的途径，因此用户应把它们保存在安全且与手机分开的地方。

### 之后的每次登录 {#every-later-sign-in}

输入密码后，Open WebUI 会要求提供当前的六位验证码。**使用恢复码** 可把输入框切换为填写已保存的恢复码。

验证码每 30 秒更新一次。Open WebUI 也接受当前验证码前后的各一个验证码，以容许轻微的时钟偏差。每个验证码仅能使用一次。第二步必须在输入密码后五分钟内完成，超时则需重新输入密码。

---

## 管理你的身份验证器 {#managing-your-authenticator}

可在**设置 > 个人资料 > 多因素身份验证**中找到身份验证器设置。此处显示是否已绑定身份验证器，以及剩余恢复码的数量。仅当 MFA 已开启且当前登录方式未获豁免时，此处才会显示。**管理**菜单提供两项操作：

- **更换身份验证器**：把账户迁移到新的应用或手机。确认新身份验证器后，会显示一组新的十个恢复码。
- **生成恢复码**：签发十个新的恢复码，旧的恢复码随即失效。

两个操作都需要当前的身份验证器验证码（或恢复码），并且登录时间需在最近五分钟内。若登录时间更早，Open WebUI 会先要求用户 **重新登录**。两个操作都会让该账户在所有设备上退出登录，包括执行该操作的设备。

---

## 恢复丢失的身份验证器 {#recovering-a-lost-authenticator}

当用户同时丢失了身份验证器和恢复码时，需要由拥有服务器 shell 访问权限的人重置其 MFA。请先核实此人身份，然后运行：

```bash
open-webui mfa reset user@example.com --reason "Lost phone, identity confirmed by video call"
```

在 Docker 镜像中，请通过容器内的 Python 运行同样的命令：

```bash
docker exec -it open-webui python -c "from open_webui import app; app()" mfa reset user@example.com --reason "Lost phone, identity confirmed by video call"
```

该命令会：

1. 移除该用户的身份验证器与恢复码，并让其退出所有设备。
2. 打印一个**恢复令牌**，它只能使用一次，并在 30 分钟后过期。

请通过你信任的渠道把该令牌发送给用户。他们下次登录时先输入密码，然后在 **运维人员恢复令牌** 字段中输入该令牌，接着设置新的身份验证器，并像首次设置时那样获得新的恢复码。如果令牌未被使用就过期了，请重新运行该命令获取新的令牌。

必须提供理由。命令必须针对服务器所用的同一个数据库运行，也需要相同的 `WEBUI_SECRET_KEY`。命令从环境或当前目录的 `.webui_secret_key` 文件读取此密钥。

---

## 尝试次数限制 {#attempt-limits}

在 MFA 开启期间，Open WebUI 会限制登录尝试的频率：

| 限制 | 适用范围 |
|---|---|
| 10 次（每个账户每 15 分钟） | 密码及 LDAP 登录。成功登录也计入。该账户的每个有效设备 Cookie 都有独立的同等限额。参见[登录锁定](/security/accepted-risks/signin-lockout)。 |
| 10 次（每个账户每 15 分钟） | 为该账户输入身份验证器验证码和恢复码。 |
| 每次登录 5 次 | 在一次登录中输入的验证码。达到上限后，用户需重新输入密码。 |
| 100 次（每个 IP 地址每 15 分钟） | 通过身份验证 API 更改状态的请求，包括登录、注册、MFA 步骤、修改密码以及 `/api/v1/auths` 下的其他账户操作。 |

配置了 Redis 时，按地址计算的限制会在所有工作进程和副本之间共享；否则按进程分别计算。它依赖真实的客户端地址，因此请把 [`FORWARDED_ALLOW_IPS`](/reference/env-configuration#forwarded_allow_ips) 设置为你的反向代理地址。

---

## API 访问与自动化 {#api-access-and-automation}

- **API 密钥不受影响。** 使用密钥无需输入验证码，因此脚本和集成应使用 [API 密钥](/features/authentication-access/api-keys)。
- **通过 API 登录**时，只要该登录需要验证码，返回的就是一个 MFA 步骤而非会话令牌。[OAuth 令牌交换](/reference/env-configuration#enable_oauth_token_exchange)端点同理，除非 OAuth 登录被豁免。
- **管理员添加用户**时，如果通过 API 发出请求，且 MFA 已开启，返回的新账户不包含会话令牌。

---

## 事件与日志 {#events-and-logs}

Open WebUI 会发出下列事件。[事件函数](/reference/plugins/functions#event)可在这些事件触发时运行你的 Python 代码。例如，某个账户反复输错验证码时可提醒安全团队，MFA 开关变更时可通知管理员，也可将身份验证器设置和恢复码使用情况记录到外部系统：

| 事件 | 何时触发 |
|---|---|
| `auth.mfa.enrolled` | 用户设置了自己的身份验证器。 |
| `auth.mfa.replaced` | 用户更换了自己的身份验证器。 |
| `auth.mfa.failed` | 输入了错误或已使用过的验证码。 |
| `auth.mfa.recovery_used` | 使用了恢复码。 |
| `auth.mfa.recovery_codes_regenerated` | 用户生成了新的恢复码。 |
| `auth.mfa.policy_changed` | 管理员修改了 MFA 开关。 |
| `auth.mfa.throttled` | 因达到单账户限额而拒绝登录。 |
| `auth.mfa.reset_requested` | 运维人员通过命令行启动了 MFA 重置。 |
| `auth.mfa.reset_completed` | 运维人员启动的重置已完成，并签发了恢复令牌。 |

事件函数只接收前六种事件。所有事件（包括最后三种）都会写入服务器日志，记录为 `MFA security event` 行。启用[审计日志](/getting-started/advanced-topics/hardening#audit-logging)后，还会将这些事件写入审计日志。
