---
title: "内置工具"
sidebar_position: 4
---

# 内置工具 {#built-in-tools}

本文列出 Open WebUI 可提供给模型的所有内置工具，以及各工具的启用条件、参数与输出。内置工具仅在默认的 [原生工具调用](/features/tools/#tool-calling-modes-default-vs-native)模式下可用。有关自行安装或连接的工具，请参见 [工具](/features/tools/)。

## 启用内置工具的条件 {#what-turns-a-built-in-tool-on}

须满足所有层级的条件，模型才能使用内置工具：

1. **聊天采用原生模式**，且请求来自聊天界面。API 请求如果未携带 `session_id`，则无法使用内置工具。
2. **模型的内置工具能力已开启**。在 **工作区 > 模型**或管理员区域的 **设置 > 模型**中，打开 **能力**即可设置。关闭后，模型无法使用任何内置工具。若 **预加载文件**仍开启，附件会继续预加载，但模型无法搜索更多文件。
3. **工具类别已开启**，可在模型的 **内置工具**一行设置。除了 **可视化**，所有类别均默认开启。
4. **实例已开启对应功能**，如网页搜索或笔记。类别开关只能关闭原本可用的工具。
5. **用户拥有对应的 `features.*` 权限**（管理员始终通过检查）。对某个用户关闭某项功能后，模型无法代其调用相应工具。`features.memories` 也控制 [记忆系统上下文](/features/memory/#memory-system-context)。
6. **网页搜索、图像生成、视频生成和代码解释器须在当前聊天中启用**，开关位于消息输入框。若要在每个新聊天中启用，请在模型编辑器的 **默认功能**下开启。用户仍可逐个关闭。

![模型编辑器中的内置工具类别](/images/features/plugin/tools/builtin_tools.png)

| 类别（模型编辑器） | 工具 | 实例功能 | 用户权限 |
| :--- | :--- | :--- | :--- |
| **时间与计算** | `get_current_timestamp` | | |
| **询问用户** | `ask_user` | | |
| **记忆** | `search_memories`, `list_memory_paths`, `read_memory_path`, `list_memories`, `update_memory` | 记忆 | `features.memories` |
| **聊天记录** | `search_chats`, `view_chat` | | |
| **用户** | `search_users` | | |
| **笔记** | `search_notes`, `view_note`, `manage_note` | `ENABLE_NOTES` | `features.notes` |
| **知识库** | 知识库工具，或 `kb_exec` | | |
| **文件** | `list_chat_files`, `query_chat_files`, `grep_chat_files`, `view_file`, `display_file` | | `chat.file_upload` |
| **频道** | `search_channels`, `search_channel_messages`, `view_channel_message` | `ENABLE_CHANNELS` | `features.channels` |
| **通知** | `notify` | `ENABLE_USER_WEBHOOKS` | `features.webhooks` |
| **网页搜索** | `search_web`, `fetch_url` | 网页搜索 | `features.web_search` |
| **图像生成** | `generate_image` | 图像生成或编辑 | `features.image_generation` |
| **视频生成** | `generate_video` | 视频生成 | `features.video_generation` |
| **代码解释器** | `execute_code` | 代码解释器 | `features.code_interpreter` |
| **待办事项** | `write_todos` | | |
| **任务** | `search_tasks`, `manage_task` | `ENABLE_TASKS` 和文件夹 | `features.folders` |
| **自动化** | `manage_automation`, `list_automations` | `ENABLE_AUTOMATIONS` | `features.automations` |
| **日历** | `list_calendars`, `search_calendar_events`, `manage_calendar_event` | `ENABLE_CALENDAR` | `features.calendar` |
| **子代理** | `delegate_task`, `send_message`, `timer` | `ENABLE_SUBAGENTS` | `features.subagents` |
| **技能** | `view_skill`, `read_skill_file`, `grep_skill_files`, `update_skill_files`, `create_skill` | | 使用 `create_skill` 需要技能工作区访问权限 |
| **创建工具** | `create_tool` | `ENABLE_TOOLS` | **工具访问** |
| **创建模型** | `manage_model` | | **模型访问** |
| **可视化**（默认关闭） | `render_visualization` | | |

以下工具没有单独的类别：`run_program`（[程序化工具调用](#programmatic-tool-calling)）、`search_tools` 和 `call_tool`（[工具搜索](#tool-search)），以及 `play_animation`（[语音头像](#voice-avatar)）。

**输入开销**。无论模型是否调用工具，聊天界面的每次请求都会携带所有已启用内置工具的定义，增加每条消息的输入量。要减少开销，可以关闭模型不需要的类别，开启 [工具搜索](/features/tools/#tool-search)及 **延迟加载内置工具**，或关闭 **内置工具**能力。常见关闭理由包括模型无法正确处理 `tools` 参数、希望模型只使用预加载的上下文、限制它访问记忆、聊天和知识库，或节省上下文空间。注重隐私的模型可以关闭 **记忆**和 **聊天记录**，知识库机器人则可以只保留 **知识库**和 **时间与计算**。

**笔记聊天采用独立规则**。从笔记打开的聊天是类型为 `note` 的内部聊天。即使模型的 **笔记**类别关闭，仍会加载笔记工具（实例开关和 `features.notes` 仍适用）。即使没有界面会话、函数调用设为旧版，或模型的 **内置工具**能力关闭，也会启用整套内置工具。各类别自己的启用条件仍然适用。对于管理员，`view_note` 和 `manage_note` 均跳过所有者和授权检查。用户当前打开的笔记页面上的全部文件，也会作为检索上下文加入该聊天中的每条消息。

每次加载应用时，Open WebUI 都会从浏览器检测并保存时区，时间工具无需额外配置即可给出本地时间。

## 网页搜索 {#web-search}

实例已启用网页搜索、模型有 **网页搜索**能力、聊天中的 **网页搜索**开关已打开时可用。参见 [网页搜索](/features/web-search/)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `search_web`：搜索公开网页，适用于时事或文档未涵盖的话题 | `query`（必填）、`count`（默认使用管理员的 `WEB_SEARCH_RESULT_COUNT`，不得超过管理员设置的上限） | `{title, link, snippet}` 数组 |
| `fetch_url`：打开 URL 并使用网页加载器提取文本 | `url`（必填） | 纯文本。除非管理员设置 `WEB_FETCH_MAX_CONTENT_LENGTH`，否则不截断 |

## 知识库 {#knowledge}

有可搜索的知识时，模型使用 **知识库**类别的工具，文档不会直接注入提示词。在原生模式下，绑定到模型或文件夹的知识库始终不会被注入，模型必须调用这些工具。具体提供哪些工具取决于是否绑定了知识：

| 工具 | 有绑定知识 | 无绑定知识 | 作用 |
| :--- | :---: | :---: | :--- |
| `list_knowledge` | 是 | 否 | 列出已绑定的知识库及其文件数、单独文件和笔记，或分页列出某个知识库的文件 |
| `search_knowledge_bases` | 否 | 是 | 按名称或描述查找知识库，或通过空查询列出知识库 |
| `query_knowledge_bases` | 否 | 是 | 根据语义相似度搜索知识库的名称和描述 |
| `search_knowledge_files` | 仅限已绑定项 | 所有可访问项 | 按文件名搜索文件 |
| `query_knowledge_files` | 仅限已绑定项 | 所有可访问项 | 通过检索流程搜索文件内容，已绑定的笔记则返回全文 |
| `grep_knowledge_files` | 仅限已绑定项 | 所有可访问项 | 搜索精确文本或正则表达式，返回匹配行及其行号 |
| `view_file` | 已绑定知识库或文件时 | 是 | 按字符分页或按行号范围读取文件 |
| `display_file` | 已绑定知识库或文件时 | 是 | 在聊天中内嵌显示文件，可指定页码或幻灯片 |
| `view_note` | 已绑定笔记时 | 否 | 读取笔记。每个聊天也可通过独立的 **笔记**类别提供此工具 |

“已绑定知识”汇总三个来源并去重：在模型编辑器中绑定的知识、聊天所属 [文件夹](/features/folders/)绑定的知识，以及聊天中附加的知识库和笔记（仅当模型的 **预加载文件**能力关闭时计入，否则内容已在对话中）。参见 [模型可以搜索哪些知识？](/features/knowledge/knowledge-bases#which-knowledge-can-the-model-search)。

模型会收到已绑定项的信息。类别开启且存在绑定项时，用户消息后会附加隐藏的 `list_attached_knowledge` 工具结果，包含 `<attached_knowledge>` 块，列出模型和文件夹的各绑定项的类型、ID、名称及来源。这个块不列出聊天附件，因为每条用户消息会自行列出附件。未绑定任何项或续写回复时会省略该块。模型可以用这些 ID 配合 `list_knowledge` 分页查看单个知识库，或将 `search_knowledge_files` 限定到该知识库。`query_knowledge_files` 在同一个排序流程中检索全部已绑定知识，因此不同知识库的片段会竞争同一组结果名额。

**访问权限取决于聊天用户**。用户必须是所有者、管理员或获得读取授权，才能访问模型绑定的知识库和笔记。系统会静默忽略不可读取的项。因此，如果共享模型绑定了某个管理员的私有知识库，其他用户必须获得读取权限才能查到结果。直接绑定到模型的单个文件会与所有可用该模型的用户共享，绑定时会按模型作者的权限检查文件。

**引导模型使用工具**。可在系统提示词中添加指令，例如：“当用户提问时，先用 list_knowledge 确认可用知识，再用 query_knowledge_files 搜索相关知识库，最后作答。如果未绑定任何知识，请先用 search_knowledge_bases 执行空查询。”未绑定知识时，先用 `search_knowledge_bases` 执行空查询。如果 `query_knowledge_files` 仍无结果，文件可能尚未生成嵌入，也可能已开启 **始终使用全文**或文件的 **全文**开关。全文模式跳过嵌入，因此语义搜索没有结果。对于较小的文档，在聊天中附加文档并开启 **全文**与 **预加载文件**可注入全文。原生模式下，模型或文件夹绑定的知识始终不会被注入。

### 语义搜索还是精确搜索？ {#semantic-or-exact-search}

| | `query_knowledge_files` | `grep_knowledge_files` |
| :--- | :--- | :--- |
| **匹配方式** | 按含义匹配，开启 [`ENABLE_RAG_HYBRID_SEARCH`](/reference/env-configuration#enable_hybrid_search) 时使用 BM25 和重排序，否则只做向量搜索 | 匹配精确文本，自动识别正则表达式（`error\|warn`、`version \d+`） |
| **返回值** | 相关片段 | 匹配行，带文件 ID、文件名和从 1 开始的行号 |
| **适用场景** | “文档如何描述 X？” | “找出所有提到 `OPENAI_API_KEY` 的位置” |
| **上限** | 由 `count` 实参设置（默认 5） | 50 个匹配项（[`KNOWLEDGE_GREP_MAX_MATCHES`](/reference/env-configuration#knowledge_grep_max_matches)） |

通常先用 `query_knowledge_files` 找到文档，再用 `grep_knowledge_files` 定位行，最后通过 `view_file` 的按行模式读取前后文。

`view_file` 有两种模式。按字符分页使用 `offset` 和 `max_chars`（默认 10000、上限 100000，分别由 [`VIEW_FILE_DEFAULT_MAX_CHARS`](/reference/env-configuration#view_file_default_max_chars) 和 [`VIEW_FILE_MAX_CHARS`](/reference/env-configuration#view_file_max_chars) 设置）。还有剩余内容时返回 `next_offset`。开启 `line_numbers` 后，按 `next_offset` 逐页读取，每个字符恰好读取一次。按行模式使用 `start_line` 和 `end_line`（从 1 开始，包含端点），覆盖按字符分页，始终显示行号。仅指定 `end_line` 时从第 1 行读取，仅指定 `start_line` 时返回 100 行。指定范围时，在计入行号前缀后，读取到 `VIEW_FILE_MAX_CHARS` 内能容纳的最后一个完整行。如果首行已超过上限，就会截断，可用按字符分页读取剩余部分。截断的响应带有 `truncated: true`，还有剩余行时也带有 `next_start_line`。

### 通过 `kb_exec` 使用类 shell 的访问方式 {#kb_exec}

将 [`ENABLE_KB_EXEC`](/reference/env-configuration#enable_kb_exec) 设为 `True` 后，模型会获得 `kb_exec`，以类似文件系统的方式访问知识库。此实验功能默认关闭，建议原生模式下能力较强的模型使用，尤其是擅长用 shell 思路工作且能可靠串联 `ls`、`grep` 和 `cat` 的前沿模型。这对它们通常比调用许多专用工具更可靠。旧版模式下此设置无效。

它替代 `list_knowledge`（`ls`）、`search_knowledge_files`（`find`）、`grep_knowledge_files`（`grep`）和 `view_file`（`cat`、`head`、`tail`、`sed`）。始终还会提供 `query_knowledge_files` 和 `display_file`。附加笔记时还会提供 `view_note`（`kb_exec` 只处理文件）。没有附加知识时还会提供 `query_knowledge_bases` 和 `search_knowledge_bases`。

| 命令 | 用途 |
| :--- | :--- |
| `ls`、`ls <dir>/`、`ls -a` | 列出当前层级、子目录或所有文件的完整路径 |
| `ls -t`、`ls -S`、`ls -r` | 最新的优先、最大的优先，或反转当前排序 |
| `tree`、`tree <dir>/` | 递归显示目录树 |
| `cat -n <file>` | 读取文件，可选显示行号 |
| `head -N <file>` / `tail -N <file>` | 读取开头或末尾的 N 行 |
| `sed -n '<a>,<b>p' <file>` | 读取第 `<a>` 至第 `<b>` 行 |
| `grep "<pattern>" [<dir>/\|<file>\|*.ext]` | 精确文本或正则搜索。`-i` 忽略大小写，`-l` 只返回文件名，`-c` 返回匹配数 |
| `find [<dir>/] "<glob>"` | 按 glob 模式查找文件，支持与 `ls` 相同的排序参数 |
| `wc <file>` | 统计行数、词数和字符数 |
| `stat <file>` | 查看文件元数据 |

每次调用支持一条管道，可以组合命令，例如 `grep "auth" | head -5`、`grep -l "TODO" docs/` 或 `find docs/ "*.md" | head -10`。可用相对于知识库根目录的路径（`docs/api/auth.md`）、文件名（`auth.md`，同名文件出现在多处时会报歧义错误），或 `ls`、`find`、`grep` 返回的文件 ID 指定文件。默认按路径排序，除非指定 `-t`、`-S` 或 `-r`。因此，`ls -tr` 将最旧的文件排在前面，`ls -a -t | head -20` 可查看最近发生的变更。

未附加知识时，`ls` 会列出用户可读的知识库。附加知识后，只列出所附知识库，并在 **附加文件** 下列出所附单个文件。笔记不会列出。可通过 `view_note` 读取附加笔记，或通过 `query_knowledge_files` 查找。仅附加笔记时，`ls` 返回 `No knowledge bases found.` 系统会略去用户不可读的文件。一次调用的整条管道最多返回 30,000 个字符（[`KB_EXEC_MAX_OUTPUT_CHARS`](/reference/env-configuration#kb_exec_max_output_chars)），并提示模型缩小范围。若 `grep` 涉及超过 200 个文件（[`KB_EXEC_MAX_GREP_FILES`](/reference/env-configuration#kb_exec_max_grep_files)），系统会拒绝执行并提示缩小范围。`grep` 最多返回 50 行。只有 `kb_exec` 能完整反映界面中创建的目录结构。

若要为不同知识库引导模型，请在系统提示词中写明库名与首选工具。正文和 PDFs 适合使用 `query_knowledge_files`，提取文本不完善时仍能按含义匹配。代码、配置和日志适合使用 `kb_exec`，可返回精确匹配的行。例如：“这里附加了两个知识库。Handbook 是 PDF 文档，有相关问题时使用 query_knowledge_files。Codebase 是源文件，使用 kb_exec（grep、cat、ls）定位和读取代码原文。”未启用 `kb_exec` 时，可按同样原则分别选用 `query_knowledge_files` 与 `grep_knowledge_files`。

### 知识工具参数 {#knowledge-tool-parameters}

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `list_knowledge` | `knowledge_id`（可选，分页查看单个知识库的文件）、`skip`（默认 0）、`count`（默认 50，最多 200） | `{knowledge_bases: [{id, name, description, file_count, files: [{id, filename}]}], files: [{id, filename, updated_at}], notes: [{id, title}]}`。传入 `knowledge_id` 时，知识库还包含 `files_skip`、`files_count`、`files_total` 和 `has_more` |
| `query_knowledge_bases` | `query`（必填）、`count`（默认 5） | 按相似度排序的 `{id, name, description}` 数组 |
| `search_knowledge_bases` | `query`（默认为空，列出可访问的知识库）、`count`（默认 5）、`skip`（默认 0） | `{id, name, description, file_count}` 数组 |
| `query_knowledge_files` | `query`（必填）、`knowledge_ids`（可选，未附加知识时用于选择知识库，已有附件时搜索所附知识）、`count`（默认 5） | 片段数组，元素如 `{content, source, file_id, distance?}`。命中的笔记包含 `{note_id, type: "note"}` |
| `search_knowledge_files` | `query`（必填）、`knowledge_id`（可选）、`count`（默认 5）、`skip`（默认 0） | `{id, filename, knowledge_id, knowledge_name}` 数组 |
| `grep_knowledge_files` | `pattern`（必填，自动识别正则表达式）、`file_id`（可选，限定单个文件）、`case_insensitive`（默认 false）、`count_only`（默认 false） | 匹配行及文件 ID、文件名和行号，默认上限为 50 |
| `view_file` | `file_id`（必填）、`offset`（默认 0）、`max_chars`（默认 10000，上限 100000）、`line_numbers`（默认 false）、`start_line` / `end_line`（可选，覆盖 `offset`/`max_chars`） | `{id, filename, content, updated_at, created_at}`。可访问的知识库包含该文件时还返回 `knowledge_id` 和 `knowledge_name`。分页时还返回 `truncated`、`total_chars` 和 `next_offset`，按行读取时还返回 `total_lines`、`showing_lines` 和 `next_start_line` |
| `display_file` | `path`（必填，文件 ID 或 `/api/v1/files/<file_id>/content`）、`page`（可选，1 为起始编号，指定 PDF、DOCX 或 PPTX 预览的页或幻灯片） | `{type, source, exists, displayed, path, name, content_type}`，文件会直接显示在聊天中 |
| `kb_exec` | `command`（必填）：使用上方的命令，可通过管道组合 | 纯文本输出 |

## 聊天附件 {#files}

使用 **文件** 类别的工具，智能体可以按需读取文件内容，无需把上传文件的文本放入提示词。仅当聊天含有附件、模型开启 **文件上传** 并关闭 **预加载文件**，且用户具有 `chat.file_upload` 权限时，才会提供这些工具。开启 **预加载文件** 时，内容已包含在对话中。关闭 **预加载文件** 还能让提示词前缀保持可缓存，参见 [提示词缓存](/features/models/prompt-caching)。这些工具只处理聊天附件，不处理知识库。

模型可以像使用知识库一样处理文件：用 `list_chat_files` 查看有哪些文件，用 `query_chat_files` 按含义搜索，用 `grep_chat_files` 搜索文字原文，用 `view_file` 读取段落。`query_chat_files` 返回的片段会显示为引用。读取之前会重新检查用户对各文件的访问权限。

| 工具 | 用途 |
| :--- | :--- |
| `list_chat_files` | 列出聊天中的文件及其 ID、文件名、内容类型和大小 |
| `query_chat_files` | 对附件或指定 ID 的单个文件执行语义搜索，返回带引用的片段 |
| `grep_chat_files` | 执行精确文本或正则搜索，返回匹配行及文件 ID 和行号，或返回每个文件的匹配数。最多返回 50 个匹配项（[`KNOWLEDGE_GREP_MAX_MATCHES`](/reference/env-configuration#knowledge_grep_max_matches)） |
| `view_file` | 读取一个附件，参数和限制与知识工具相同 |
| `display_file` | 直接在聊天中显示附件 |

## 图像和视频 {#images-and-video}

`generate_image` 要求实例开启图像生成或编辑，模型开启 **图像生成** 能力和类别，用户具有 `features.image_generation` 权限，且当前聊天开启 **图像生成**。生成需要 `ENABLE_IMAGE_GENERATION`，编辑需要 `ENABLE_IMAGE_EDIT`。`generate_video` 在 **视频生成** 下受类似条件限制，并需要 `ENABLE_VIDEO_GENERATION`。参见 [图像](/features/images/)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `generate_image`：根据提示词生成图像，或编辑源图像 | `prompt`（必填）、`size`（可选，`WIDTHxHEIGHT`，例如 `1536x1024`，省略则使用默认值）、`image_urls`（源图像的 URLs，或所选终端中的绝对文件路径）。编辑启用时可用 `image_urls`，生成禁用时必填 | `{status, message, images}`，自动显示。选中终端时，各图像还包含 `machine_path` |
| `generate_video`：根据提示词生成视频，可选用图像作为起始画面 | `prompt`（必填）、`seconds`（可选）、`size`（可选）、`image_url`（可选，起始图像） | `{status: "success", videos}`，在聊天中显示 |

## 代码解释器 {#code-interpreter}

启用条件为实例开启代码解释器（[`ENABLE_CODE_INTERPRETER`](/reference/env-configuration#enable_code_interpreter)，默认开启），模型具备该能力，用户具有 `features.code_interpreter` 权限，且当前聊天开启 **代码解释器**。参见 [代码执行与产物](/features/chat/code-execution#code-interpreter)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `execute_code`：在沙箱中运行代码 | `code`（必填） | `{status, stdout, stderr, result}` |

## 程序化工具调用 {#programmatic-tool-calling}

管理员开启 [程序化工具调用](/features/tools/#programmatic-tool-calling) 后，原生模式下开启了 **内置工具** 的所有模型和用户均可使用此工具。此工具没有独立类别。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `run_program`：运行一小段 Python 程序来调用当前聊天中的其他工具 | `code`（必填）、Python，通过 `await tools["name"](argument=value)` 调用各工具 | `{status, stdout, stderr, result}` |

## 记忆 {#memory}

需要实例开启记忆，模型开启 **记忆** 能力和类别，且用户具有 `features.memories` 权限。子代理和内部运行不会收到修改记忆的工具。参见 [记忆](/features/memory/)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `search_memories`：搜索用户的记忆 | `query`（默认 `""`）、`count`（默认 5）、`type`（默认 `all`）、`path`、`memory_id` | `{id, type, path, content, created_at, updated_at}` 数组 |
| `list_memory_paths`：列出存放记忆的路径 | `query`（默认 `""`）、`count`（默认 100）、`type`（默认 `all`） | 路径 |
| `read_memory_path`：读取指定路径下的记忆 | `path`（必填）、`count`（默认 50）、`type`（默认 `all`）、`include_children`（默认 `true`） | 该路径下的记忆 |
| `list_memories`：列出聊天可用的记忆。文件夹中的聊天可用用户记忆和该文件夹的记忆 | 无 | `{id, type, path, content, created_at, updated_at}` 数组 |
| `update_memory`：批量修改记忆 | `operations`（必填，由 `add`、`replace`、`move` 或 `remove` 条目组成） | 各项操作的结果 |

## 笔记 {#notes}

需要开启 `ENABLE_NOTES` 和模型的 **笔记** 类别（笔记聊天不受类别开关限制），且用户具有 `features.notes` 权限。所有聊天都会提供这些工具，无论是否附有知识。读取工具可访问用户有权读取的笔记，`manage_note` 还需要写入权限。参见 [笔记](/features/notes/#agentic-note-management)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `search_notes`：按标题和内容搜索用户的笔记 | `query`（必填）、`count`（默认 5）、`start_timestamp`、`end_timestamp` | `{id, title, snippet, page_id, page_title, url, updated_at}` 数组，包含最匹配页面的摘录和链接 |
| `view_note`：读取一页，或整份笔记及其页面列表 | `note_id`（必填）、`page_id`（可选，省略则读取整份笔记） | `{id, title, content, page_id, page_title, pages: [{id, title, parent_id}], updated_at, created_at}`。未提供 `page_id` 时，`content` 在各自的标题下包含所有页面的内容 |
| `manage_note`：创建私有笔记或更新单页 | 见下文 | 见下文 |

`manage_note` 参数：`method`（必填，`create` 或 `update`）；`note_id`（更新时必填）；`page_id`（笔记有多个页面时必填）；`title`（创建时必填，更新时可选）；`content`（使用 `title` 创建时必填，更新时为整页新的 markdown）；`operations`（更新时可选）。

`manage_note` 每次编辑一页。模型必须在同一次回复中先用 `view_note` 读取该页。如果页面在读取后发生变化，编辑会被拒绝。传入完整的 `content` 会替换整页，省略的内容会丢失。传入 `replace_text` 操作只会修改页面的一部分。每项操作可通过以下两种方式之一指定要修改的文本：

- **按文本：** `{"action": "replace_text", "find", "content", "occurrence", "replace_all"}`。`find` 按字面匹配，区分大小写。若有多个匹配项，`occurrence` 选择其中一项（从 0 开始计数），`replace_all: true` 替换全部。两者均未指定时不作修改，错误会列出所有匹配项。
- **按位置：** `{"action": "replace_text", "start", "end", "content", "expected"}`。`start` 和 `end` 是原始 Markdown 文本中的字符偏移量，从零开始计数，不含结束位置。该文本由 `view_note` 返回。同一请求中的范围不得重叠。即使前面的操作改变了长度，所有操作也仍使用原始偏移量。可选的 `expected` 指定该范围当前的文本。不匹配时拒绝编辑。`replace_range` 是此形式的弃用别名。

`{"action": "replace", "content": ...}` 会替换整页。要将 `red blue` 改为 `green navy`：

```json
[
  {"action": "replace_text", "start": 0, "end": 3, "expected": "red", "content": "green"},
  {"action": "replace_text", "start": 4, "end": 8, "expected": "blue", "content": "navy"}
]
```

创建时返回 `{status: "success", id, title, created_at}`。更新时返回 `{status: "success", id, page_id, title, updated_at, applied_operation_count, applied_ranges}`。错误包含机器可读的 `code`：`not_found`、`write_access_denied`、`read_required`（未在同一次回复中先用 `view_note` 读取该页）、`page_conflict`（多页笔记未提供 `page_id`，或者页面已删除或在读取后发生变化）、`text_not_found`、`ambiguous_match`、`invalid_find`、`invalid_occurrence`、`invalid_range`、`range_out_of_bounds`、`expected_mismatch`、`overlapping_operations`、`content_required` 等。`ambiguous_match` 错误包含 `matches`，每项均含 `start`、`end` 和 `context`（匹配内容及其两侧各最多 50 个字符）。

## 聊天历史 {#chat-history}

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `search_chats`：在聊天标题和消息中搜索文本，跳过当前聊天。所有词都须匹配，顺序不限，优先返回完整短语匹配 | `query`（必填）、`count`（默认 5）、`start_timestamp`、`end_timestamp` | `{id, title, snippet, updated_at}` 数组。仅标题匹配时，`snippet` 为 `Title match: <title>` |
| `view_chat`：按 ID 读取聊天消息 | `chat_id`（必填） | `{id, title, messages: [{role, content}], updated_at, created_at}`。设置 [`VIEW_CHAT_MAX_CHARS`](/reference/env-configuration#view_chat_max_chars) 后，返回不超过该字符数上限的最新消息，以及 `truncated: true`、`total_messages` 和 `returned_messages` |

## 用户 {#users}

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `search_users`：按姓名或邮箱查找用户。模型可以提及找到的用户。每位被提及且有权查看聊天的用户都会收到一条 [收件箱](/features/chat/#inbox)通知，点击即可打开聊天并定位到该回复 | `query`（必填）、`count`（默认 5，最多 20） | `{id, name, email, mention}` 数组。模型将 `mention` 复制到回复中 |

## 频道 {#channels}

需要 `ENABLE_CHANNELS` 和 `features.channels`。参见 [频道](/features/channels/)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `search_channels`：按名称或描述查找可访问的频道 | `query`（必填）、`count`（默认 5） | `{id, name, description, type}` 数组 |
| `search_channel_messages`：搜索可访问频道中的消息 | `query`（必填）、`count`（默认 10）、`start_timestamp`、`end_timestamp` | `{channel_id, channel_name, message_id, content_snippet, is_thread_reply, parent_id, created_at}` 数组 |
| `view_channel_message`：查看消息。若为讨论串的首条消息，则按顺序附上回复 | `message_id`（必填） | `{id, channel_id, channel_name, content, user_id, is_thread_reply, parent_id, reply_count, created_at, updated_at}`，以及可用时的 `user_name` 和 `replies` |

## 待办事项 {#to-dos}

清单保存在聊天中，因此需要已保存的聊天。临时聊天无法使用。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `write_todos`：创建或更新聊天的待办清单。每次调用都会替换整个清单 | `todos`（必填）：每项包含 `content`、可选的 `id` 和 `status`（`pending`、`in_progress`、`completed` 或 `cancelled`，默认 `pending`） | `{todos: [...], summary: {total, pending, in_progress, completed, cancelled}}` |

## 任务 {#tasks}

需要 [`ENABLE_TASKS`](/reference/env-configuration#enable_tasks)、已启用的文件夹功能和 `features.folders`。参见 [文件夹任务](/features/folders/)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `search_tasks`：按标题或编号（如 `#12`）搜索用户有权打开的任务 | `query`（可选）、`folder`（可选，填写名称。留空时搜索聊天所在的文件夹，聊天不在文件夹内时搜索所有文件夹）、`status`（`backlog`、`todo`、`in_progress`、`waiting`、`done` 或 `canceled`）、`assignee`（`me`）、`tag`、`count`（默认 10，最多 50） | `{number, folder, title, status, priority, assignee, due_date, tags, url}` 数组 |
| `manage_task`：查看、创建或更新任务。未提供编号时，查看和更新操作使用发起此聊天的任务 | `method`（必填：`view`、`create` 或 `update`）、`number`（可选）、`folder`（可选，填写名称。留空表示聊天所在的文件夹）、`task`（`title`、`description`、`status`、`priority`（`urgent`、`high`、`medium` 或 `low`）、`assignee`（姓名、邮箱或 `me`）、`due_date`（`YYYY-MM-DD`）、以逗号分隔的 `tags`）。创建需要标题和可写入的文件夹。更新只修改指定字段。传入空值会清除优先级、负责人、截止日期或标签 | 任务摘要。查看操作还返回 `description` |

## 自动化 {#automations}

需要 `ENABLE_AUTOMATIONS` 和 `features.automations`。参见 [自动化](/features/automations/)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `manage_automation`：创建、更新、暂停、恢复或删除自动化。新的代码动作会先运行一次作为预览，失败时不保存。删除会移除运行历史 | `method`（必填：`create`、`update` 或 `delete`）、`id`（删除时必填，在自动化运行之外更新时也必填）、`automation`（`name`、`action`、`triggers`、`folder_id`、`expires_at`、`next_run_at`、`is_active`）。创建需要 `name` 和 `action`：提示词 `{type: "prompt", prompt, new_chat}` 或代码 `{type: "code", code, args, new_chat}`。`triggers` 包含按用户本地时间设置的 `{rrule}` 计划。手动运行时省略此项。`folder_id` 将生成的聊天归入用户的某个文件夹。`expires_at` 接受持续时间（如 `8h`）或带时区的 RFC 3339 时间。更新时，`is_active` 控制暂停或恢复，空白的 `folder_id` 保留文件夹，`null` 清除文件夹，空的 `expires_at` 取消到期时间，`triggers: []` 移除计划但保留 webhook | 自动化及接下来的运行时间。新的代码动作还会返回预览。删除返回状态和消息 |
| `list_automations`：列出用户的自动化 | `status`（可选，`active` 或 `paused`）、`folder_id`（可选，用户的某个文件夹，留空则列出全部）、`count`（默认 10） | `{automations: [{id, name, folder_id, action_type, snippet, model_id, target, schedules, webhook, is_active, last_run_at, next_runs}], total}` |

## 日历 {#calendar}

需要 `ENABLE_CALENDAR` 和 `features.calendar`。参见 [日历](/features/calendar/)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `list_calendars`：列出用户可查看的日历，包括共享日历 | 无 | `{calendars: [{id, name, color, is_default, writable}]}` |
| `search_calendar_events`：按文本和日期范围搜索日程，重复日程每次发生都单独列出 | `query`（可选）、`start` 和 `end`（可选的日期时间字符串，如 `"2026-04-20 00:00"`）、`count`（默认 10） | `{events: [{id, calendar_id, title, description, start, end, rrule, all_day, location, color, is_cancelled}], total}` |
| `manage_calendar_event`：创建、更新或删除日程或提醒。对重复日程的更改适用于整个系列。删除无法撤销 | `method`（必填：`create`、`update` 或 `delete`）、`id`（更新或删除时）、`event`（`title`、`start`、`end`、`description`、`calendar_id`、`all_day`、`location`、`reminder_minutes`、`rrule`、`is_cancelled`）。创建需要 `title` 和 `start`。`calendar_id` 默认为用户的默认日历，`all_day` 默认为 false，带时间的日程若没有 `end` 则持续一小时，`reminder_minutes` 默认为 10（`0` 表示在日程开始时提醒，`-1` 表示不提醒）。使用 RFC 5545 `rrule`，例如 `FREQ=WEEKLY;BYDAY=MO,WE`。空值停止重复 | 日程详情，删除时返回状态和消息 |

## 技能 {#skills}

模型可以看到用户有权读取的技能，并按需加载。选中的技能会在模型回答前加载。使用工作区技能时提供 `update_skill_files`，而 `create_skill` 要求用户拥有工作区技能权限。没有技能工具时，仅注入每项选中技能的前 100,000 个字符。参见 [技能](/features/skills/#skill-tools)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `view_skill`：加载技能的 `SKILL.md` 和文件列表 | `id`（必填） | `{id, name, content, next_offset, files: [{path, size, encoding}]}`，文件列表被截短时还会返回 `notice`。`content` 包含完整的 `SKILL.md`，上限为 **技能读取上限**（默认 20,000 个字符）。超长时按 **技能预览长度** 返回开头部分（默认 5,000 个字符），并带有 `next_offset`。终端技能返回 `{name, description, directory, content, next_offset, resources}` |
| `read_skill_file`：读取单个文件，长文本可分页 | `id`（必填）、`path`（必填）、`offset`（默认 0）、`max_chars`（默认 10000，上限为 **技能读取上限**） | `{path, content, next_offset}`。二进制文件返回 `{path, size, encoding, url}`。终端技能仅支持 `path: "SKILL.md"` |
| `grep_skill_files`：搜索技能的文本文件并返回摘录 | `id`（必填）、`pattern`（必填，字面文本或 RE2 正则表达式，自动识别，最多 4,096 个字符）、`path`（可选，限定为一个文件）、`case_insensitive`（默认 true）、`max_results`（默认 10，范围 1 到 30） | `{matches: [{path, offset, match_length, section, section_offset, excerpt}], total_matches, truncated}`，共计最多 6,000 个字符。省略部分摘录时，还会返回 `notice`、`omitted_matches` 和 `omitted_matches_truncated`。此工具不会创建版本 |
| `update_skill_files`：保存写入、移动和删除操作，为用户可编辑的技能生成新版本（仅限文本文件） | `id`（必填）、`operations`（必填，条目为 `{op: "put", path, content}`、`{op: "move", path, destination}` 或 `{op: "delete", path}`）、`commit_message`（可选） | `{id}`。技能在读取后发生变化时返回 `{error: {code: "version_conflict", message}}` |
| `create_skill`：创建私有技能 | `id`、`name`、`content`（均为必填。`content` 为完整的 `SKILL.md`，其 frontmatter 包含 `name` 和 `description`）、`files`（可选的 `{path, content}` 文本文件）、`commit_message`（可选） | `{id, url}` |

## 创建工具 {#tool-creation}

需要 [`ENABLE_TOOLS`](/reference/env-configuration#enable_tools) 和用户的 **工具访问**权限。保存时会像其他 [工作区工具](/features/tools/#install-a-tool)一样在服务端运行模块，开启 [工具沙箱](/features/tools/#tool-sandbox) 时除外。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `create_tool`：在聊天中创建私有的 Python 工作区工具 | `id`（必填，小写 Python 标识符）、`name`、`description`、`content`（均为必填，完整源代码须含 `Tools` 类） | `{id, url}`，失败时返回 `{error}` |

## 创建模型 {#model-creation}

需要用户的 **模型访问**权限。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `manage_model`：查看、创建或更新工作区模型 | `method`（`view`、`create` 或 `update`）、`id`（查看或更新当前模型时省略）、`model`（要设置的字段）、`commit_message`（更新时可选） | 查看返回模型的字段。创建和更新返回其 ID 和编辑器 URL，创建时还返回聊天 URL |

`manage_model` 可使用 ID、名称和系统提示词创建私有模型，也可更新指定字段，包括工具、技能和知识。列表会替换原有列表。查看或更新均需写入权限。模型在查看后发生变化时，须再次查看后才能更新。

## 时间 {#time}

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `get_current_timestamp`：返回当前 UTC 时间和 ISO 日期，可按需偏移 | `days_ago`、`weeks_ago`、`months_ago`、`years_ago`（均默认为 0） | `{current_timestamp, current_iso, calculated_timestamp, calculated_iso}`。个人资料包含有效时区时，还返回 `user_local_iso`、`calculated_local_iso` 和 `user_timezone` |

## 询问用户 {#ask-user}

子代理无法使用此工具。频道没有可用于提问的浏览器标签页，因此也无法使用。已保存聊天中的待答问题保存在消息上，重新加载后仍会保留。在 [临时聊天](/features/chat/#temporary-chat)中，问题会在即时对话框中打开。提问均无需 [工具审批](/features/tools/#tool-approval)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `ask_user`：暂停回复，在消息框上方显示问题卡片。每轮只能调用一次，且必须是该轮唯一的工具调用 | `questions`（必填，1 到 3 个 `{id, header, question, options}` 条目。每个问题包含 2 到 3 个 `{label, description}` 选项，可分别设置 `allow_other`）、`allow_other`（默认 `true`）、`timeout_ms`（默认 `120000`，取值限制在 60000 到 240000 之间） | 以问题 ID 为键的 `{status: "answered", answers}`，超时时返回 `{status: "cancelled", answers: {}}`。关闭卡片会返回拒绝错误 |

## 子代理 {#sub-agents}

需要 [`ENABLE_SUBAGENTS`](/reference/env-configuration#enable_subagents)（默认关闭）和 `features.subagents`。此类别也控制 `timer`。子代理自身无法使用 `delegate_task` 或 `timer`。临时聊天无法使用这些工具。参见 [子代理](/features/chat/agent-tools#sub-agents)和 [定时器](/features/chat/agent-tools#timers)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `delegate_task`：将单项明确任务交给并行运行的子代理，其工具与当前模型相同 | `task`（必填）、`context`（可选的决定、发现或路径）、`file_ids`（可选，从父聊天传递附件。省略则子代理收不到文件。传入父聊天未附带的 ID 会使调用失败）、`model_id`（可选，为该模型配置的子代理模型之一，仅在配置了子代理模型时提供）、`title`（可选，3 到 6 个词） | 在已保存聊天中返回 `{status: "dispatched", delegation_id, subagent_chat_id, mode, task}`，结果稍后发布到聊天。在频道或自动化运行中返回文本形式的最终回答，以 [`SUBAGENTS_MAX_OUTPUT`](/reference/env-configuration#subagents_max_output) 为截断上限。错误以 `Error: ...` 返回 |
| `send_message`：向该用户的另一个聊天发送消息，例如子代理或父聊天（仅已保存的聊天） | `chat_id`（必填）、`message`（必填） | `Sent.`，聊天不存在、目标为当前聊天或目标正等待用户时返回 `Error: ...` |
| `timer`：设置一次性定时器，稍后向当前聊天发送提示词 | `prompt`（必填）、`at`（必填，为 `10s`、`5m`、`1h`、`2d`、`+10s`、`in 10 seconds`，或带时区且在未来的 RFC 3339 时间）、`cancel_on`（可选，`chat.read`、`chat.user_message`） | `{"status": "set", "at": "<RFC 3339 UTC>", "cancel_on": [...]}`（JSON 字符串）或普通的 `Error: ...` |

## 通知 {#notifications}

需要 [`ENABLE_USER_WEBHOOKS`](/reference/env-configuration#enable_user_webhooks)（默认关闭）和 `features.webhooks`。参见 [通知](/features/chat/#notifications)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `notify`：向用户的一个 webhook 目标发送通知 | `message`（必填）、`target`（可选的目标 ID，留空时使用默认目标）、`title`（可选） | `Notification sent to {target_id}.` 或 `Notification failed: {reason}` |

## 可视化 {#visualizations}

各模型默认关闭。参见 [可视化](/features/chat/code-execution#visualizations)。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `render_visualization`：在回复中绘制交互式图表、示意图、计算器或说明 | `title`（必填，1 到 160 个字符）、`html`（必填，HTML、SVG、CSS 和 JavaScript，最多 256 KiB）、`libraries`（可选，Chart.js 对应 `["chartjs"]`） | `{status: "accepted"}` 或 `{error}` |

## 语音头像 {#voice-avatar}

仅在 [语音通话](/features/voice/voice-mode#animations-and-gestures)期间提供。模型的 [语音头像](/features/voice/voice-mode#voice-avatars)须有命名动作，用户须拥有 **允许通话**权限。此工具没有单独的类别。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `play_animation`：在通话画面中播放头像的某个动作 | `name`（必填） | 在 Realtime 通话中，动作由语音模型播放，因此聊天模型会收到 `unavailable` |

## 工具搜索 {#tool-search}

[工具搜索](/features/tools/#tool-search)已开启且请求中至少有一个延迟加载的工具时，会加入此工具，即使模型的 **内置工具**能力已关闭。此工具没有单独的类别。

| 工具 | 参数 | 返回值 |
| :--- | :--- | :--- |
| `search_tools`：查找延迟加载的工具并返回完整定义 | `query`（必填，关键字或确切名称）、`count`（默认 5，最多 20） | `{"tools": [...]}`，没有匹配时返回 `{"tools": [], "message": ...}`，搜索引擎失败时返回 `{"error": ...}` |
| `call_tool`：运行通过 `search_tools` 找到的一个或多个工具 | `calls`（必填，由 `{tool_name, params}` 条目组成。`params` 为编码成 JSON 对象字符串的参数，无参数时使用 `"{}"`） | `{"results": [{tool_name, status, output}]}` 依次返回结果，格式错误时返回 `Error: ...`。无法使用的工具会在对应条目中收到 `Error: ...` |
