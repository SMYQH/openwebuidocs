---
sidebar_position: 9
title: "数据库迁移"
description: "当 Open WebUI 的自动迁移失败时，手动运行 Alembic 数据库迁移，并从部分完成或失败的迁移中恢复。"
keywords: ["alembic", "migration", "database", "troubleshooting", "sqlite", "postgresql", "docker"]
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

Open WebUI 会在启动时自动迁移数据库，通常无需使用本页。只有在启动日志显示迁移错误、升级后的自动迁移失败、离线维护数据库、在 SQLite 与 PostgreSQL 之间迁移，或开发者要求时，才手动运行迁移。

常见错误及对应的排查位置：

- **`no such table`**：迁移未应用。配置环境（见[下文](#set-required-environment-variables)），然后运行 `alembic upgrade head`。参见[修复「表不存在」错误](#no-such-table-errors)。
- **`table ... already exists`**：先前的某次迁移只完成了一部分。参见[修复「表已存在」错误](#table-already-exists-errors)。
- **跨大版本升级后，每次重试都出现不同的错误**（依次为 `duplicate column`、`already exists` 和 `no such column`）：逐个运行迁移。参见[跨大版本升级后恢复](#multiple-failures-after-a-major-version-jump)。

手动迁移失误可能损坏数据库。务必先创建并验证备份。

## 开始之前 {#before-you-start}

你需要：

- 对当前安装具有 root 或管理员访问权限。
- 知道数据库位置（Docker 中默认为 `/app/backend/data/webui.db`）。
- 完全停止 Open WebUI。服务运行时无法迁移。
- 一份经过验证的备份（见下一步）。
- 能够访问运行 Open WebUI 的容器或 Python 环境。

## 备份数据库 {#step-1-create-and-verify-backup}

<Tabs groupId="database-type">
  <TabItem value="sqlite" label="SQLite（默认）" default>
    ```bash title="终端"
    # Find your database location first
    docker inspect open-webui | grep -A 5 Mounts

    # Create timestamped backup
    cp /path/to/webui.db /path/to/webui.db.backup.$(date +%Y%m%d_%H%M%S)
    ```
  </TabItem>
  <TabItem value="postgresql" label="PostgreSQL">
    ```bash title="终端"
    pg_dump -h localhost -U your_user -d open_webui_db > backup_$(date +%Y%m%d_%H%M%S).sql
    ```
  </TabItem>
</Tabs>

## 验证备份 {#verify-the-backup}

继续之前，请确认备份可读。将备份保存在与数据库不同的磁盘或卷中。

<Tabs groupId="database-type">
  <TabItem value="sqlite" label="SQLite" default>
    ```bash title="终端 - 验证备份"
    # Test backup can be opened
    sqlite3 /path/to/webui.db.backup "SELECT count(*) FROM user;"

    # Verify schema matches
    sqlite3 /path/to/webui.db ".schema" > current-schema.sql
    sqlite3 /path/to/webui.db.backup ".schema" > backup-schema.sql
    diff current-schema.sql backup-schema.sql
    ```
  </TabItem>
  <TabItem value="postgresql" label="PostgreSQL">
    ```bash title="终端 - 验证备份"
    # Verify backup file is not empty and contains SQL
    head -n 20 backup_*.sql
    grep -c "CREATE TABLE" backup_*.sql
    ```
  </TabItem>
</Tabs>

## 在运行 Open WebUI 的环境中打开 shell {#step-2-diagnose-current-state}

<Tabs groupId="install-type">
  <TabItem value="docker" label="Docker" default>
    ```bash title="终端"
    # Stop Open WebUI first
    docker stop open-webui

    # Enter container for diagnostics
    docker run --rm -it \
      -v open-webui:/app/backend/data \
      --entrypoint /bin/bash \
      ghcr.io/open-webui/open-webui:main
    ```

    镜像未提供 `sqlite3` 命令。容器内的 SQLite 命令使用 Python 内置的 SQLite shell，即 `python3 -m sqlite3`。它可以执行 SQL 语句，但不支持 `.tables` 和 `.schema` 等点命令。每行结果都以 Python 元组输出。
  </TabItem>
  <TabItem value="local" label="本地安装">
    ```bash title="终端"
    # Navigate to Open WebUI installation
    cd /path/to/open-webui/backend/open_webui

    # Activate virtual environment if used
    source ../../venv/bin/activate  # Linux/Mac
    # venv\Scripts\activate  # Windows
    ```
  </TabItem>
</Tabs>

然后进入包含 `alembic.ini` 的目录。无论进入容器时 `pwd` 显示什么，Docker 中该目录都是 `/app/backend/open_webui`：

```bash title="终端 - 进入 Alembic 目录"
# First, verify where you are
pwd

# Navigate to Alembic directory (adjust path if your pwd is different)
cd /app/backend/open_webui  # Docker
# OR
cd /path/to/open-webui/backend/open_webui  # Local

# Verify alembic.ini exists in current directory
ls -la alembic.ini
```

## 设置必需的环境变量 {#set-required-environment-variables}

Alembic 需要 [`DATABASE_URL`](/reference/env-configuration#database_url) 和 [`WEBUI_SECRET_KEY`](/reference/env-configuration#webui_secret_key)。Alembic 的 `env.py` 会导入模型，而模型又导入 `open_webui.env`。后者会在 Alembic 连接数据库前检查 `WEBUI_SECRET_KEY`。开启 `WEBUI_AUTH` 时，如果缺少该密钥，每条命令都会报错 `WEBUI_SECRET_KEY is not set. It is a hard requirement when authentication is enabled.`。

对于 SQLite，`sqlite:////app/...` 有四条斜杠，用于绝对路径（`sqlite://`、`/` 再加上 `/app/...`）。`sqlite:///../data/...` 有三条斜杠，用于相对路径。

<Tabs groupId="install-type">
  <TabItem value="docker" label="Docker" default>

```bash title="终端 - 设置环境变量（Docker）"
# Required: Database URL
# For SQLite (4 slashes for absolute path)
export DATABASE_URL="sqlite:////app/backend/data/webui.db"

# For PostgreSQL
export DATABASE_URL="postgresql://user:password@localhost:5432/open_webui_db"

# Required: WEBUI_SECRET_KEY
# Get from existing file in backend directory (NOT data directory)
export WEBUI_SECRET_KEY=$(cat /app/backend/.webui_secret_key)

# If the file does not exist, generate one
# export WEBUI_SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_hex(32))")
# echo $WEBUI_SECRET_KEY > /app/backend/.webui_secret_key

# Verify both are set
echo "DATABASE_URL: $DATABASE_URL"
echo "WEBUI_SECRET_KEY: ${WEBUI_SECRET_KEY:0:10}..."
```

  </TabItem>
  <TabItem value="local" label="本地安装">

```bash title="终端 - 设置环境变量（本地）"
# Required: Database URL
# For SQLite (relative path from backend/open_webui directory)
export DATABASE_URL="sqlite:///../data/webui.db"

# For absolute path
export DATABASE_URL="sqlite:////full/path/to/webui.db"

# For PostgreSQL
export DATABASE_URL="postgresql://user:password@localhost:5432/open_webui_db"

# Required: WEBUI_SECRET_KEY
# If using .env file, Alembic may not pick it up automatically - export manually
export WEBUI_SECRET_KEY=$(cat ../.webui_secret_key)

# Or if you have it in your environment already
# export WEBUI_SECRET_KEY="your-existing-key"

# Verify both are set
echo "DATABASE_URL: $DATABASE_URL"
echo "WEBUI_SECRET_KEY: ${WEBUI_SECRET_KEY:0:10}..."
```

运行 `alembic` 时，会通过 `open_webui.env` 加载仓库中的 `.env`。其他位置的 `.env` 会被忽略，因此请在 shell 中导出这些变量。

  </TabItem>
</Tabs>

## 检查迁移状态 {#check-the-migration-state}

下列命令均为只读：

```bash title="终端 - 诊断（安全，只读）"
# Check current migration version
alembic current -v

# Check target (latest) version
alembic heads

# List all migration history
alembic history

# Show pending migrations (what an upgrade would apply)
alembic history -r current:head

# Check for branching (indicates issues)
alembic branches
```

`alembic current` 显示数据库当前的版本，例如 `b8f2c6d91a04 (head)`。`alembic heads` 显示代码期望的版本。`alembic history -r current:head` 从新到旧列出当前版本到最新版的全部迁移，最下面一行之外的每项迁移均尚未应用。如果 `current` 比 `heads` 旧，则仍有待应用的迁移。如果两者相同，则数据库已是最新。出现多个头版本或分支，说明迁移历史有问题。

要查看数据库中实际存储的内容：

<Tabs groupId="database-type">
  <TabItem value="sqlite" label="SQLite" default>
    ```bash title="终端"
    python3 -m sqlite3 /app/backend/data/webui.db "SELECT name FROM sqlite_master WHERE type='table';"
    python3 -m sqlite3 /app/backend/data/webui.db "SELECT * FROM alembic_version;"
    ```
  </TabItem>
  <TabItem value="postgresql" label="PostgreSQL">
    ```bash title="终端"
    psql -h localhost -U user -d dbname -c "\dt"
    psql -h localhost -U user -d dbname -c "SELECT * FROM alembic_version;"
    ```
  </TabItem>
</Tabs>

## 升级到最新版本 {#upgrade-to-the-latest-version}

```bash title="终端 - 升级到最新"
# Ensure you're in the correct directory
cd /app/backend/open_webui

# Run upgrade
alembic upgrade head
```

预期输出：

```bash
INFO  [alembic.runtime.migration] Context impl SQLiteImpl.
INFO  [alembic.runtime.migration] Will assume non-transactional DDL.
# highlight-next-line
INFO  [alembic.runtime.migration] Running upgrade abc123 -> def456, add_new_column
```

在 SQLite 上出现 `Will assume non-transactional DDL` 属于正常现象。它无法回滚架构更改，所以迁移在没有事务保护的情况下运行。如果此后进程看似挂起，请等待 2 至 3 分钟。给大表（100 万行以上）添加索引需要 1 至 5 分钟，转换数据（10 万行以上）需 30 秒至数分钟。某些迁移还需重建表，因为 SQLite 缺少部分 ALTER 操作。耗时的步骤会按 [`GLOBAL_LOG_LEVEL`](/reference/env-configuration#global_log_level) 级别记录进度，例如已迁移消息的聊天累计数量。只要进度日志继续出现，就不要重启。对于很大的数据库（1000 万行以上），请在维护窗口执行迁移。如果确实挂起，参见[修复卡住的迁移](#process-hangs-after-will-assume-non-transactional-ddl)。

要停在指定版本：

```bash title="终端 - 升级到指定版本"
# List available versions first
alembic history

# Upgrade to specific revision
alembic upgrade <revision>
```

## 降级到较早版本 {#downgrade-rollback}

如果迁移删除过列或表，降级可能导致数据永久丢失。

- 回退 [Apps](/features/channels/apps) 迁移（`c92da83b017f`）时，只要还存在任何应用发布的消息，降级就会停止并显示 `Export/remove app messages before downgrading apps`。清除这些消息后，降级会移除应用表及应用的所有频道成员关系。
- 回退为缺少登录记录的用户添加记录的迁移（`0bd252b206fb`）时，会保留它创建的记录，因为这些账户此后可能设置了密码或双重身份验证。
- 回退为[自动化](/features/automations/)添加触发器和操作的迁移（`68fed817af47`）时，所有含代码操作的自动化及其运行历史都会被删除，因为旧格式无法保存代码。提示词自动化会保留其首个计划与 webhook。代码操作的已保存状态及历史运行输出都会被移除。

```bash title="终端 - 回滚迁移"
# Downgrade one version
alembic downgrade -1

# Downgrade to specific version
alembic downgrade <revision_id>

# Nuclear option: Remove all migrations (rarely needed)
alembic downgrade base
```

## 验证迁移结果 {#verify-the-migration}

```bash title="终端 - 迁移后验证"
# Verify current version matches expected
alembic current
# Should show (head) indicating you're at latest
# Example: b8f2c6d91a04 (head)

# Confirm no pending migrations
alembic history -r current:head
# If it shows a single line marked (head), you're up to date

# Verify key tables exist (SQLite)
python3 -m sqlite3 /app/backend/data/webui.db "SELECT name FROM sqlite_master WHERE type='table';" | grep -E "user|chat|model"
# Should show user, chat, model tables among others

# Test a simple query to ensure schema is intact
python3 -m sqlite3 /app/backend/data/webui.db "SELECT COUNT(*) FROM user;"
# Should return a number, not an error
```

迁移前后均要检查数据完整性：

<Tabs groupId="database-type">
  <TabItem value="sqlite" label="SQLite" default>
    ```bash title="终端 - SQLite 完整性检查"
    python3 -m sqlite3 /app/backend/data/webui.db "PRAGMA integrity_check;"

    # Should output: ('ok',)
    # If it outputs anything else, database is corrupted
    ```
  </TabItem>
  <TabItem value="postgresql" label="PostgreSQL">
    ```bash title="终端 - PostgreSQL 完整性检查"
    # Check the PostgreSQL server log for corruption messages, such as "invalid page in block"
    ```
  </TabItem>
</Tabs>

## 启动并测试 Open WebUI {#start-open-webui-and-test-it}

<Tabs groupId="install-type">
  <TabItem value="docker" label="Docker" default>
    ```bash title="终端"
    # Exit the diagnostic container
    exit

    # Start Open WebUI normally
    docker start open-webui
    
    # Watch logs for migration confirmation
    docker logs -f open-webui
    
    # Look for successful startup, then test in browser
    # Navigate to http://localhost:8080 and verify login page loads
    ```
  </TabItem>
  <TabItem value="local" label="本地安装">
    ```bash title="终端"
    # Start Open WebUI
    open-webui serve

    # Watch for successful startup messages
    # Test by navigating to http://localhost:8080
    ```
  </TabItem>
</Tabs>

成功启动时会记录 Uvicorn 的启动日志，例如 `INFO:     Uvicorn running on http://0.0.0.0:8080`。然后检查：

- [ ] `alembic current` 显示 `(head)`
- [ ] 登录页可正常加载，且可用现有凭据登录
- [ ] 聊天历史、用户和模型完整，聊天和模型选择正常
- [ ] 日志和浏览器控制台均无错误

将迁移前的备份至少保留 1 至 2 周。某些问题在数日后运行特定工作流程时才会出现。

## 修复「表不存在」错误 {#no-such-table-errors}

Open WebUI 启动时崩溃，出现如下错误：

```
sqlalchemy.exc.OperationalError: (sqlite3.OperationalError) no such table: access_grant
```

其他表（`message`、`channel`）也可能出现相同错误。迁移未应用。原因可能是自动升级时迁移失败（Open WebUI 会记录回溯并中止启动，导致容器循环重启）、升级中断、[`ENABLE_DB_MIGRATIONS=False`](/reference/env-configuration#enable_db_migrations) 关闭了自动迁移，或多个工作进程或副本同时运行迁移。`ENABLE_DB_MIGRATIONS=True`（默认值）只会让程序在下次启动时再次*尝试*迁移。对于已经失败或跳过的迁移，需要执行手动步骤。

[打开 shell](#step-2-diagnose-current-state)，设置变量后运行：

```bash title="终端"
cd /app/backend/open_webui  # Docker
alembic upgrade head
```

该命令应用所有待处理的迁移并创建缺少的表。如果因其他错误而停止，例如[表已存在](#table-already-exists-errors)，请参见下文。

## 修复电子邮件地址重复导致的迁移失败 {#duplicate-emails-migration-failure}

升级停止并显示：

```
RuntimeError: Cannot add unique normalized user email index because duplicate emails exist:
someone@example.com (x2). Merge or remove the duplicate users and rerun migrations.
```

Open WebUI 通过对 `user` 表的 `email` 列取小写后建立唯一索引，要求每个电子邮件地址只能对应一个账户，比较时忽略大小写。由于使用了多种登录方式，实例中可能同时存在 `Someone@Example.com` 和 `someone@example.com` 两个账户。迁移会列出所有涉及的地址，由你决定保留哪个账户。

1. 列出受影响的账户：

   ```sql
   SELECT id, email, name, role, created_at, last_active_at
   FROM "user"
   WHERE lower(email) IN (SELECT lower(email) FROM "user" GROUP BY lower(email) HAVING count(*) > 1)
   ORDER BY lower(email), created_at;
   ```

2. 查看每个重复账户拥有的内容。聊天、文件夹、笔记、文件和工作区项目均引用所有者的 `id`：

   ```sql
   SELECT (SELECT count(*) FROM chat WHERE user_id = '<id>') AS chats,
          (SELECT count(*) FROM folder WHERE user_id = '<id>') AS folders,
          (SELECT count(*) FROM note WHERE user_id = '<id>') AS notes;
   ```

3. 更新 `user_id`，将内容转给保留的账户，或接受内容丢失。然后从**设置 > 用户**列表删除重复账户，这也会删除其 `auth` 行。
4. 重新执行升级。

即使重复账户的内容已清空，它仍会阻止迁移，因为索引涵盖每条 `email` 非空的记录。每个地址只保留一个账户。

## 修复「表已存在」错误 {#table-already-exists-errors}

`alembic upgrade head` 失败并显示：

```
sqlalchemy.exc.OperationalError: (sqlite3.OperationalError) table chat_message already exists
```

其他表（`access_grant`）也可能报同样的错。先前的某次迁移只完成了一部分：它创建了表，却未更新 `alembic_version`，通常是因为建表后的数据回填被中断了。内置迁移会检查当前架构，跳过已有的表、索引和列，并为 peewee 时期的旧表补齐主键，因此许多此类数据库只需再次运行 `alembic upgrade head` 即可完成迁移。如果仍失败，请找出卡住的迁移：

```bash title="终端 - 找出卡住的迁移"
# Check where Alembic thinks you are
alembic current
# Example output: 374d2f66af06 (head)

# Check what the next migration is
alembic history
# Look for the migration immediately after your current version
# Example: 374d2f66af06 -> 8452d01d26d7, Add chat_message table
```

然后按以下顺序尝试，最安全的方法排在最前。

**从备份恢复（推荐）。** 恢复[备份](#step-1-create-and-verify-backup)，然后在恢复的数据库上运行 `alembic upgrade head`。这能确保完整执行迁移，包括回填。

**删除表后重试。** 没有备份时，可删除只完成部分迁移的表，重新运行迁移。只有在迁移从旧列向新表*复制*数据时，这才是安全的。请查找 `INSERT INTO ... SELECT FROM` 或类似的复制操作，确认源数据会保留。先检查：

```bash title="终端 - 删表前的检查"
# 1. Confirm the migration is incomplete (current revision should be BEFORE the failing one)
alembic current

# 2. Check how much data the table has (if any)
# SQLite:
python3 -m sqlite3 /app/backend/data/webui.db "SELECT COUNT(*) FROM <table_name>;"
# PostgreSQL:
psql $DATABASE_URL -c "SELECT COUNT(*) FROM <table_name>;"

# 3. Open the migration file and verify the source data still exists
#    Find the file by its revision ID:
ls migrations/versions/ | grep <revision_id>
#    Read it and look for which source columns/tables it copies FROM.
#    Then verify those source columns still exist in your database.
```

```bash title="终端 - 删表并重跑"
# SQLite:
python3 -m sqlite3 /app/backend/data/webui.db "DROP TABLE <table_name>;"

# PostgreSQL:
psql $DATABASE_URL -c "DROP TABLE <table_name>;"

# Re-run migrations
alembic upgrade head
```

**标记为已应用并跳过（最后手段）。** 此操作将迁移标记为已应用，无需执行余下步骤，因此会跳过数据回填。旧数据保留在原来的列中，但应用可能不再读取这些列，导致部分功能的历史记录出现缺口，其他功能可能丢失设置。

```bash title="终端"
# Mark the migration as applied without running it
alembic stamp <revision_id>

# Continue with remaining migrations
alembic upgrade head
```

如果后续迁移再次因表已存在而失败，请逐次重复操作。如果每次重试均报不同的错，请参见下一节。

## 跨大版本升级后恢复 {#multiple-failures-after-a-major-version-jump}

跨多个版本升级后，启动因列不存在而崩溃（例如 `no such column: user.scim`），且 `alembic upgrade head` 在*更早*的一项迁移中报告列重复或已存在。修复该错误后，下一项迁移又会报错。

Open WebUI 在启动时按顺序运行所有待应用的迁移。如果某项迁移中途失败，例如 SQLite 的 `NOT NULL` 约束缺少默认值、进程被中断，或大规模回填受内存限制，由于 SQLite 迁移不受事务保护，已应用的部分架构更改会保留，但 `alembic_version` 不会推进。以后每次重启都会重试，在已应用的步骤上崩溃，无法执行后续迁移。

按以下步骤确认：

```bash title="终端 - 确认部分迁移链状态"
# Check where Alembic thinks you are
alembic current
# Example: 37f288994c47  (several versions behind head)

# Check where head is
alembic heads
# Example: b2c3d4e5f6a7  (head)

# List the full chain between current and head
alembic history

# Check for schema elements that shouldn't exist yet at your current revision
# (these indicate partial application of later migrations)
python3 -m sqlite3 /app/backend/data/webui.db "PRAGMA table_info(channel_member);" | grep status
python3 -m sqlite3 /app/backend/data/webui.db "SELECT name FROM sqlite_master WHERE type='table' AND name='chat_message';"
```

如果 `alembic current` 显示旧版本，但后续迁移中的表或列已存在，请逐个运行迁移：

```bash title="终端 - 分步恢复"
# Get the ordered list of pending migrations
alembic history

# Try the first pending migration
alembic upgrade <first_pending_revision>
```

- 如果成功，运行 `alembic upgrade <next_revision>`。
- 如果报告列名重复或对象已存在，说明该项迁移的架构更改已应用。将其标记为已应用后继续：

  ```bash
  alembic stamp <that_revision>
  alembic upgrade <next_revision>
  ```

- 如果出现其他错误，例如数据类型不匹配、违反外键约束，或不相关的 Python 回溯，请停止。不要标记为已应用。请在 GitHub Issue 或 Discord 中发出完整错误。

重复操作，直到达到最新版本。部分迁移还会回填数据，例如用 `chat` 表的 JSON 列回填 `chat_message`。如果此类表已创建，但回填被中断，请检查：

```bash title="终端 - 检查回填是否完成"
python3 -m sqlite3 /app/backend/data/webui.db "SELECT COUNT(*) FROM <table_name>;"
```

如果行数大于零，回填可能已完成，可标记为已应用并跳过。如果为零，可以删除表后重新执行迁移。此方法保留数据，但大数据库上可能耗时较长：

```bash
python3 -m sqlite3 /app/backend/data/webui.db "DROP TABLE <table_name>;"
alembic upgrade <that_revision>
```

也可标记为已应用并跳过。此方法较快，但依赖新表的历史记录可能会有缺口：

```bash
alembic stamp <that_revision>
```

最后，确认 `alembic current` 显示 `<latest_revision> (head)`，然后正常启动：

```bash
exit
docker start open-webui
docker logs -f open-webui
```

## 修复「列重复」错误 {#duplicate-column-errors}

迁移报错 `sqlite3.OperationalError: duplicate column name: message.reply_to_id`，或启动报错 `UNIQUE constraint failed: alembic_version.version_num`。可能原因包括迁移只完成了一部分或被中断、手动修改了数据库，或升级时跨越了多个版本。如果重复项来自不完整的迁移，请先[逐个运行迁移](#multiple-failures-after-a-major-version-jump)。如果表中确实两次出现同一列，请检查：

```bash title="终端 - 查找重复列"
# List all columns in the message table
python3 -m sqlite3 /app/backend/data/webui.db "PRAGMA table_info(message);"

# Look for duplicate column names in the output
# Example problematic output:
# (10, 'reply_to_id', 'TEXT', 0, None, 0)
# (15, 'reply_to_id', 'TEXT', 0, None, 0)  <- Duplicate!
```

重建表可能丢失数据，因此请先备份。如果你不熟悉 SQL 或无法确定哪一列重复，请停止。到 GitHub Issues 或 Discord 求助，并附上 `PRAGMA table_info(message);` 的输出、完整错误以及升级前后的版本。

```bash title="终端 - 移除重复列（SQLite）"
# 1. Backup database first!
cp /app/backend/data/webui.db /app/backend/data/webui.db.pre-fix

# 2. Enter SQLite
python3 -m sqlite3 /app/backend/data/webui.db

# 3. Check current table structure
PRAGMA table_info(message);

# 4. Get the CREATE TABLE statement, then rebuild the table without the duplicate column
SELECT sql FROM sqlite_master WHERE name='message';

# 5. Create new table without duplicate column
-- Copy the CREATE TABLE statement but remove duplicate column definition
-- Example (adjust to your actual schema):
CREATE TABLE message_new (
    id TEXT PRIMARY KEY,
    content TEXT,
    role TEXT,
    -- ... other columns ...
    reply_to_id TEXT,  -- Only one instance
    -- ... remaining columns ...
    FOREIGN KEY (reply_to_id) REFERENCES message(id)
);

# 6. Copy data from old table to new table
INSERT INTO message_new SELECT * FROM message;

# 7. Drop old table
DROP TABLE message;

# 8. Rename new table
ALTER TABLE message_new RENAME TO message;

# 9. Exit SQLite
.quit

# 10. Verify fix worked
python3 -m sqlite3 /app/backend/data/webui.db "PRAGMA table_info(message);"

# 11. Try migration again
cd /app/backend/open_webui
alembic upgrade head
```

为避免此问题，请在升级前备份，在数据库副本上测试升级，逐版本升级，并检查升级路径上的迁移脚本。

## 修复「找不到必需的环境变量」 {#fix-required-environment-variable-not-found}

缺少 `WEBUI_SECRET_KEY`，Open WebUI 因此停止并报告 `WEBUI_SECRET_KEY is not set. It is a hard requirement when authentication is enabled.`。按[设置必需的环境变量](#set-required-environment-variables)中的方法设置后重试。

## 修复「找不到配置文件 'alembic.ini'」 {#fix-no-config-file-alembicini-found}

你当前所在的目录不正确：

```bash title="终端"
# Find your container name if not 'open-webui'
docker ps

# Find alembic.ini location
find /app -name "alembic.ini" 2>/dev/null  # Docker
find . -name "alembic.ini"  # Local

# Navigate to that directory
cd /app/backend/open_webui  # Most common path

# Verify you're in the right place
ls -la alembic.ini
```

## 修复「目标数据库不是最新版本」 {#fix-target-database-is-not-up-to-date}

数据库版本与代码期望的架构不一致。对比 `alembic current`（数据库）和 `alembic heads`（代码）：

- **`current` 比 `heads` 旧**：运行 `alembic upgrade head`。
- **全新的数据库**：运行 `alembic upgrade head` 创建架构。
- **`current` 正确，但仍报错**：可能手动修改过架构，或有迁移仅部分成功。恢复备份后重新迁移：

  ```bash title="终端"
  # Stop everything
  docker stop open-webui

  # Restore backup
  cp /path/to/webui.db.backup /path/to/webui.db

  # Try migration again
  alembic upgrade head
  ```

:::danger 切勿通过运行 `alembic stamp head` 来修复
`alembic stamp head` 会告诉 Alembic *所有*迁移已应用，而不执行任何迁移。Alembic 会误以为架构已是最新。这种损坏是永久性的。

只有在以下情况下，使用 `alembic stamp <specific_revision>` 才安全：

- 已确认迁移中的架构更改全部存在。对象已存在或列重复的错误可证明这一点，参见[跨大版本升级后恢复](#multiple-failures-after-a-major-version-jump)。如果迁移因任何其他错误失败，切勿将其标记为已应用，因为更改确实缺失。
- 已用 `create_all()` 创建所有表，需要将其标记为已迁移。
- 开发者正在初始化一个匹配当前架构的新数据库。
- 已从另一系统导入备份，需要为它标记正确的修订版本。
- 已使用原生 SQL 手动应用迁移，需要更新版本记录。
:::

## 修复卡住的迁移 {#process-hangs-after-will-assume-non-transactional-ddl}

`Will assume non-transactional DDL` 仅是说明信息，表明 SQLite 无法回滚架构更改。如果在此消息之后迁移似乎卡住：

1. **等待 2 至 3 分钟。** 添加索引或修改大表的迁移需要时间。
2. **检查是否被其他进程锁定**：

   ```bash title="终端 - 检查锁"
   # Find processes using database file
   fuser /app/backend/data/webui.db
   
   # Kill any orphaned processes
   pkill -f "open-webui"
   
   # Verify nothing running
   ps aux | grep open-webui
   
   # Try migration again
   alembic upgrade head
   ```

3. **检查数据库是否损坏**。损坏也会导致迁移挂起。如果该检查未返回 `ok`，请恢复备份：

   ```bash title="终端 - 完整性检查"
   python3 -m sqlite3 /app/backend/data/webui.db "PRAGMA integrity_check;"
   ```

## 修复自动生成迁移时试图删除表的问题 {#fix-autogenerate-wanting-to-drop-tables}

`alembic revision --autogenerate` 为开发者创建新的迁移文件。要应用迁移，请使用 `alembic upgrade head`。如果意外创建了错误的迁移文件，请将其移除：

```bash title="终端 - 删除错误的迁移"
# List migration files
ls -la /app/backend/open_webui/migrations/versions/

# Delete the incorrect auto-generated file (newest file)
rm /app/backend/open_webui/migrations/versions/<newest_timestamp>_*.py

# Restore to known good state
git checkout /app/backend/open_webui/migrations/  # If using git
```

## 修复 PostgreSQL 外键错误 {#fix-postgresql-foreign-key-errors}

仅在 PostgreSQL 上出现 `psycopg2.errors.InvalidForeignKey: there is no unique constraint matching given keys for referenced table "user"` 等错误，表示缺少主键约束。请添加该约束。`public.` 前缀和带引号的 `"user"` 是 PostgreSQL 语法：

```sql title="PostgreSQL 修复"
-- Connect to your PostgreSQL database
psql -h localhost -U your_user -d open_webui_db

-- Add missing primary key constraint (PostgreSQL syntax)
ALTER TABLE public."user" ADD CONSTRAINT user_pk PRIMARY KEY (id);

-- Verify constraint was added
\d+ public."user"
```

## 处理残留的 Peewee 迁移历史 {#handle-leftover-peewee-migration-history}

Peewee 时期的数据库在 `alembic_version` 表之外可能还有 `migratehistory` 表。该残留表不起作用。如果提示某项迁移已应用：

```bash title="终端 - 手动过渡"
# Check if old Peewee migrations exist
python3 -m sqlite3 /app/backend/data/webui.db "SELECT * FROM migratehistory;" 2>/dev/null

# If Peewee migrations exist, ensure they completed
# Then run Alembic migrations
cd /app/backend/open_webui
alembic upgrade head
```

如果数据库来自很早的版本，重新安装后导出并导入数据，比跨越多次重大架构变更迁移更简单。

## 从失败的迁移中恢复 {#recover-from-a-failed-migration}

SQLite 迁移不支持事务。中途失败会使数据库停在部分迁移状态，可能出现表与预期架构不符、违反外键约束、缺少列，以及应用报告字段缺失等问题。除非报告对象已存在或列重复（参见[跨大版本升级后恢复](#multiple-failures-after-a-major-version-jump)），否则从备份恢复是唯一安全的方法：

```bash title="终端 - 从备份恢复"
# 1. Stop Open WebUI immediately
docker stop open-webui

# 2. Verify backup integrity
sqlite3 /path/to/webui.db.backup "PRAGMA integrity_check;"

# 3. Restore backup
cp /path/to/webui.db.backup /path/to/webui.db

# 4. Investigate root cause before retrying
docker logs open-webui > migration-failure-logs.txt

# 5. Get help with logs before attempting migration again
```

## 迁移多个服务器 {#migrate-several-servers}

滚动更新期间，新旧代码会同时运行。新代码可能依赖尚未应用的架构更改，旧代码也可能无法使用新架构。在运行新代码前，只迁移一次。另请参见[多个副本](/troubleshooting/broken-page-or-replies#several-replicas)。

<Tabs>
  <TabItem value="separate-job" label="独立迁移 Job" default>

部署前将迁移作为一次性任务运行，使架构在任何新代码运行前更新：

```bash title="Kubernetes Job 示例"
# 1. Run migration job
kubectl apply -f migration-job.yaml

# 2. Wait for completion
kubectl wait --for=condition=complete job/openwebui-migration

# 3. Deploy new application version
kubectl rollout restart deployment/openwebui
```

  </TabItem>
  <TabItem value="maintenance" label="维护窗口">

此方法最简单，但需要停机：

```bash title="维护窗口工作流"
# 1. Stop all application instances
docker compose down

# 2. Run migrations
docker run --rm -v open-webui:/app/backend/data \
  ghcr.io/open-webui/open-webui:main \
  bash -c "cd /app/backend/open_webui && alembic upgrade head"

# 3. Start all instances with new code
docker compose up -d
```

  </TabItem>
  <TabItem value="blue-green" label="蓝绿部署">

此方法无需停机，但需要双倍的基础设施：

```bash title="蓝绿部署工作流"
# 1. Green (new) environment gets migrated database
# 2. Deploy new code to green environment
# 3. Test green environment thoroughly
# 4. Switch traffic from blue to green
# 5. Keep blue as instant rollback option
```

  </TabItem>
</Tabs>

## 预览架构更改 {#preview-the-schema-changes-without-applying-them}

要供 DBA 审查或排查问题，请在副本上运行升级，对比前后的架构。升级输出会列出每次迁移，对比结果会以 SQL 显示产生的更改。

<Tabs groupId="database-type">
  <TabItem value="sqlite" label="SQLite" default>
    ```bash title="终端 - 在副本上预览升级"
    # Copy the database and save its current schema
    cp /path/to/webui.db /tmp/webui-preview.db
    sqlite3 /tmp/webui-preview.db ".schema" > /tmp/schema-before.sql

    # Upgrade the copy
    DATABASE_URL="sqlite:////tmp/webui-preview.db" alembic upgrade head

    # Compare the schema after the upgrade
    sqlite3 /tmp/webui-preview.db ".schema" > /tmp/schema-after.sql
    diff /tmp/schema-before.sql /tmp/schema-after.sql
    ```
  </TabItem>
  <TabItem value="postgresql" label="PostgreSQL">
    ```bash title="终端 - 在副本上预览升级"
    # Copy the database (stop Open WebUI first so the source has no open connections)
    createdb -h localhost -U your_user -T open_webui_db open_webui_preview
    pg_dump -h localhost -U your_user -d open_webui_preview --schema-only > /tmp/schema-before.sql

    # Upgrade the copy
    DATABASE_URL="postgresql://user:password@localhost:5432/open_webui_preview" alembic upgrade head

    # Compare the schema after the upgrade, then drop the copy
    pg_dump -h localhost -U your_user -d open_webui_preview --schema-only > /tmp/schema-after.sql
    diff /tmp/schema-before.sql /tmp/schema-after.sql
    dropdb -h localhost -U your_user open_webui_preview
    ```
  </TabItem>
</Tabs>

## 迁移离线数据库 {#migrate-an-offline-database}

如果数据库服务器离线或处于隔离网络，请在运行同版 Open WebUI 的计算机上升级 SQLite 数据库的副本，然后将其放回原处：

```bash title="终端 - 离线迁移工作流"
# 1. Stop Open WebUI on production, then transfer the database to the development machine
scp production-server:/app/backend/data/webui.db /tmp/webui.db

# 2. On the development machine, upgrade the copy
DATABASE_URL="sqlite:////tmp/webui.db" alembic upgrade head

# 3. Confirm it reached the latest version
DATABASE_URL="sqlite:////tmp/webui.db" alembic current

# 4. Transfer the upgraded database back to production and start Open WebUI
scp /tmp/webui.db production-server:/app/backend/data/webui.db
```

## 寻求帮助 {#ask-for-help}

收集诊断信息：

```bash title="终端 - 收集诊断数据"
# Version information
docker logs open-webui 2>&1 | head -20 > diagnostics.txt

# Migration state
cd /app/backend/open_webui
alembic current -v >> diagnostics.txt
alembic history >> diagnostics.txt

# Database info (SQLite)
python3 -m sqlite3 /app/backend/data/webui.db "SELECT name FROM sqlite_master WHERE type='table';" >> diagnostics.txt
python3 -m sqlite3 /app/backend/data/webui.db "SELECT * FROM alembic_version;" >> diagnostics.txt
```

在 Open WebUI 的 Discord 上提供所用 Open WebUI 版本、安装方式（Docker 或本机安装）、数据库类型、`alembic current` 和 `alembic history` 的输出、完整错误，以及出错时执行的操作。只分享文本输出，切勿分享 `webui.db`，其中包含用户凭据及其他敏感数据。
