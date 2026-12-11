---
title: "插件开发"
sidebar_position: 1
---

# 插件开发 {#plugin-development}

Open WebUI 支持两类 Python 插件。**工具**由模型决定是否调用。**函数**则会改变 Open WebUI 本身，例如添加模型、改写请求、在回复下添加按钮或响应服务器事件。两类插件都在服务器进程中以完整权限运行。授予任何人创建插件的权限前，请阅读[安装工具和函数安全吗？](/features/tools/#security)。

```python
"""
title: Shout
description: Repeats text in capitals
version: 1.0.0
"""


class Tools:
    async def shout(self, text: str) -> str:
        """
        Repeat the text in capital letters.
        :param text: The text to repeat
        """
        return text.upper()
```

## 该编写哪种插件？ {#which-kind-should-i-write}

| 目标 | 插件类型 | 类 | 相关文档 |
| :--- | :--- | :--- | :--- |
| 让模型能自行决定何时调用某项能力 | 工具 | `Tools` | [工具](/reference/plugins/tools) |
| 向模型选择器添加模型、提供商或智能体 | Pipe | `Pipe` | [函数：Pipe](/reference/plugins/functions#pipe) |
| 在处理过程中修改每个请求或回复 | Filter | `Filter` | [函数：Filter](/reference/plugins/functions#filter) |
| 在助手消息下方添加按钮 | Action | `Action` | [函数：Action](/reference/plugins/functions#action) |
| 响应注册、删除、启动及其他服务器事件 | Event | `Event` | [函数：Event](/reference/plugins/functions#event) |

在**工作空间 > 工具**管理工具，所有拥有相应权限的用户均可创建工具。在**设置 > 函数**管理函数，仅管理员可创建函数。各类插件接收的参数见[参数与阀门](/reference/plugins/arguments-and-valves)，如何在运行时与对话交互见[事件与富界面](/reference/plugins/events-and-ui)。关于 Open WebUI 自带的工具，请参阅[内置工具](/features/tools/built-in-tools)。

## 文件头包含什么？ {#what-goes-in-the-file-header}

元数据放在三引号文档字符串中，文件第一行必须只有开头的 `"""`。解析器逐行读取 `key: value` 键值对，无需按 YAML 格式编写。键由字母和下划线组成，值为该行余下的纯文本，因此不支持列表和多行值。

```python
"""
title: My Custom Function
author: your_name
author_url: https://github.com/your_name
description: One line about what the function does
funding_url: https://github.com/sponsors/your_name
version: 1.0.0
icon_url: https://example.com/icon.svg
required_open_webui_version: 0.9.0
requirements: httpx, beautifulsoup4
"""
```

| 字段 | 用途 |
| :--- | :--- |
| `title` | 创建时填充仍为空的**名称**和**ID**字段 |
| `description` | **描述**字段为空时，填充该字段 |
| `author` / `author_url` | 作者署名 |
| `funding_url` | 在插件所在行添加带心形图标的**支持**按钮 |
| `version` | 在名称旁显示版本徽标 |
| `icon_url` | Action 按钮和 Filter 开关的图标，填写托管图标的 URL，不支持 base64 |
| `required_open_webui_version` | 旧版 Open WebUI 中的编辑器会拒绝保存，并提示所需版本 |
| `requirements` | 以逗号分隔的 pip 软件包列表，参阅[外部软件包](#external-packages) |

粘贴或输入代码时，编辑器会填充**名称**、**ID**和**描述**，且不会覆盖手动输入的值。编辑现有插件时，编辑器不会重新推导这些值。ID 必须是有效的 Python 标识符，保存时会转为小写。

## 如何识别插件类型？ {#how-is-the-type-detected}

工具必须定义名为 `Tools` 的类。对于函数，Open WebUI 会依次在模块中查找 `Pipe`、`Filter`、`Action` 和 `Event`，并使用第一个找到的类。同时定义 `Pipe` 和 `Filter` 的文件会识别为 Pipe。使用其他类名（例如 `ContentModerationFilter`）时，加载器无法识别，保存时会报错 `No Function class found in the module`。

## 外部包 {#external-packages}

将 pip 软件包列在 `requirements:` 行。保存时会运行 `python -m pip install`，用 Python 一次安装所有软件包。该解释器与运行 Open WebUI 的解释器相同。若 pip 失败，保存也会失败，服务器日志显示 `Error installing packages:`，位于 pip 自身的输出之后。常见原因有两个：列表包含标准库模块，如 `smtplib`、`json`、`datetime`（保留 `import`，从 `requirements:` 中移除这些模块），或环境中没有 pip，例如某些 uv 配置。

每次重启后都会重新安装依赖。启动时，Open WebUI 会安装所有已启用函数和管理员拥有的所有已启用工具的依赖。其他用户拥有的工具会在重启后首次加载时安装依赖，该对话会等待 pip 完成。[`ENABLE_PIP_INSTALL_FRONTMATTER_REQUIREMENTS`](/reference/env-configuration#enable_pip_install_frontmatter_requirements) 为 `False` 或 [`OFFLINE_MODE`](/reference/env-configuration#offline_mode) 为 `True` 时不会安装依赖。[工具沙箱](/features/tools/#tool-sandbox)完全不允许使用 `requirements:`。

:::warning 生产环境应在镜像中安装软件包
每个副本在启动时都会安装依赖。当 [`UVICORN_WORKERS`](/reference/env-configuration#uvicorn_workers) 大于 1 时，所有工作进程同时向同一环境安装依赖，并发的 pip 进程会因 `AssertionError` 崩溃（参阅[多副本部署](/troubleshooting/wont-start#function-dependency-install-crashes)）。请设置 `ENABLE_PIP_INSTALL_FRONTMATTER_REQUIREMENTS=False` 并在构建时安装：

```dockerfile
FROM ghcr.io/open-webui/open-webui:main
RUN pip install --no-cache-dir python-docx beautifulsoup4
```
:::

如果插件将同一个包固定在不同版本（例如 `pandas==1.5.0` 和 `pandas==2.0.0`），安装顺序无法确定。如果指定的版本与 Open WebUI 自身的依赖冲突，Open WebUI 可能无法正常运行。请将此类代码移到使用独立环境的[OpenAPI 工具服务器](/features/tools/openapi-servers)。

只依赖自己声明的软件包。Open WebUI 随附的软件包会随版本变化。`httpx` 和 `aiohttp` 可以直接使用，无需声明。

## 为什么都需要用 `async def`？ {#async-rules}

`Tools` 的所有公开方法，以及函数钩子 `pipe`、`pipes`、`inlet`、`request`、`stream`、`outlet`、`action` 和 `event` 都必须用 `async def` 定义，也可以使用异步生成器。`__init__`、Valves 类和名称以 `_` 开头的辅助方法仍可使用普通 `def`。

保存、导入或加载插件时，Open WebUI 会自动把上述使用普通 `def` 定义的方法改写为 `async def`。如果方法带有装饰器，或在类中任何位置被以 `self.<name>` 的形式调用，改写后调用方会收到协程对象，因此不会改写该方法。如果文件含有语法错误，或改写会产生无效代码，例如生成器使用 `yield from` 或返回值，则不会转换文件中的任何内容。随后加载失败，错误为 `Methods must be defined with async def:`，后接方法名称。

仅声明为 `async def` 并不能使代码变为非阻塞。内部的阻塞调用会阻塞事件循环，使该工作进程上的所有用户对话停滞。如果工具调用 Open WebUI 自身的 HTTP API 时使用了 `requests`，它可能会等待被自己阻塞的工作进程，直到超时。

- 使用 `httpx.AsyncClient` 或 `aiohttp`，避免使用 `requests`。
- 将无法避免的阻塞操作放在线程中运行，例如 `result = await anyio.to_thread.run_sync(legacy_client.fetch, url)`。
- 如果需要读取或修改 Open WebUI 数据，请调用模型类（`from open_webui.models.chats import Chats`），无需通过 HTTP API。

### 从 0.8 迁移插件 {#migrating-from-0-8}

Open WebUI 0.9.0 的数据库层迁移到了异步 SQLAlchemy。模型类（`Users`、`Chats`、`Files`、`Models`、`Functions`、`Tools`、`Knowledges` 等）中所有访问数据库的方法都是协程，`open_webui.utils.*` 和 `open_webui.retrieval.*` 中调用这些方法的辅助函数也几乎全是协程。省略 `await` 会得到协程对象，无法得到数据。

```python
# 0.8
user = Users.get_user_by_id(user_id)

# 0.9
user = await Users.get_user_by_id(user_id)
```

在每次调用模型类方法前加入 `await`。将需要等待这些调用的辅助函数声明为 `async def`，逐层等待它们完成，直至入口函数。自行打开会话的代码应使用 `get_async_db_context()`（或 `get_async_db()`）配合 `async with`，并采用 SQLAlchemy 2.0 风格的查询：先调用 `await db.execute(select(User).where(...))`，再调用 `.scalars().first()`、`.scalars().all()` 或 `.scalar_one()`。`get_db_context` 已移除。`SessionLocal`、`get_db` 和 `get_session` 仅供启动和迁移使用。插件调用它们会阻塞事件循环，还可能因异步连接池而死锁。路由依赖应改为 `db: AsyncSession = Depends(get_async_session)`。`__event_emitter__` 和 `__event_call__` 的等待方式与之前相同。

## 插件加载失败时 {#when-a-plugin-fails-to-load}

加载插件时会执行文件。语法错误、`import` 失败、实例化类时抛出异常、缺少类、`requirements` 依赖安装失败或钩子仍为同步方法，都会导致加载失败。

- **在编辑器保存时**，系统会先运行新代码。如果运行失败，编辑器会显示 Python 错误，变更不会写入，已保存的版本会继续运行。
- **在编辑器之外**，每次加载模块时都会重新执行代码，例如在重启后。如果执行失败，Open WebUI 会禁用插件，并记录 `Error loading module: <id>: <the error>`。常见原因是在容器中手动安装了软件包，未通过 `requirements` 声明，重启后该软件包便不存在。修复代码后重新启用插件。

## 加载器为插件提供什么？ {#what-the-loader-gives-you}

所有插件类型都由同一个加载器处理。它从数据库读取源码，把四个导入前缀 `from utils`、`from apps`、`from main` 和 `from config` 改写为相应的 `open_webui.` 形式，并通过 `exec` 在名为 `function_<id>_<32 hex>` 或 `tool_<id>_<32 hex>` 的新模块中运行文件。运行成功后，加载器在 `sys.modules` 下用该名称和别名 `function_<id>`（或 `tool_<id>`）注册模块，替换之前的版本。只有源码更改时，模块才会重新运行。

导入改写只做子字符串替换，因此 `from configparser import ConfigParser` 会变成 `from open_webui.configparser ...` 并导致错误。请写成 `import configparser`，并避免在文件中任何位置使用这四个前缀。

插件代码可以访问：

- 完整的 `open_webui` 软件包、作为 `__request__.app`（Event 函数中为 `__app__`）提供的运行中的 FastAPI 应用，以及 `app.state`。
- 标准库和已声明的所有软件包。
- [保留参数](/reference/plugins/arguments-and-valves)和可通过它们发送的[事件](/reference/plugins/events-and-ui)。

函数不受沙箱、允许列表或能力系统的约束。工作空间工具是唯一的例外，前提是启用了[工具沙箱](/reference/plugins/tools#writing-tools-for-the-tool-sandbox)。

`__name__` 带有随机后缀。在钩子中请使用 `__id__` 参数，Pipe 不接收此参数。在模块级请去掉后缀：

```python
import re

PLUGIN_ID = re.sub(r"^(?:function|tool)_|_[0-9a-f]{32}$", "", __name__)
```

### 常用做法 {#patterns}

- **修改请求的模型字典**。后续请求处理读取的正是 `__model__`，即传给 Filter 的 `inlet` 的字典，所以 `__model__["provider"] = "llama.cpp"` 会改变此请求的处理方式。
- **保存共享状态**。使用 `__request__.app.state.__dict__.setdefault("my_cache", {})` 保存。该状态在进程内跨请求、跨插件共享，且没有命名空间隔离，因此请选择唯一的键。
- **提供自定义页面或 API**。使用 `app.add_api_route(...)`，可在首个能访问应用的钩子中调用，也可在 `system.startup.completed` [Event 函数](/reference/plugins/functions#event)中调用。请防止重复注册，例如使用 `any(r.path == "/my/tool" for r in app.routes)` 检查，因为 `add_api_route` 允许重复注册。路由可以返回 JSON、HTML、JavaScript 或通过独立 URL 提供完整的打包应用。如果未添加检查，路由**无需身份验证**。
- **每个进程只启动一次后台任务**。在 `app.state` 上设置标志后，再调用 `asyncio.create_task(...)`。
- **在所有副本中只执行一次操作**。可使用 Open WebUI 的 Redis 客户端：

```python
from open_webui.env import REDIS_KEY_PREFIX
from open_webui.utils.redis import get_redis_client

_redis = get_redis_client()


def run_once(key: str, ttl: int = 300) -> bool:
    if _redis is None:
        return True  # single process, nothing to coordinate
    return bool(_redis.set(f"{REDIS_KEY_PREFIX}:plugin:{key}", "1", nx=True, ex=ttl))
```

### 常见陷阱 {#footguns}

- **禁用插件不会卸载模块**。模块顶层的导入、猴子补丁、后台任务和路由会保留到进程重启。
- **猴子补丁可能冲突**。两个插件修补同一个函数、注册同一路由或写入同一个 `app.state` 键时会相互干扰，且执行顺序不固定。如果你已通过修补 `process_chat_payload` 或 `generate_chat_completion` 观察每次提供商调用，请改用 Filter 的 [`request` 钩子](/reference/plugins/functions#filter-request)。
- **并发操作需要自行控制**。同一进程内的异步钩子可能交替运行，请使用 `asyncio.Lock` 保护共享状态的读取、修改和写入操作。每个副本拥有独立的模块和 `app.state`。如果没有用 Redis 协调，原本只应全局执行一次的工作就会在每个副本各执行一次。
- **内部 APIs 可能变更**。除了文档列出的参数和事件类型，`open_webui.*` 中的内容都可能随版本变化。如果升级导致补丁失效，需要自行修复。对于插件修补过的代码路径，提交的错误报告无法满足要求使用默认配置的[第 5 条规则](/security/security-policy#reporting-guidelines)。
