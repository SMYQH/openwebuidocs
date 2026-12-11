---
sidebar_position: 8
title: "用户与身份验证"
---

# 用户与身份验证 {#users--auth}

登录、管理 API 密钥，以及管理用户和群组。仅限管理员的端点均有说明。

| 端点 | 用途 |
| :--- | :--- |
| `POST /api/v1/auths/signin` | 使用 `{"email", "password"}` 登录。返回会话 `token`（JWT）。若账户启用了 MFA，则返回双因素验证质询。 |
| `POST /api/v1/auths/api_key` | 创建或替换你的 API 密钥。返回 `{"api_key": "sk-..."}`。 |
| `GET /api/v1/auths/api_key` | 读取你的 API 密钥。 |
| `DELETE /api/v1/auths/api_key` | 吊销你的 API 密钥。 |
| `GET /api/v1/users/user/settings` | 读取你的设置。 |
| `POST /api/v1/users/user/settings/update` | 修改你的设置。`ui` 按字段更新。省略的字段保留原值，传入 `null` 则将该字段恢复为实例默认值。 |
| `GET /api/v1/users/?page=1&query=...` | 仅限管理员。以 `{"users": [...], "total": n}` 格式列出用户，可按 `role` 和 `group_id` 筛选。 |
| `POST /api/v1/auths/add` | 仅限管理员。创建用户，请求体包含 `name`、`email` 和 `password`，可选 `role`（默认 `pending`）。 |
| `POST /api/v1/users/{id}/update` | 仅限管理员。修改用户的 `role`、`name`、`email`、`profile_image_url` 或 `password`。 |
| `DELETE /api/v1/users/{id}` | 仅限管理员。删除用户。 |
| `GET /api/v1/groups/` | 列出群组。 |
| `POST /api/v1/groups/create` | 仅限管理员。创建群组，请求体包含 `name`、`description`，以及可选的 `permissions`。 |
| `POST /api/v1/groups/id/{id}/users/add` | 仅限管理员。添加用户，请求体为 `{"user_ids": [...]}`。`.../users/remove` 接受同样的请求体。 |
| `GET /api/events` 和 `/api/events/webhooks` | 仅限管理员。获取事件目录和接收事件的 Webhook。用 `POST`、`PUT /{id}` 和 `DELETE /{id}` 管理 Webhook。 |
| `GET /api/version`、`GET /health` | 检查版本和运行状况。无需密钥。 |

## 从原生应用登录 {#native-clients}


本节介绍原生客户端登录和 Tether 的连接握手。有关安装桌面应用以及在聊天中使用你的计算机，请参阅 [Open WebUI Tether](/ecosystem/tether)。

每个登录的应用均拥有独立、可续期的会话。退出登录或删除会话会撤销它。闲置会话在 [`SESSION_EXPIRES_IN`](/reference/env-configuration#session_expires_in) 指定的时间后过期（默认 `90d`）。访问令牌有效期为 15 分钟。刷新时会更换刷新令牌。

### 原生客户端调用哪些端点？ {#session-api}

这些端点供原生客户端开发者使用。`requests`、`exchange` 和 `refresh` 无需登录。其他端点都需要已登录用户的 Bearer 令牌。创建会话、发起请求、交换、刷新和授权调用按 IP 地址限流，每分钟最多 30 次。

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| `POST` | `/api/v1/auths/sessions/requests` | 发起浏览器登录。发送应用的 `name`、回环 `redirect_uri`（如 `http://127.0.0.1:<port>/callback`，主机为 `127.0.0.1`，显式指定端口，不含查询或片段）、`state`（32 至 256 个可在 URL 中安全使用的字符），以及 PKCE `code_challenge`（S256，43 个字符）。请求在 10 分钟内有效。返回 `session_id`，用于打开 `/auth/sessions/<id>`。 |
| `GET` | `/api/v1/auths/sessions/{id}/request` | 返回待处理请求的名称和到期时间。 |
| `POST` | `/api/v1/auths/sessions/{id}/authorize` | 以已登录用户的身份批准请求，返回带有一次性 `code` 的回调地址。该代码在 60 秒内有效。`/auth/sessions/<id>` 页面调用此端点。 |
| `POST` | `/api/v1/auths/sessions/exchange` | 使用 `session_id`、`code`、`redirect_uri` 和 `code_verifier` 换取访问令牌和刷新令牌。 |
| `POST` | `/api/v1/auths/sessions/refresh` | 用刷新令牌换取新令牌。发送可选的 `request_id`，可在响应丢失时找回新令牌。使用同一 `request_id` 重复调用会再次返回这些令牌。 |
| `POST` | `/api/v1/auths/sessions` | 直接从已登录的请求创建会话。 |
| `GET` | `/api/v1/auths/sessions` | 列出你的会话。 |
| `DELETE` | `/api/v1/auths/sessions/{id}` | 撤销你的一个会话。 |

### 客户端如何连接？ {#connection}

客户端连接 websocket `/api/v1/tether/connect` 并发送 `hello` 消息，其中包含 `version`（`1` 或 `2`）、会话的访问令牌 `token`、`connection_id`、`name` 和 `services` 列表。将 `notifications` 设为 `true` 可为此连接启用通知。服务器回复 `ready`。
