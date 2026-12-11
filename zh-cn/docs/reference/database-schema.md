---
sidebar_position: 4
title: "数据库 Schema"
---

列出 Open WebUI 数据库中的每个表，以及各列的类型、约束和用途。

## Open WebUI 使用什么数据库？ {#which-database-does-open-webui-use}

默认使用 SQLite，数据库文件名为 `webui.db`。设置 [`DATABASE_URL`](/reference/env-configuration#database_url) 可改用 PostgreSQL。两种数据库包含相同的表。

## SQLite 文件在哪里？ {#where-is-the-sqlite-file}

文件位于数据目录中，该目录由 [`DATA_DIR`](/reference/env-configuration#data_dir) 指定：

- **Docker：** `/app/backend/data/webui.db`，位于挂载到 `/app/backend/data` 的卷中。
- **pip 安装：** 位于 `data` 目录中，该目录属于已安装的 `open_webui` 软件包。

同一目录也包含 `uploads/`、`cache/` 和 `vector_db/`。

## 如何查看数据库？ {#how-do-i-inspect-it}

将文件从容器复制出来，然后用 `sqlite3` 命令行工具或任意 SQLite 浏览器打开：

```bash
docker cp open-webui:/app/backend/data/webui.db ./webui.db
sqlite3 webui.db ".tables"
sqlite3 webui.db ".schema user"
```

使用 PostgreSQL 时，请用 `psql` 执行 `\dt` 或 `\d "user"`（`user` 和 `group` 是保留字，必须加引号）。手动写入数据库前，请先停止 Open WebUI，或在副本上操作。

## 如何存储 JSON 列？ {#how-are-json-columns-stored}

`JSON` 类型的列使用数据库的 JSON 类型，具体为 `json`（用于 PostgreSQL）和文本（用于 SQLite）。`JSON (text)` 类型的列在两种数据库中均存为 JSON 编码的文本。无论哪种存储方式，Open WebUI 都会读写整个对象。若要查询对象中的值，可用 `json_extract()`（SQLite）或 `->>`（PostgreSQL，其中 `JSON (text)` 列需先转换为 `json`）。

## Schema 变更如何应用到数据库？ {#how-do-schema-changes-reach-my-database}

`backend/open_webui/migrations/versions/` 中的 Alembic 迁移会在启动时运行，除非关闭了 [`ENABLE_DB_MIGRATIONS`](/reference/env-configuration#enable_db_migrations)。`alembic_version` 表记录最近应用的迁移。手动执行或修复迁移，请参阅[数据库迁移](/getting-started/advanced-topics/database-migration)。

下表由 SQLAlchemy 模型生成，体现模型声明的约束。实际数据库表通过迁移创建，某些列的迁移约束比模型更严格，例如 `NOT NULL` 约束（`skill.name` 和 `skill.content`）、外键（`api_key.user_id`）和复合主键（`id`、`user_id`，位于 `folder` 表）。请运行 `.schema <table>` 查看实际数据库中的定义。

## 哪些表是旧版表？ {#which-tables-are-legacy}

旧数据库可能仍包含 `chatidtag`、`document` 和 `migrate_history`。当前代码既不读写这些表，也没有对应的模型。对话标签已移至 `resource_tag`，文档已移至 `knowledge`，迁移历史已移至 `alembic_version`。

## 数据库可以加密吗？ {#can-the-database-be-encrypted}

Open WebUI 本身不提供数据库加密。SQLCipher 也不受支持。异步数据库层没有 SQLCipher 驱动，因此 Open WebUI 在设置 `DATABASE_TYPE=sqlite+sqlcipher` 或指定 `sqlite+sqlcipher://` URL 时会拒绝启动。若要对静态数据加密，请将数据目录放在加密文件系统上（例如 LUKS 用于 Linux，BitLocker 用于 Windows，FileVault 用于 macOS），也可以为 PostgreSQL 使用加密存储。

### 如何解密已有的 SQLCipher 数据库？ {#upgrading-an-existing-sqlcipher-database}

将数据库解密成普通 SQLite 文件。请使用 `sqlcipher` 命令行工具，在启动 Open WebUI 前执行：

```sql
-- run inside: sqlcipher webui.db
PRAGMA key = 'your-secure-password';
ATTACH DATABASE 'webui-plain.db' AS plaintext KEY '';
SELECT sqlcipher_export('plaintext');
DETACH DATABASE plaintext;
```

将 `webui.db` 替换为 `webui-plain.db`，然后设置 `DATABASE_TYPE=sqlite`（或取消设置），并移除 `DATABASE_PASSWORD`。

连接池大小、SQLite pragma 和其他数据库设置请参阅[环境变量配置](/reference/env-configuration#database)。

## 数据表 {#tables}

每个表对应一个小节，均由模型生成。时间戳采用 Unix 纪元时间。

{/* BEGIN GENERATED: run scripts/gen-database-schema.py, do not edit by hand */}

### access_grant {#access\_grant}

存储所有资源的规范化访问授权记录。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符 |
| resource_type | Text | 非空 | 资源类型（例如：`model`、`knowledge`、`tool`） |
| resource_id | Text | 非空 | 特定资源的 ID |
| principal_type | Text | 非空 | 授权对象类型：`user`、`group`、`team` 或 `anyone` |
| principal_id | Text | 非空 | 用户、群组或团队的 ID（公开访问用 `*`） |
| permission | Text | 非空 | 权限级别：`read` 或 `write` |
| created_at | BigInteger | 非空 | 授权创建时间戳 |

键和索引：唯一约束 (resource_type, resource_id, principal_type, principal_id, permission)。

关于 access_grant 表的说明：

- 在 (`resource_type`, `resource_id`) 和 (`principal_type`, `principal_id`) 上有索引，以提高查询效率
- `principal_type` 为 `user` 且 `principal_id` 为 `*` 时，表示向所有已登录用户开放访问
- `principal_type` 为 `anyone` 时，表示[开放分享链接](/features/chat/sharing#open-links-no-sign-in)所用的免登录授权。记录只能以 `anyone` / `*` / `read` 的形式存储，其他组合均会被拒绝。授权仅对 `shared_chat` 资源类型生效，其他资源会丢弃此授权
- 支持向用户、群组和团队授权。团队授权适用于该团队的成员，删除团队时也会删除团队的授权
- 群组级授权也适用于该群组的子群组成员。删除群组时，会删除授予该群组的权限。删除用户时，会删除授予该用户的权限

模型：`backend/open_webui/models/access_grants.py`

### api_key {#api\_key}

存储每个用户的 API 密钥。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符 |
| user_id | Text | 非空 | 密钥的所有者 |
| key | Text | 非空，唯一 | API 密钥本身 |
| data | JSON | 可空 | 可扩展的数据负载 |
| expires_at | BigInteger | 可空 | 过期时间戳 |
| last_used_at | BigInteger | 可空 | 密钥最后使用的时间戳 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |

关于 api_key 表的说明：

- 删除用户会级联删除其密钥。
- 生成密钥时会先删除该账户已有的行，因此一个账户最多持有一个密钥。行使用固定的 id `key_{user_id}`。
- 密钥的生成、获取和删除都通过 `/api/v1/auths/api_key` 进行。除非 `auth.enable_api_keys` 配置键已开启，否则三者都会被拒绝；非管理员还需要 `features.api_keys` 权限。
- `data`、`expires_at` 和 `last_used_at` 存在于结构中，但没有任何代码路径写入它们。密钥查找仅按 `key` 进行连接，不会参考 `expires_at`。

模型：`backend/open_webui/models/users.py`

### app 表 {#app}

已安装的[应用](/features/channels/apps)及其加密凭据。app 表为[应用](/features/channels/apps)提供数据支持。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符 (UUID)，即发送给应用的 `app_id` |
| slug | Text | 非空，唯一 | 安装时选择的应用标识 |
| name | Text | 非空 | 显示名称 |
| user_id | Text | 可空 | 安装该应用的管理员 |
| is_active | Boolean | 非空，默认值 `false` | 应用是否已启用 |
| data | JSON | 非空 | 应用 URL、清单、已授予的作用域、设置、安装 ID 以及加密后的连接凭据 |
| api_key | Text | 可空 | 该应用的 API 密钥，已加密 |
| created_at | BigInteger | 非空 | 创建时间戳（纳秒） |
| updated_at | BigInteger | 非空 | 最后更新时间戳（纳秒） |

关于 app 表的说明：

- `api_key` 以及 `data` 中的连接凭据使用由 `WEBUI_SECRET_KEY` 派生的密钥加密。
- 卸载应用时会保留该行及其 `slug`。系统会清空 `api_key`、连接凭据和安装 ID，将 `is_active` 设为 false，并停用该应用在各频道的成员资格。
- 谁可以使用某个应用，记录在 `access_grant` 表中，`resource_type = 'app'`。

模型：`backend/open_webui/models/apps.py`

### auth 表 {#auth}

存储用户身份验证凭据和登录信息。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String | 主键 | 唯一标识符 |
| email | String | 可空 | 用户邮箱 |
| password | Text | 可空 | 哈希密码 |
| active | Boolean | 可空 | 账户状态 |
| mfa | JSON | 可空 | 双因素登录状态：加密的验证器密钥、哈希后的恢复码、待完成的登录步骤以及尝试计数 |
| session_stamp | Text | 可空 | 每个会话令牌都携带的标记；替换它会让该账户在所有设备上退出登录 |

关于 auth 表的说明：

- 使用 UUID 作为主键
- 与 `user` 表是一对一关系（共享 id）
- 部分账号有一条 `password` 为空的 auth 记录，登录时永远不会匹配该记录。

模型：`backend/open_webui/models/auths.py`

### auth_session {#auth\_session}

为 [Tether](/ecosystem/tether) 等原生应用存储可续期的登录会话。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一会话标识符 (UUID) |
| user_id | Text | 可空 | 已登录用户；在浏览器登录请求等待批准期间为空 |
| refresh_token_id | Text | 可空 | 当前刷新令牌的标识；在登录完成前为空 |
| data | JSON | 非空 | 应用名称以及待处理登录请求的状态 |
| created_at | BigInteger | 非空 | 会话创建时间戳 |
| updated_at | BigInteger | 非空 | 会话最后更新时间戳 |
| expires_at | BigInteger | 非空 | 会话过期时间戳 |

键和索引：索引 `idx_auth_session_user` 位于 (user_id)；索引 `idx_auth_session_expires` 位于 (expires_at)。

关于 auth_session 表的说明：

- 每条记录表示已登录用户创建的会话，或尚待处理的登录请求。应用完成登录后，请求会转为会话。登录流程请参阅[原生客户端登录](/reference/api/users#native-clients)。
- `user_id` 没有外键。`user` 与会话是一对多关系。用户可以拥有多个会话，每个已登录应用各有一个。
- 待处理请求的 `expires_at` 为创建后 10 分钟；会话则是创建或上次令牌刷新后 [`SESSION_EXPIRES_IN`](/reference/env-configuration#session_expires_in)。每创建新行时，已过期的行都会被删除。
- 通过 API 退出登录或删除会话会移除该行。

模型：`backend/open_webui/models/auth_sessions.py`

### automation 表 {#automation}

存储用户定义的定时自动化任务。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 非空 | 自动化任务的所有者 |
| folder_id | Text | 可空 | 运行所创建的聊天所在的文件夹 |
| name | Text | 非空 | 自动化的显示名称 |
| data | JSON | 非空 | 自动化数据，包含 `triggers`（计划和 Webhook）以及一项 `action`（提示词或代码） |
| state | JSON | 可空 | 代码操作在多次运行之间保存的状态 |
| meta | JSON | 可空 | 可选元数据 |
| is_active | Boolean | 非空，默认值 `true` | 激活/暂停状态 |
| last_run_at | BigInteger | 可空 | 上次执行时间 |
| next_run_at | BigInteger | 可空 | 下一次计划执行时间 |
| expires_at | BigInteger | 可空 | 自动化停止运行的时间 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |

键和索引：索引 `ix_automation_next_run` 位于 (next_run_at)；索引 `ix_automation_user_folder` 位于 (user_id, folder_id)。

关于 automation 表的说明：

- 各计划的 `rrule`（位于 `data.triggers` 中）定义重复规则，供调度器计算运行时间。
- `folder_id` 让所有者通过（`user_id`、`folder_id`）索引按文件夹列出自动化。该列没有外键，因此删除文件夹时会清除该所有者的自动化记录中的此列，并保留自动化记录。如果运行期间文件夹已消失，运行会清空此列，并将生成的对话保存在所有文件夹之外。

模型：`backend/open_webui/models/automations.py`

### automation_run {#automation\_run}

存储自动化运行的执行历史。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| automation_id | Text | 非空 | 对自动化的引用 |
| chat_id | Text | 可空 | 此次运行创建的聊天（如果可用） |
| status | Text | 非空 | 运行状态 (`success` / `error`) |
| error | Text | 可空 | 当状态为 `error` 时的错误详情 |
| output | Text | 可空 | 代码运行时打印的内容和返回值 |
| created_at | BigInteger | 非空 | 执行记录时间戳 |

键和索引：索引 `ix_automation_run_automation_id` 位于 (automation_id)；索引 `ix_automation_run_aid_created` 位于 (automation_id, created_at)。

关于 automation_run 表的说明：

- 删除自动化时删除关联行。

模型：`backend/open_webui/models/automations.py`

### calendar 表 {#calendar}

存储用户拥有且受访问控制的日历。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 非空 | 日历的所有者 |
| name | Text | 非空 | 日历显示名称 |
| color | Text | 可空 | 显示颜色（十六进制，例如 `#3b82f6`） |
| is_default | Boolean | 非空，默认值 `false` | 这是否是用户的默认日历 |
| data | JSON | 可空 | 可扩展的数据负载 |
| meta | JSON | 可空 | 可选元数据 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |

键和索引：索引 `ix_calendar_user` 位于 (user_id)。

关于 calendar 表的说明：

- 在首次访问时自动创建一个默认的“Personal”（个人）日历。
- “计划任务”日历是**虚拟日历**，不会写入此表。当具有自动化访问权限的用户查询时，API 会在生成响应时构造该日历（固定 ID 为 `__scheduled_tasks__`）。自动化 RRULE 的未来运行和过去执行记录都会作为虚拟事件显示在该日历中。
- 访问控制通过 `access_grant` 表（`resource_type = 'calendar'`）进行管理，从而实现用户和组之间的日历共享。
- 用户只能删除非默认日历。删除日历会级联到其所有事件、参与者和访问授权。

模型：`backend/open_webui/models/calendar.py`

### calendar_event {#calendar\_event}

存储支持重复规则（RRULE）的日历事件。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| calendar_id | Text | 非空 | 对父日历的引用 |
| user_id | Text | 非空 | 创建事件的用户 |
| title | Text | 非空 | 事件标题 |
| description | Text | 可空 | 事件描述 |
| start_at | BigInteger | 非空 | 开始时间（纪元纳秒） |
| end_at | BigInteger | 可空 | 结束时间（纪元纳秒） |
| all_day | Boolean | 非空，默认值 `false` | 这是否是一个全天事件 |
| rrule | Text | 可空 | 用于重复发生的 iCalendar RRULE |
| color | Text | 可空 | 每个事件颜色覆盖 |
| location | Text | 可空 | 事件位置 |
| data | JSON | 可空 | 可扩展的数据负载 |
| meta | JSON | 可空 | 可选元数据（例如 `automation_id`） |
| is_cancelled | Boolean | 非空，默认值 `false` | 软取消标志 |
| alert_at | BigInteger | 可空 | 事件提醒应发送的时间（纳秒），发送后或没有提醒时为空 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |

键和索引：索引 `ix_calendar_event_calendar` 位于 (calendar_id, start_at)；索引 `ix_calendar_event_user_date` 位于 (user_id, start_at)；索引 `ix_calendar_event_alert_at` 位于 (alert_at)。

关于 calendar_event 表的说明：

- 重复事件存储 `rrule` 字符串，并在查询时展开为各个实例（服务器端使用 Python 展开，依靠 `dateutil` 实现）。展开过程采用用户的时区，以便每个实例即使跨越夏令时调整，也保持所存储 `start_at` 的本地时刻。账号没有可用时区时会使用服务器时区。
- 取消的事件（`is_cancelled = True`）被排除在范围查询之外，但保留在数据库中。

模型：`backend/open_webui/models/calendar.py`

### calendar_event_attendee {#calendar\_event\_attendee}

跟踪参与者对共享日历事件的 RSVP 状态。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| event_id | Text | 非空 | 对日历事件的引用 |
| user_id | Text | 非空 | 被邀请参加事件的用户 |
| status | Text | 非空，默认值 `'pending'` | RSVP 状态：`pending`（待定）、`accepted`（已接受）、`declined`（已拒绝）、`tentative`（暂定） |
| meta | JSON | 可空 | 可选元数据 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |

键和索引：唯一约束 (event_id, user_id)；索引 `ix_calendar_event_attendee_user` 位于 (user_id, status)。

关于 calendar_event_attendee 表的说明：

- 当使用新参与者列表更新事件时，将批量替换参与者。
- 删除事件会级联删除所有参与者记录。

模型：`backend/open_webui/models/calendar.py`

### channel 表 {#channel}

管理聊天频道及其配置。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 可空 | 频道的拥有者/创建者 |
| type | Text | 可空 | 频道类型 |
| name | Text | 可空 | 频道名称 |
| description | Text | 可空 | 频道描述 |
| is_private | Boolean | 可空 | `group` 类型频道的私有标志 |
| data | JSON | 可空 | 灵活的数据存储 |
| meta | JSON | 可空 | 频道元数据 |
| created_at | BigInteger | 可空 | 创建时间戳（纳秒） |
| updated_at | BigInteger | 可空 | 最后更新时间戳（纳秒） |
| updated_by | Text | 可空 | 最后更新该频道的用户 |
| archived_at | BigInteger | 可空 | 归档时间戳（纳秒） |
| archived_by | Text | 可空 | 归档该频道的用户 |
| deleted_at | BigInteger | 可空 | 删除时间戳（纳秒） |
| deleted_by | Text | 可空 | 删除该频道的用户 |

关于 channel 表的说明：

- 使用 UUID 作为主键
- 频道名称不区分大小写（以小写存储）
- 频道列表和成员查询只返回 `archived_at` 与 `deleted_at` 均为 null 的行，因此该表结构是为归档和软删除设计的。
- 没有任何代码路径会写入 `archived_at`、`archived_by`、`deleted_at`、`deleted_by` 或 `updated_by`。删除频道会直接移除该行，因此已删除的频道不会留下任何内容供 `deleted_at` 过滤器排除。任何直接查询该表的人都会发现这五列在每一行都是 null。
- 频道访问权限通过 `access_grant` 表中的 `resource_type = 'channel'` 管理。

模型：`backend/open_webui/models/channels.py`

### channel_file {#channel\_file}

将文件与频道和消息关联。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 非空 | 关联关系的所有者 |
| channel_id | Text | 非空，外键 `channel.id`，删除时级联 | 对频道的引用 |
| message_id | Text | 可空，外键 `message.id`，删除时级联 | 对关联消息的引用 |
| file_id | Text | 非空，外键 `file.id`，删除时级联 | 文件引用 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |

键和索引：唯一约束 (channel_id, file_id)。

关于 channel_file 表的说明：

- 三个外键都采用 CASCADE 删除，其中包括 `message_id`：删除消息会同时删除此处的行，删除频道或文件亦然
- 在 `channel_id`、`file_id` 和 `user_id` 上建有索引，以提高查询性能

模型：`backend/open_webui/models/channels.py`

### channel_member {#channel\_member}

跟踪用户在频道中的成员资格和权限。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 频道成员资格的唯一标识符 |
| channel_id | Text | 非空 | 对频道的引用 |
| user_id | Text | 可空 | 用户引用 |
| app_id | Text | 可空 | 对 App 的引用，用于 App 成员身份 |
| role | Text | 可空 | 成员在频道中的角色 |
| status | Text | 可空 | 成员状态：`joined` 或 `left` |
| is_active | Boolean | 非空，默认值 `true` | 该成员身份是否有效 |
| is_channel_muted | Boolean | 非空，默认值 `false` | 按成员设置的静音标志 |
| is_channel_pinned | Boolean | 非空，默认值 `false` | 按成员设置的置顶标志 |
| data | JSON | 可空 | 可扩展的数据负载 |
| meta | JSON | 可空 | 可选元数据 |
| invited_at | BigInteger | 可空 | 邀请时间戳（纳秒） |
| invited_by | Text | 可空 | 添加该成员的用户 |
| joined_at | BigInteger | 可空 | 加入时间戳（纳秒） |
| left_at | BigInteger | 可空 | 离开时间戳（纳秒） |
| last_read_at | BigInteger | 可空 | 最后阅读时间戳，决定未读状态 |
| created_at | BigInteger | 可空 | 创建成员资格的时间戳 |
| updated_at | BigInteger | 可空 | 最后更新时间戳（纳秒） |

键和索引：唯一约束 (channel_id, app_id)。

关于 channel_member 表的说明：

- 成员关系创建时 `status` 写入 `joined`。离开频道会写入 `left`，将 `is_active` 置为 false 并记录 `left_at`。该行会保留。
- `is_active` 是频道列表和成员列表所依据的过滤标志，因此已离开的成员关系会从这些结果中消失，但仍留在表中。它也会由 `POST /api/v1/channels/{id}/members/active` 写入。
- 成员关系创建时会记录 `last_read_at`，用户阅读频道时通过 socket 连接更新。
- `role` 仅在一处读取，用于检查成员是否为 `manager`。没有代码写入 `manager`。用户成员记录的 `role` 为空，应用成员记录的值为 `member`，因此该检查永远不会匹配。查看和创建频道 Webhook 等仅限管理者的操作会继续检查另外两种身份：频道自身的 `user_id` 或实例管理员。
- `is_channel_muted` 保存成员的[**仅提及**](/features/channels#muting-a-channel)设置，由 `POST /api/v1/channels/{id}/members/mute` 写入。将成员从未打开过的标准频道设为静音时，会为其创建成员记录。该值为 true 时，频道通知 Webhook 仅在消息提及该成员时才会通知。
- 数据库中的 `joined_at` 采用 NOT NULL 约束，SQLAlchemy 模型未声明此约束。实际以数据库约束为准。
- 从频道移除应用或卸载应用时，系统会将 `is_active` 设为 false，并记录 `left_at`。`status` 仍为 `joined`。重新添加应用时会重新启用同一行。
- 检查约束要求每行必须且只能设置两者之一，且（`channel_id`、`app_id`）的组合必须唯一。
- 删除用户账号时会保留其 `channel_member` 记录。成员列表会跳过对应用户已不存在的记录。

模型：`backend/open_webui/models/channels.py`

### channel_webhook {#channel\_webhook}

存储各频道用于免验证发布的传入 Webhook。传入 Webhook 可在没有已登录用户的情况下向一个频道发布消息。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| channel_id | Text | 非空 | webhook 发布到的频道 |
| user_id | Text | 非空 | 创建该 webhook 的用户 |
| name | Text | 非空 | 显示在其消息上的名称 |
| profile_image_url | Text | 可空 | 显示在其消息上的头像 |
| token | Text | 非空 | 用于授权发布的密钥 |
| last_used_at | BigInteger | 可空 | 最后一次发布的时间戳 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |

关于 channel_webhook 表的说明：

- 删除频道会级联删除其 webhook。
- `token` 是 URL 安全的随机令牌，包含 32 字节熵，使用 `secrets.token_urlsafe(32)` 生成，以明文存储并出现在请求路径中。`POST /api/v1/channels/webhooks/{webhook_id}/{token}` 无需单独进行用户身份验证，而是用 `id` 与 `token` 这一对值到表中匹配，因此任何持有这对值的人都可以向该频道发布消息。
- 每次成功发布的请求都会记录 `last_used_at`。
- 列出和创建 Webhook 的调用方必须是实例管理员或频道创建者。请参阅 `role` 的说明（见[频道成员表](#channel_member)），了解为何检查中基于成员资格的管理者分支永远不会匹配。
- Webhook 的 `id` 存在所发布消息的 `meta.webhook` 中，界面会将消息显示为由 **Webhook** 发布。

模型：`backend/open_webui/models/channels.py`

### chat 表 {#chat}

存储对话会话及其元数据。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String | 主键 | 唯一标识符（UUID） |
| user_id | String | 可空，有索引 | 聊天的拥有者 |
| title | Text | 可空 | 聊天标题 |
| chat | JSON | 可空 | 聊天设置，例如模型和参数。消息保存在 `chat_message` 中 |
| created_at | BigInteger | 可空，有索引 | 创建时间戳 |
| updated_at | BigInteger | 可空，有索引 | 最后更新时间戳 |
| share_id | Text | 可空，唯一 | 共享标识符 |
| archived | Boolean | 可空，默认值 `false` | 归档状态 |
| pinned | Boolean | 可空，默认值 `false` | 置顶状态 |
| meta | JSON | 可空，默认值 `'{}'` | 元数据 |
| variables | JSON | 可空 | 为模型聊天变量填入的值 |
| folder_id | Text | 可空 | 父文件夹 ID |
| task_id | Text | 可空 | 启动此对话的任务（如有） |
| todos | JSON | 可空 | 代理工作流使用的聊天级任务/待办事项列表 |
| summary | Text | 可空 | 可选的聊天摘要文本 |
| current_message_id | Text | 可空 | 对话历史中的当前消息（活动分支的叶节点） |
| last_read_at | BigInteger | 可空 | 用于未读指示器的最后阅读时间戳 |
| timer_at | BigInteger | 可空 | 到期时间（纳秒），仅在定时聊天等待被领取时设置 |

键和索引：索引 `folder_id_idx` 位于 (folder_id)；索引 `ix_chat_task_id` 位于 (task_id)；索引 `user_id_pinned_idx` 位于 (user_id, pinned)；索引 `user_id_archived_idx` 位于 (user_id, archived)；索引 `updated_at_user_id_idx` 位于 (updated_at, user_id)；索引 `folder_id_user_id_idx` 位于 (folder_id, user_id)；索引 `user_id_updated_at_id_idx` 位于 (user_id, updated_at DESC, id)；部分索引 `timer_at_idx` 位于 (timer_at)；部分索引 `user_id_timer_at_idx` 位于 (user_id, timer_at)；索引 `user_id_folder_unread_idx` 位于 (user_id, folder_id, archived, updated_at, last_read_at, id)。

关于 chat 表的说明：

- `last_read_at` 由侧边栏未读状态逻辑使用（与 `updated_at` 比较）。
- 当聊天具有活动的分享链接时，`share_id` 引用 `shared_chat.id` 令牌。
- `current_message_id` 记录对话的当前消息，即活动分支的叶节点，新的回复从该消息继续。上下文压缩和上下文用量计算会读取此值，仅处理活动分支。
- `variables` 将用户填入的[对话变量](/features/models/system-prompts-and-parameters#chat-variables)值存为按变量名索引的平面映射。这些变量由模型的系统提示词声明。只有对话所有者派生或克隆对话时才会复制映射，其他用户创建的副本使用空映射。临时对话只在请求中保留变量值，不写入数据库。

模型：`backend/open_webui/models/chats.py`

### chat_file {#chat\_file}

将文件与对话和消息关联。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 非空 | 与该文件关联的用户 |
| chat_id | Text | 非空，外键 `chat.id`，删除时级联 | 聊天引用 |
| message_id | Text | 可空 | 对关联消息的引用 |
| file_id | Text | 非空，外键 `file.id`，删除时级联 | 文件引用 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |

键和索引：唯一约束 (chat_id, file_id)。

关于 chat_file 表的说明：

- 外键关系使用 CASCADE 级联删除
- 在 `chat_id`、`file_id`、`message_id` 和 `user_id` 上建有索引，以提高查询性能

模型：`backend/open_webui/models/chats.py`

### chat_message {#chat\_message}

按消息规范化存储对话内容。`chat_message` 表保存所有对话的消息，每条消息一行。频道[消息表](#message)则单独保存频道和话题消息。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| chat_id | Text | 非空，有索引，外键 `chat.id`，删除时级联 | 父级聊天 |
| user_id | Text | 可空，有索引 | 消息作者 |
| role | Text | 非空 | 消息角色：`user`、`assistant` 或 `system` |
| parent_id | Text | 可空 | 父消息 ID（用于分支对话） |
| content | JSON | 可空 | 消息内容（字符串或内容块列表） |
| output | JSON | 可空 | 生成的输出载荷 |
| model_id | Text | 可空，有索引 | 生成该消息的模型 |
| files | JSON | 可空 | 附加文件 |
| sources | JSON | 可空 | 检索/引用来源 |
| embeds | JSON | 可空 | 嵌入的工件 |
| meta | JSON | 可空 | 消息元数据；标记内部的子代理消息和定时消息 |
| done | Boolean | 可空 | 生成是否完成 |
| status_history | JSON | 可空 | 生成期间的流式状态更新 |
| error | JSON | 可空 | 生成失败时的错误载荷 |
| usage | JSON | 可空 | Token/使用统计 |
| context_summary | Text | 可空 | 每条消息的上下文摘要 |
| data | JSON | 可空 | 没有专用列的其他消息字段 |
| created_at | BigInteger | 可空，有索引 | 创建时间戳 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |

键和索引：索引 `chat_message_chat_parent_idx` 位于 (chat_id, parent_id)；索引 `chat_message_model_created_idx` 位于 (model_id, created_at)；索引 `chat_message_user_created_idx` 位于 (user_id, created_at)；索引 `chat_message_chat_role_done_idx` 位于 (chat_id, role, done)。

关于 chat_message 表的说明：

- 删除对话会级联删除其消息（`chat_id` 外键带有 `ON DELETE CASCADE`）。
- `context_summary` 保存消息上下文的摘要。
- `meta` 保存各条消息的元数据，并标识 Open WebUI 代表用户插入的消息，例如[子智能体](/features/chat/agent-tools#sub-agents)的结果或触发的[定时器](/features/chat/agent-tools#timers)。界面可据此区分这些消息和用户手动输入的消息。
- [对话搜索](/features/chat/)匹配 `chat_message.content` 的文本和对话标题。

模型：`backend/open_webui/models/chat_messages.py`

### chat_view_state {#chat\_view\_state}

存储各用户为对话保存的标签页布局。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| user_id | Text | 主键 | 视图所属用户 |
| chat_id | Text | 主键，有索引 | 该视图所属的聊天 |
| state | JSON | 非空 | 打开的标签页、分屏布局和选定的终端 |
| updated_at | BigInteger | 非空 | 最后更新时间戳（秒） |

关于 chat_view_state 表的说明：

- 它保存用户在某个聊天中打开过的标签页，因此在任何设备上重新打开该聊天时都会恢复。`GET` 与 `POST /api/v1/chats/{id}/view` 会为任何有权读取该聊天的用户读取和保存它。
- 每条记录只有其所属用户可见，共享对话也一样。端点仅可读写已登录用户自己的记录。保存的视图大小限制为 1 MiB。
- 删除聊天会删除其相关行，删除用户会删除该用户的行。

模型：`backend/open_webui/models/chat_views.py`

### comment 表 {#comment}

存储工作空间条目、笔记和对话中的评论和回复。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 可空 | 作者；评论被删除后置空 |
| resource_type | Text | 非空 | 被评论对象的类型：`model`、`knowledge`、`prompt`、`skill`、`tool`、`note` 或 `chat` |
| resource_id | Text | 非空 | 被评论对象的 ID |
| parent_id | Text | 可空 | 所属线程的顶层评论。对于顶层评论，此字段为空 |
| reply_to_id | Text | 可空 | 此回复所答复的评论 |
| content | Text | 非空 | 评论文本 |
| target_type | Text | 可空 | 评论所指向对象的部分：`note_page` 或 `chat_message` |
| target_id | Text | 可空 | 该部分的 ID |
| meta | JSON | 可空 | 评论在所选文本上的引用范围（`anchor`） |
| created_at | BigInteger | 非空 | 创建时间戳（纳秒） |
| updated_at | BigInteger | 非空 | 最后更新时间戳（纳秒） |
| deleted_at | BigInteger | 可空 | 删除时间戳（纳秒） |

键和索引：索引 `ix_comment_resource` 位于 (resource_type, resource_id, parent_id, created_at, id)；索引 `ix_comment_parent` 位于 (parent_id, created_at, id)；索引 `ix_comment_target` 位于 (resource_type, resource_id, target_type, target_id)。

关于 comment 表的说明：

- 删除评论后仍保留记录，以保留话题和引用回复。`content` 会清空，`user_id` 和 `meta` 会清除，并会设置 `deleted_at`。
- 删除被评论的对象会同时删除其评论及其反应。

模型：`backend/open_webui/models/comments.py`

### comment_reaction {#comment\_reaction}

记录对评论的表情回应。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 非空 | 作出反应的用户 |
| comment_id | Text | 非空，有索引 | 评论的引用 |
| name | Text | 非空 | 反应（表情）名称 |
| created_at | BigInteger | 非空 | 创建时间戳 |

键和索引：唯一约束 (comment_id, user_id, name)。

关于 comment_reaction 表的说明：

- 每个用户针对一条评论只能添加一次同样的回应。

模型：`backend/open_webui/models/comments.py`

### config 表 {#config}

保存系统级配置。config 表**按键**存储。每项设置各占一行，键为点分路径。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| key | Text | 主键 | 点号表示法的配置键（例如 `audio.stt.engine`） |
| value | JSON | 非空 | 此键的存储值 |
| updated_at | BigInteger | 可空 | 最后更新时间戳（Unix 纪元时间） |

关于 config 表的说明：

- 旧表保留为 **`config_old`**，运行时不使用。
- 读写通过各个键进行，这避免了每次更改时重写整个配置 blob。

模型：`backend/open_webui/models/config.py`

### feedback 表 {#feedback}

记录用户反馈和评分。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 可空 | 提供反馈的用户 |
| version | BigInteger | 可空，默认值 `0` | 反馈版本号 |
| type | Text | 可空 | 反馈类型 |
| data | JSON | 可空 | 包括评分在内的反馈数据 |
| meta | JSON | 可空 | 元数据（chat_id 等） |
| snapshot | JSON | 可空 | 关联的聊天快照 |
| created_at | BigInteger | 可空 | 创建时间戳 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |

模型：`backend/open_webui/models/feedbacks.py`

### file 表 {#file}

管理上传的文件及其元数据。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String | 主键 | 唯一标识符 |
| user_id | String | 可空，有索引 | 文件的所有者 |
| hash | Text | 可空 | 文件哈希/校验和 |
| filename | Text | 可空 | 文件名称 |
| path | Text | 可空 | 文件系统路径 |
| data | JSON | 可空 | 文件相关数据 |
| meta | JSON | 可空 | 文件元数据 |
| created_at | BigInteger | 可空，有索引 | 创建时间戳 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |

`meta` 字段的预期结构：

```python
{
    "name": string,          # Optional display name
    "content_type": string,  # MIME type
    "size": integer,         # File size in bytes
    # Additional metadata supported via ConfigDict(extra="allow")
}
```

- 在 PostgreSQL 中，部分索引 `file_pending_knowledge_idx` 覆盖 `data.status` 为 `pending` 或 `processing` 的文件，索引的键取自 `meta.data.knowledge_id` 中的知识库 ID。打开知识库时，可快速查询该索引以查找仍在处理中的文件。SQLite 没有此索引。

模型：`backend/open_webui/models/files.py`

### folder 表 {#folder}

以层级结构组织文件和内容。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| parent_id | Text | 可空 | 用于分层结构的父文件夹 ID |
| user_id | Text | 可空 | 文件夹的所有者 |
| name | Text | 可空 | 文件夹名称 |
| items | JSON | 可空 | 文件夹内容 |
| meta | JSON | 可空 | 文件夹元数据 |
| data | JSON | 可空 | 额外的文件夹数据 |
| is_expanded | Boolean | 可空，默认值 `false` | UI 展开状态 |
| task_counter | BigInteger | 非空，默认值 `'0'` | 此文件夹最近分配的任务编号，下一个任务使用后续编号 |
| created_at | BigInteger | 可空 | 创建时间戳 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |

关于 folder 表的说明：

- 主键是复合键 (`id`, `user_id`)
- 文件夹可以嵌套（`parent_id` 引用）
- 根文件夹的 `parent_id` 为 null
- 在同一父级文件夹内，文件夹名称必须唯一

模型：`backend/open_webui/models/folders.py`

### folder_view_state {#folder\_view\_state}

存储各用户为文件夹保存的标签页布局。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| user_id | Text | 主键 | 视图所属用户 |
| folder_id | Text | 主键，有索引 | 视图所属文件夹 |
| state | JSON | 非空 | 打开的标签页、分屏布局和选定的终端 |
| revision | BigInteger | 非空 | 保存计数。拒绝基于过时修订版的保存 |
| updated_at | BigInteger | 非空 | 最后更新时间戳（秒） |

关于 folder_view_state 表的说明：

- 保存用户在文件夹中打开的标签页，以便在任何设备上重新打开文件夹时恢复它们。即使是共享文件夹，每行也仅对对应用户可见。
- 删除文件夹会删除该文件夹的所有记录，删除用户会删除该用户的所有记录。

模型：`backend/open_webui/models/folder_views.py`

### function 表 {#function}

存储自定义函数及其配置。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String | 主键 | 唯一标识符 |
| version_id | Text | 可空 | 生产版本（`function_history.id`） |
| user_id | String | 可空，有索引 | 函数的所有者 |
| name | Text | 非空 | 函数名称 |
| type | Text | 非空 | 函数类型 |
| content | Text | 可空 | 函数内容/代码 |
| meta | JSON (text) | 可空 | 函数元数据 |
| valves | JSON (text) | 可空 | 函数控制设置 |
| is_active | Boolean | 可空，默认值 `false` | 函数激活状态 |
| is_global | Boolean | 可空 | 全局可用性标志 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |
| created_at | BigInteger | 可空 | 创建时间戳 |

键和索引：索引 `is_global_idx` 位于 (is_global)。

关于 function 表的说明：

- `type` 只能是：`pipe`、`filter`、`action`、`event`。类型会根据函数源代码中的顶层类名自动检测。

模型：`backend/open_webui/models/functions.py`

### function_history {#function\_history}

已保存的函数源代码和元数据版本。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| function_id | Text | 非空，有索引 | 该版本所属的函数 |
| parent_id | Text | 可空 | 保存此版本时所基于的版本 |
| snapshot | JSON | 非空 | 保存的名称、源代码和元数据 |
| user_id | Text | 非空 | 保存该版本的用户 |
| commit_message | Text | 可空 | 保存时填写的描述 |
| created_at | BigInteger | 非空 | 创建时间戳 |

关于 function history 表的注意事项：

- 快照保存名称、源代码，以及 `meta` 中的描述和翻译。Valves、启用/全局开关以及检测到的类型仍保留在 `function` 行上。

模型：`backend/open_webui/models/function_history.py`

### group 表 {#group}

管理用户群组及其权限。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| parent_group_id | Text | 可空，有索引，外键 `group.id`，删除时置空 | [嵌套用户组](/features/authentication-access/rbac/groups#nested-groups)的父用户组，顶层用户组为 `NULL` |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 可空 | 群组所有者/创建者 |
| name | Text | 可空 | 群组名称 |
| description | Text | 可空 | 群组描述 |
| data | JSON | 可空 | 额外的群组数据 |
| meta | JSON | 可空 | 群组元数据 |
| permissions | JSON | 可空 | 权限配置 |
| created_at | BigInteger | 可空 | 创建时间戳 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |

关于 group 表的说明：

- 群组成员继承所有上级群组的权限和访问授权
- 删除一个用户组会把它的子组上移到它自己的父组，并删除其成员关系和访问授权
- `data.config.default_models` 以模型 ID 列表的形式保存该用户组的[默认模型](/features/authentication-access/rbac/groups#default-models-per-group)，`data.config.share` 保存 **谁可以共享到此用户组** 设置

模型：`backend/open_webui/models/groups.py`

### group_member {#group\_member}

跟踪用户在群组中的成员资格。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| group_id | Text | 非空，外键 `group.id`，删除时级联 | 引用该组 |
| user_id | Text | 非空 | 用户引用 |
| created_at | BigInteger | 可空 | 创建时间戳 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |

键和索引：索引 `ix_group_member_user_id_group_id` 位于 (user_id, group_id)。

关于 group_member 表的说明：

- 在 (`group_id`, `user_id`) 上有唯一约束以防止重复成员关系，它同时也服务于从用户组出发的查询
- 到 group 和 user 表的外键关系采用 CASCADE 删除

模型：`backend/open_webui/models/groups.py`

### knowledge 表 {#knowledge}

存储知识库条目及相关信息。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 可空 | 知识库所有者 |
| name | Text | 可空 | 知识库名称 |
| description | Text | 可空 | 知识库描述 |
| meta | JSON | 可空 | 额外的元数据 |
| created_at | BigInteger | 可空 | 创建时间戳 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |

模型：`backend/open_webui/models/knowledge.py`

### knowledge_directory {#knowledge\_directory}

用于在知识库中组织文件的可嵌套文件夹。`directory_id` 列（位于[知识库文件表](#knowledge_file)）将文件与这些文件夹关联。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| knowledge_id | Text | 非空，外键 `knowledge.id`，删除时级联 | 所属的知识库 |
| parent_id | Text | 可空，外键 `knowledge_directory.id`，删除时级联 | 用于实现嵌套的父目录 |
| name | Text | 非空 | 目录名称 |
| user_id | Text | 非空 | 创建该目录的用户 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |

键和索引：唯一约束 (knowledge_id, parent_id, name)；索引 `ix_knowledge_directory_knowledge_id` 位于 (knowledge_id)；索引 `ix_knowledge_directory_parent_id` 位于 (parent_id)。

关于 knowledge_directory 表的说明：

- 目录通过自引用的 `parent_id` 嵌套。根目录的 `parent_id` 为 null。
- 同一知识库中，同级目录的名称必须唯一。
- 删除知识库会级联删除其目录。删除目录会级联删除嵌套在其中的目录。

模型：`backend/open_webui/models/knowledge.py`

### knowledge_file {#knowledge\_file}

将文件与知识库关联。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| knowledge_id | Text | 非空，外键 `knowledge.id`，删除时级联 | 引用知识库 |
| file_id | Text | 非空，外键 `file.id`，删除时级联 | 文件引用 |
| directory_id | Text | 可空，外键 `knowledge_directory.id`，删除时置空 | 存放该文件的目录 |
| user_id | Text | 非空 | 关联关系的所有者 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |

键和索引：唯一约束 (knowledge_id, file_id)；索引 `ix_knowledge_file_directory_id` 位于 (directory_id)。

关于 knowledge_file 表的说明：

- 外键关系使用 CASCADE 级联删除
- 在 `knowledge_id`、`file_id` 和 `user_id` 上建有索引，以提高查询性能
- `directory_id` 是此处唯一在删除时置空的外键，其他外键使用级联删除。删除目录时保留其中的文件，并将其 `directory_id` 置空，把文件移至所属知识库的根目录。

资源（模型、知识库、工具、提示词、笔记、文件、频道）的访问控制由 `access_grant` 表管理。每条授权记录指定一个资源、一个授权主体（用户或群组）和一个权限级别（读取或写入）。详情请参阅上文的[访问授权表](#access_grant)。

模型：`backend/open_webui/models/knowledge.py`

### memory 表 {#memory}

保存对话历史和上下文记忆。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String | 主键 | 唯一标识符（UUID） |
| user_id | String | 可空，有索引 | 记忆所有者 |
| type | String | 可空，有索引，默认值 `'context'` | 记忆类型：`user` 或 `context` |
| path | Text | 可空 | 可选路径，用于将记忆组织成层级结构 |
| folder_id | Text | 可空 | 记忆所属的文件夹，空值表示适用于所有对话 |
| content | Text | 可空 | 记忆内容 |
| meta | JSON | 可空 | 可选元数据 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |
| created_at | BigInteger | 可空 | 创建时间戳 |

键和索引：索引 `ix_memory_id_user_id` 位于 (id, user_id)；索引 `ix_memory_user_id_folder_id` 位于 (user_id, folder_id)。

关于 memory 表的说明：

- `type` 区分 `user` 记忆（用户明确整理的事实）与 `context` 记忆（从对话中习得）。该列建立了索引，支持按类型查找。
- `path` 和 `meta` 为扩展后的内置记忆工具提供支持，让模型可以按路径组织记忆并附加结构化元数据。
- `ix_memory_user_id_folder_id` 索引（位于 `(user_id, folder_id)` 上）可加速查找文件夹内的记忆。`folder_id` 不是外键。删除文件夹会删除带有该文件夹 ID 的记忆。

模型：`backend/open_webui/models/memories.py`

### message 表 {#message}

存储单条聊天消息及其内容。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 可空 | 消息作者 |
| app_id | Text | 可空 | 发布该消息的 App |
| channel_id | Text | 可空 | 关联频道 |
| reply_to_id | Text | 可空 | 该消息在回复中引用的消息 |
| parent_id | Text | 可空，有索引 | 线程回复所属的根消息 |
| is_pinned | Boolean | 非空，默认值 `false` | 该消息在其频道中是否被置顶 |
| pinned_at | BigInteger | 可空 | 置顶时间戳（纳秒） |
| pinned_by | Text | 可空 | 置顶该消息的用户 |
| content | Text | 可空 | 消息内容 |
| data | JSON | 可空 | 额外的消息数据 |
| meta | JSON | 可空 | 消息元数据 |
| created_at | BigInteger | 可空 | 创建时间戳（纳秒） |
| updated_at | BigInteger | 可空 | 最后更新时间戳（纳秒） |

键和索引：索引 `ix_message_channel_parent_created` 位于 (channel_id, parent_id, created_at)。

关于 message 表的说明：

- 在（`channel_id`、`parent_id`、`created_at`）以及 `parent_id`（`ix_message_channel_parent_created`、`ix_message_parent_id`）上建有索引，用于加载频道消息列表和话题。
- `parent_id` 和 `reply_to_id` 用途不同。`parent_id` 指向话题的根消息。频道消息列表选择 `parent_id` 为空的记录，读取话题则选择 `parent_id` 指向根消息的记录。`reply_to_id` 指向回复引用的一条消息，提供回复内容时会查询并附上被引用的消息。
- `is_pinned`、`pinned_at` 和 `pinned_by` 由 `POST /api/v1/channels/{id}/messages/{message_id}/pin` 一并写入。取消置顶会把 `pinned_at` 和 `pinned_by` 清回 null。`GET /api/v1/channels/{id}/messages/pinned` 负责读取它们。
- 应用发布的消息带有该应用的 `app_id`，`user_id` 为空。其按钮和卡片保存于 `data` 的 `app` 中（`actions` 和 `embeds`）。
- `meta` 为通过[频道 Webhook](#channel_webhook)发布的消息保存 Webhook 身份，键为 `webhook`。这些消息因此可以显示 Webhook 的名称和图片。模型回复在此处保存模型 ID 和名称，并在回复完成后保存 `done`。自动化发布的两条消息都带有它的 `automation_id`。Open WebUI 自行写入 `meta`，发布或编辑消息的请求中附带的 `meta` 会被忽略。

模型：`backend/open_webui/models/messages.py`

### message_reaction {#message\_reaction}

记录用户对消息的回应（表情或回复）。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 可空 | 作出反应的用户 |
| message_id | Text | 可空，有索引 | 关联消息 |
| name | Text | 可空 | 反应名称/表情符号 |
| created_at | BigInteger | 可空 | 回应时间戳 |

关于 message_reaction 表的说明：

- `user_id`、`message_id` 和 `name` 在数据库中有 NOT NULL 约束，SQLAlchemy 模型未声明这一约束。实际以数据库约束为准。

模型：`backend/open_webui/models/messages.py`

### model 表 {#model}

管理 AI 模型的配置和设置。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 模型标识符 |
| user_id | Text | 可空 | 模型所有者 |
| base_model_id | Text | 可空 | 父模型引用 |
| name | Text | 可空 | 显示名称 |
| params | JSON (text) | 可空 | 模型参数 |
| meta | JSON (text) | 可空 | 模型元数据 |
| version_id | Text | 可空 | 生产版本（`model_history.id`） |
| is_active | Boolean | 可空，默认值 `true` | 启用状态 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |
| created_at | BigInteger | 可空 | 创建时间戳 |

模型：`backend/open_webui/models/models.py`

### model_history {#model\_history}

已保存的工作空间模型配置版本。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| model_id | Text | 非空，有索引 | 该版本所属的模型 |
| parent_id | Text | 可空 | 保存此版本时所基于的版本 |
| snapshot | JSON | 非空 | 保存的名称、基础模型、参数和元数据 |
| user_id | Text | 非空 | 保存该版本的用户 |
| commit_message | Text | 可空 | 保存时填写的描述 |
| created_at | BigInteger | 非空 | 创建时间戳 |

关于 model history 表的注意事项：

- 快照保存 `name`、`base_model_id`、`params` 和 `meta`。隐藏标志、启用开关和访问授权仍保留在实时模型上。

模型：`backend/open_webui/models/model_history.py`

### note 表 {#note}

存储用户创建的笔记和注释。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符 |
| user_id | Text | 可空 | 笔记的所有者 |
| title | Text | 可空 | 笔记标题 |
| data | JSON | 可空 | 笔记内容与数据 |
| meta | JSON | 可空 | 笔记元数据 |
| folder_id | Text | 可空 | 父文件夹 ID |
| created_at | BigInteger | 可空 | 创建时间戳 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |

键和索引：索引 `ix_note_folder_id` 位于 (folder_id)。

笔记正文位于 `data` 的 `content.md` 中，采用 markdown 文本格式。由于模型可向笔记工具传入结构化数据，部分记录的该键保存的是对象或数组。Open WebUI 将此内容显示为围栏式 `json` 代码块，并在下次保存笔记时重写该行。

置顶状态存储在[置顶笔记表](#pinned_note)中。API 每次处理请求时都会连接调用用户的记录，以展示 `is_pinned`。

模型：`backend/open_webui/models/notes.py`

### notification 表 {#notification}

存储各用户的收件箱通知。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 非空 | 接收者 |
| event_type | Text | 非空 | 通知类型，例如 `comment.replied`、`channel.mentioned`、`calendar.alert_triggered`、`automation.run_failed` 或 `system.announcement` |
| event_key | Text | 非空 | 引发该通知的事件的标识 |
| actor_type | Text | 非空 | `user` 或 `system` |
| actor_id | Text | 可空 | 引发通知的用户；`system` 时为空 |
| resource_type | Text | 可空 | 其所属条目的类型 |
| resource_id | Text | 可空 | 该条目的 ID |
| object_type | Text | 可空 | 具体对象的类型，例如 `comment` |
| object_id | Text | 可空 | 该对象的 ID |
| data | JSON | 非空 | 在收件箱中显示的事件详情 |
| seen_at | BigInteger | 可空 | 用户在收件箱中看到它的时间（纳秒） |
| read_at | BigInteger | 可空 | 用户阅读它的时间（纳秒） |
| created_at | BigInteger | 非空 | 创建时间戳（纳秒） |
| updated_at | BigInteger | 非空 | 最后更新时间戳（纳秒） |

键和索引：唯一约束 (user_id, event_key)；索引 `ix_notification_user_created` 位于 (user_id, created_at, id)；部分索引 `ix_notification_unseen` 位于 (user_id, created_at, id)；索引 `ix_notification_resource` 位于 (resource_type, resource_id)；索引 `ix_notification_object` 位于 (object_type, object_id)。

关于 notification 表的说明：

- 在 (`user_id`, `event_key`) 上有唯一约束，因此同一事件只会通知用户一次。
- `resource_type` 与 `resource_id` 要么都设置，要么都为空；`object_type` 与 `object_id` 同理。
- 只有在通知设置开启时才会创建行。
- 在 (`user_id`, `created_at`, `id`) 上建有索引，仅对尚未在收件箱中查看的通知行使用相同列另建索引，并在 (`resource_type`, `resource_id`) 和 (`object_type`, `object_id`) 上建有索引。

模型：`backend/open_webui/models/notifications.py`

### oauth_session {#oauth\_session}

管理用户的活动 OAuth 会话。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一会话标识符 |
| user_id | Text | 非空 | 关联的用户 |
| provider | Text | 非空 | OAuth 提供商（例如：'google'） |
| token | Text | 非空 | 加密的 OAuth 令牌集 |
| expires_at | BigInteger | 非空 | 令牌到期时间戳 |
| created_at | BigInteger | 非空 | 会话创建时间戳 |
| updated_at | BigInteger | 非空 | 会话最后更新时间戳 |

键和索引：索引 `idx_oauth_session_user_id` 位于 (user_id)；索引 `idx_oauth_session_expires_at` 位于 (expires_at)；索引 `idx_oauth_session_user_provider` 位于 (user_id, provider)。

关于 oauth_session 表的说明：

- `user` 表与该表是一对多关系，一个用户可有多个会话。每次登录插入一行，因此同一用户和提供商可以有多条记录。`OAUTH_MAX_SESSIONS_PER_USER`（默认 10）限制用户可为每个提供商保留的会话数。登录时，超出上限的最旧记录按最近登录或令牌刷新时间确定并删除。
- 删除用户会级联删除其会话。
- `token` 以 JSON 保存提供方的令牌集合（访问令牌、ID 令牌和刷新令牌），写入前用 Fernet 静态加密，读取时解密。密钥来自 `OAUTH_SESSION_TOKEN_ENCRYPTION_KEY`，回退到 `WEBUI_SECRET_KEY`。长度不是 44 个字符的密钥会先用 SHA-256 哈希再进行 base64 编码，以满足 Fernet 要求的长度。

模型：`backend/open_webui/models/oauth_sessions.py`

### pinned_note {#pinned\_note}

跟踪各用户置顶的笔记。每行记录一个用户为自己的侧边栏置顶的一条笔记。置顶状态属于用户个人，只影响该用户的侧边栏。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| user_id | Text | 非空 | 置顶笔记的用户 |
| note_id | Text | 非空，外键 `note.id`，删除时级联 | 被置顶的笔记 |
| created_at | BigInteger | 非空 | 置顶创建时间戳（用于排序） |

`UNIQUE(user_id, note_id)` 约束防止同一用户重复置顶同一条笔记。置顶笔记列表按用户分别以 `created_at DESC` 排序，最近置顶的笔记排在最前。删除笔记会级联删除此表中的相关记录。切换置顶状态只写入此表。

模型：`backend/open_webui/models/notes.py`

### prompt 表 {#prompt}

存储 AI 提示词的模板和配置。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| command | String | 可空，唯一，有索引 | 唯一命令标识符 |
| user_id | String | 可空，有索引 | 提示词的所有者 |
| name | Text | 可空 | 提示词的显示名称 |
| content | Text | 可空 | 提示词内容/模板 |
| data | JSON | 可空 | 额外的提示词数据 |
| meta | JSON | 可空 | 提示词元数据 |
| tags | JSON | 可空 | 关联的标签 |
| is_active | Boolean | 可空，默认值 `true` | 启用状态 |
| version_id | Text | 可空 | 当前版本标识符 |
| created_at | BigInteger | 可空 | 创建时间戳 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |

模型：`backend/open_webui/models/prompts.py`

### prompt_history {#prompt\_history}

跟踪提示词的版本历史和快照。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| prompt_id | Text | 非空，有索引 | 引用该提示词 |
| parent_id | Text | 可空 | 引用父版本 |
| snapshot | JSON | 非空 | 提示词版本快照 |
| user_id | Text | 非空 | 创建该版本的用户 |
| commit_message | Text | 可空 | 版本提交信息 |
| created_at | BigInteger | 非空 | 创建时间戳 |

模型：`backend/open_webui/models/prompt_history.py`

### resource_tag {#resource\_tag}

将标签关联到带有该标签的对话和笔记。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| resource_type | Text | 非空 | `chat` 或 `note` |
| resource_id | Text | 非空 | 聊天或笔记的 ID |
| tag_id | Text | 非空 | 规范化标签标识符，与 `tag` 表相同 |
| user_id | Text | 非空 | 聊天或笔记的所有者，也是该标签的所有者 |
| created_at | BigInteger | 非空 | 创建时间戳，用于维持标签顺序 |

键和索引：唯一约束 (resource_type, resource_id, tag_id)；索引 `ix_resource_tag_user_id_tag_id` 位于 (user_id, tag_id)。

关于资源标签表：

- 每个标签只能与同一条对话或笔记关联一次。
- 对话或笔记的标签保存在此表。
- 删除聊天或笔记会移除其在此表中的关联。

模型：`backend/open_webui/models/tags.py`

### shared_chat {#shared\_chat}

存储已共享对话的快照，用于链接分享。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 分享令牌（UUID），用于 `/s/{id}` URLs |
| chat_id | Text | 非空，外键 `chat.id`，删除时级联 | 对原始聊天的引用 |
| user_id | Text | 非空 | 创建分享的用户 |
| title | Text | 可空 | 分享时的聊天标题 |
| chat | JSON | 可空 | 分享时的聊天内容快照 |
| created_at | BigInteger | 可空 | 分享创建时间戳 |
| updated_at | BigInteger | 可空 | 最近一次更新快照的时间戳 |

关于 shared_chat 表的说明：

- 每行都是原始聊天在共享（或最后一次重新共享）时不可变的快照。当用户点击“更新并复制链接”时会更新此快照。
- 删除原始聊天会级联删除共享快照。
- 共享聊天的访问控制通过 `access_grant` 表（`resource_type = 'shared_chat'`）进行管理。

模型：`backend/open_webui/models/shared_chats.py`

### skill 表 {#skill}

存储可重复使用的 markdown 指令集（技能）。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String | 主键 | 唯一标识符（UUID） |
| user_id | String | 可空 | 技能的所有者/创建者 |
| name | Text | 可空，唯一 | 技能的显示名称 |
| description | Text | 可空 | 简短描述（在清单中使用） |
| content | Text | 可空 | 完整 Skill 说明 (Markdown) |
| data | JSON | 可空 | 技能文件：`SKILL.md` 及其辅助文件 |
| version_id | Text | 可空 | 生产版本（`skill_history.id`） |
| meta | JSON | 可空 | 技能元数据 |
| is_active | Boolean | 可空，默认值 `true` | 启用状态 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |
| created_at | BigInteger | 可空 | 创建时间戳 |

关于 skill 表的说明：

- 使用 UUID 作为主键
- 访问控制通过 `access_grant` 表（resource_type 为 `skill`）管理
- `description` 列在隐藏的 `list_available_skills` 结果中。`content` 由内置工具 `view_skill` 按需加载

模型：`backend/open_webui/models/skills.py`

### skill_history {#skill\_history}

已保存的技能版本，包含配套文件。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| skill_id | Text | 非空，有索引 | 该版本所属的技能 |
| parent_id | Text | 可空 | 保存此版本时所基于的版本 |
| snapshot | JSON | 非空 | 保存的技能内容及其文件 |
| user_id | Text | 非空 | 保存该版本的用户 |
| commit_message | Text | 可空 | 保存时填写的描述 |
| created_at | BigInteger | 非空 | 创建时间戳 |

模型：`backend/open_webui/models/skill_history.py`

### tag 表 {#tag}

管理用于内容分类的标签。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String | 可空 | 规范化的标签标识符 |
| name | String | 可空，有索引 | 显示名称 |
| user_id | String | 可空，有索引 | 标签所有者 |
| meta | JSON | 可空 | 标签元数据 |

键和索引：主键 (id, user_id)。

关于 tag 表的说明：

- 每条标签记录属于一位用户，由该用户的聊天和笔记共享。没有聊天或笔记使用标签时，记录会被删除。

模型：`backend/open_webui/models/tags.py`

### task 表 {#task}

存储文件夹内跟踪的任务。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| folder_id | Text | 非空 | 任务所属的文件夹 |
| number | BigInteger | 非空 | 任务编号，在同一文件夹内唯一（来自 `folder.task_counter`） |
| user_id | Text | 非空 | 创建任务的用户 |
| title | Text | 非空 | 任务标题 |
| description | Text | 可空 | 任务描述 |
| status | Text | 非空 | 文件夹中某个状态的 ID |
| priority | Text | 可空 | `urgent`、`high`、`medium` 或 `low`，未设置时为空 |
| assignee_id | Text | 可空 | 任务受派人 |
| due_date | Text | 可空 | ISO 日期字符串格式的截止日期 |
| status_at | BigInteger | 非空 | 进入当前状态的时间 |
| status_durations | JSON | 可空 | 各先前状态的持续秒数，以状态 ID 为键 |
| started_at | BigInteger | 可空 | 任务首次进入已开始状态的时间 |
| completed_at | BigInteger | 可空 | 任务的完成时间 |
| canceled_at | BigInteger | 可空 | 任务的取消时间 |
| data | JSON | 可空 | 灵活的数据存储 |
| meta | JSON | 可空 | 任务元数据 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |

键和索引：唯一约束 (folder_id, number)；索引 `ix_task_assignee_id` 位于 (assignee_id)；索引 `ix_task_user_id` 位于 (user_id)。

关于 task 表的说明：

- 文件夹的状态配置保存在其 `meta.statuses` 中。未定义状态的文件夹使用默认工作流：待安排、待办、进行中、已完成和已取消。
- `folder_id` 和 `assignee_id` 没有外键。从任务发起的对话通过 `chat.task_id` 指回该任务。

模型：`backend/open_webui/models/tasks.py`

### task_history {#task\_history}

记录任务的每次变更，每个变更字段各占一行。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符 |
| task_id | Text | 非空，外键 `task.id`，删除时级联 | 发生变更的任务 |
| user_id | Text | 可空 | 执行变更的用户 |
| field | Text | 非空 | 发生变更的列名 |
| old_value | Text | 可空 | 变更前的值 |
| new_value | Text | 可空 | 变更后的值 |
| old_name | Text | 可空 | 值为 ID（状态、人员或文件夹）时变更前的显示名称 |
| new_name | Text | 可空 | 值为 ID 时变更后的显示名称 |
| created_at | BigInteger | 非空 | 变更发生的时间 |

键和索引：索引 `ix_task_history_task_id_created_at` 位于 (task_id, created_at)。

关于 task_history 表的说明：

- 任务创建者在任务创建后的前三分钟内进行的编辑不会写入历史记录。

模型：`backend/open_webui/models/tasks.py`

### team 表 {#team}

存储团队。团队将参与共同工作的用户组织起来，并支持嵌套。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| parent_id | Text | 可空，有索引，外键 `team.id`，删除时置空 | 上级团队，顶层团队为空。删除上级团队时置空 |
| user_id | Text | 非空 | 创建团队的用户 |
| name | Text | 非空 | 团队名称 |
| identifier | Text | 可空，唯一 | 简短标识，例如 `OWUI`，在所有团队中唯一 |
| description | Text | 可空 | 团队描述 |
| is_private | Boolean | 非空，默认值 `true` | 私有团队仅限受邀加入，公开团队可被找到并加入 |
| permissions | JSON | 可空 | 对于所有者可向成员开放的操作，分别记录所需的最低团队角色 |
| data | JSON | 可空 | 灵活的数据存储 |
| meta | JSON | 可空 | 团队元数据 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |
| archived_at | BigInteger | 可空 | 归档时间戳。团队归档后变为只读，并从团队列表隐藏，直到恢复 |
| archived_by | Text | 可空 | 归档团队的用户 |
| deleted_at | BigInteger | 可空 | 删除时间戳，预留给将来支持的宽限期 |
| deleted_by | Text | 可空 | 删除团队的用户 |

关于 team 表的说明：

- 删除团队会立即移除该行，因此 `deleted_at` 和 `deleted_by` 保持为空。
- 共享给团队的资源访问权限存储在 `access_grant` 表中，以 `principal_type = 'team'` 标识。

模型：`backend/open_webui/models/teams.py`

### team_member {#team\_member}

跟踪用户在团队中的成员资格和角色。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符 |
| team_id | Text | 非空，外键 `team.id`，删除时级联 | 所属团队 |
| user_id | Text | 非空 | 团队成员 |
| role | Text | 非空，默认值 `'member'` | `member` 或 `owner` |
| status | Text | 可空，默认值 `'joined'` | `joined` 或 `invited`。目前每次写入均设为 `joined` |
| invited_at | BigInteger | 可空 | 邀请时间戳 |
| invited_by | Text | 可空 | 发出邀请的用户 |
| created_at | BigInteger | 非空 | 创建时间戳 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |

键和索引：唯一约束 (team_id, user_id)；索引 `ix_team_member_user_id_team_id` 位于 (user_id, team_id)。

关于 team_member 表的说明：

- 状态为 `invited` 的行不参与访问权限或角色判定，也不纳入列表和成员计数。

模型：`backend/open_webui/models/teams.py`

### tool 表 {#tool}

存储系统工具和集成的配置。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String | 主键 | 唯一标识符 |
| version_id | Text | 可空 | 生产版本（`tool_history.id`） |
| user_id | String | 可空，有索引 | 工具所有者 |
| name | Text | 可空 | 工具名称 |
| content | Text | 可空 | 工具内容/代码 |
| specs | JSON (text) | 可空 | 工具规范 |
| meta | JSON (text) | 可空 | 工具元数据 |
| valves | JSON (text) | 可空 | 工具控制设置 |
| is_active | Boolean | 非空，默认值 `true` | 该工具是否已启用 |
| updated_at | BigInteger | 非空 | 最后更新时间戳 |
| created_at | BigInteger | 可空，有索引 | 创建时间戳 |

模型：`backend/open_webui/models/tools.py`

### tool_history {#tool\_history}

已保存的工具源代码和元数据版本。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | Text | 主键 | 唯一标识符（UUID） |
| tool_id | Text | 非空，有索引 | 该版本所属的工具 |
| parent_id | Text | 可空 | 保存此版本时所基于的版本 |
| snapshot | JSON | 非空 | 保存的名称、源代码和元数据 |
| user_id | Text | 非空 | 保存该版本的用户 |
| commit_message | Text | 可空 | 保存时填写的描述 |
| created_at | BigInteger | 非空 | 创建时间戳 |

关于 tool history 表的注意事项：

- 快照保存名称、源代码，以及 `meta` 中的描述和翻译。Valves 和访问授权仍保留在 `tool` 行上。

模型：`backend/open_webui/models/tool_history.py`

### user 表 {#user}

保存用户资料和账号信息。

| 列 | 类型 | 约束 | 说明 |
| --- | --- | --- | --- |
| id | String | 主键 | 唯一标识符 |
| email | String | 可空，唯一 | 用户邮箱 |
| username | String(50) | 可空 | 用户的用户名 |
| role | String | 可空，默认值 `'pending'` | 用户角色 |
| name | String | 非空 | 用户姓名 |
| profile_image_url | Text | 可空 | 头像路径 |
| profile_banner_image_url | Text | 可空 | 个人资料横幅图片路径 |
| bio | Text | 可空 | 用户简介 |
| gender | Text | 可空 | 用户性别 |
| date_of_birth | Date | 可空 | 用户出生日期 |
| timezone | String | 可空 | IANA 时区名称 |
| presence_state | String | 可空 | 在线状态 |
| status_emoji | String | 可空 | 随状态显示的表情 |
| status_message | Text | 可空 | 状态文本 |
| status_expires_at | BigInteger | 可空 | 状态过期时间戳 |
| info | JSON | 可空 | 额外的用户信息 |
| variables | JSON | 可空 | 会被替换进系统提示词的用户变量 |
| settings | JSON | 可空 | 用户首选项 |
| oauth | JSON | 可空 | 身份提供方的用户标识，按提供方键控 |
| scim | JSON | 可空 | SCIM 预配数据 |
| last_active_at | BigInteger | 可空 | 最近活动时间戳 |
| updated_at | BigInteger | 可空 | 最后更新时间戳 |
| created_at | BigInteger | 可空 | 创建时间戳 |

关于 user 表的说明：

- 使用 UUID 作为主键
- 与 `auth` 表是一对一关系（共享 id）
- 与 `oauth_session` 表是一对多关系（通过 `user_id` 外键），每次登录一行
- `email` 不区分大小写且必须唯一。部分唯一索引 `uq_user_email_lower` 在 `lower(email)` 上执行此约束，且仅覆盖 `email` 不为空的行。重复邮箱的处理请参阅[重复的电子邮件地址](/getting-started/advanced-topics/database-migration#duplicate-emails-migration-failure)。
- `variables` 保存用户自己的[用户变量](/features/models/system-prompts-and-parameters#user-variables)，采用以字符串为键和值的平面映射。处理请求时，变量会替换系统提示词中的占位符。该字段不包含在用户 API 响应中，需要通过专用端点读取。
- `oauth` 为每个身份提供商保存一个主体标识，因此同一账号可以同时保存多个提供商的标识。存储的格式为 `{"<provider>": {"sub": "<subject>"}}`。
- API 密钥作为记录存储在[API 密钥表](#api_key)中。
- `timezone` 保存 IANA 时区名称（例如 `Europe/Vienna`），由 `POST /api/v1/auths/update/timezone` 写入。日历重复规则展开、自动化调度和按用户的使用统计都会读取它。未设置或无法识别的值，对日历和自动化回退到服务器时区，对使用统计回退到 UTC。
- `status_emoji`、`status_message` 和 `status_expires_at` 保存用户为自己设置的状态。它们通过 `POST /api/v1/users/user/status/update` 写入，除非 `users.enable_status` 配置键已开启，否则该请求会被拒绝；它们会随登录响应以及频道成员列表一起返回。
- 频道成员列表和套接字会话数据中均会返回 `presence_state`。

`scim` 字段的预期结构：

```python
{
    "<provider>": {
        "external_id": string,  # externalId from the identity provider
    },
    # Multiple providers can be stored simultaneously
    # Example:
    # "microsoft": { "external_id": "abc-123" },
    # "okta": { "external_id": "def-456" }
}
```

**用途**：

- **SCIM 账号关联**：保存各提供商的 `externalId` 值，这些值来自 SCIM 预配。身份提供商（如 Azure AD、Okta）可通过外部标识符匹配用户，无需仅靠邮箱匹配。
- **多提供方支持**：按提供方分键的结构允许单个用户同时从多个身份提供方预配，各自带自己的 `externalId`。
- **OAuth 回退匹配**：按 `externalId` 查找用户时，系统会回退到同一提供商保存在 `oauth` 字段中的主体标识进行匹配，前提是没有找到 `scim` 记录。这样即可关联由 SCIM 预配和由 OAuth 验证的账号。

模型：`backend/open_webui/models/users.py`

{/* END GENERATED */}
