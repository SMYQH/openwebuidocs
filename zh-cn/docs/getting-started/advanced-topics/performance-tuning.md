---
sidebar_position: 7
title: "性能调优"
---

要调整哪些设置取决于部署环境。如果在性能较低的硬件（例如 Raspberry Pi）上完全本地运行，请使用轻量级本地模型并关闭资源消耗较大的功能。单用户追求最佳质量时，将嵌入和系统模型交给外部 API。面向大量用户时，使用 PostgreSQL、专用向量数据库、更大的线程池，并开启缓存。如果系统已经变慢或崩溃，请先参见[响应缓慢或中断](/troubleshooting/slow-or-cut-off)。

## 从配置方案入手 {#recommended-configuration-profiles}

**低配硬件上的最高隐私性**（完全本地运行，使用 Raspberry Pi 或内存低于 4 GB）：

1. **嵌入**：默认的 SentenceTransformers，在 CPU 上运行且资源占用低。
2. **音频**：`AUDIO_STT_ENGINE=web`，不给服务器增加负载。
3. **系统模型**：关闭，或使用极小的模型（`qwen3.5:0.8b`）。
4. **线程池**：保留默认的 `THREAD_POOL_SIZE`（40）。
5. **禁用**：后续问题、本地重排序和本地文本转语音。保持自动补全关闭（默认）。
6. **数据库**：使用 SQLite 并限制其内存：`DATABASE_POOL_SIZE=8`、`DATABASE_SQLITE_PRAGMA_CACHE_SIZE=-2000`、`DATABASE_SQLITE_PRAGMA_MMAP_SIZE=0`。参见[容器因内存不足被终止](/troubleshooting/slow-or-cut-off#sqlite-memory-footprint-on-constrained-containers)。

**单用户，追求最佳质量**（本地服务加外部 API）：

1. **嵌入**：使用 `RAG_EMBEDDING_ENGINE=openai`，或使用 `ollama` 并在高性能服务器上运行 `nomic-embed-text`。
2. **系统模型**：`gpt-5.6-luna` 或 `gemini-3.5-flash-lite`。
3. **缓存**：`MODELS_CACHE_TTL=300`。
4. **向量数据库**：PGVector 或 ChromaDB。数据量不大时，两者均可。

**大量并发用户：**

1. **数据库**：PostgreSQL。
2. **内容提取**：Tika、Docling 或其他外部加载器。默认 pypdf 提取器会发生内存泄漏。参见[在独立进程中提取内容](#content-extraction-engine)。
3. **嵌入**：使用 `RAG_EMBEDDING_ENGINE=openai`、`azure_openai` 或 `ollama`。参见[将嵌入交给外部服务](#embedding-engine)。
4. **工具调用**：所有模型均使用原生模式（默认）。旧版模式已停止支持，且会使 KV 缓存失效。参见[工具调用模式](/features/tools#tool-calling-modes-default-vs-native)。
5. **线程池**：`THREAD_POOL_SIZE=500`。
6. **流式输出**：`CHAT_RESPONSE_STREAM_DELTA_CHUNK_SIZE=7`。
7. **镜像**：向量数据库使用 PGVector 时选择 `:slim`，因为所有组件都作为外部服务运行。参见[使用 slim 镜像](#use-the-slim-image)。
8. **向量数据库**：Milvus、Qdrant 或 PGVector。避免使用 ChromaDB 的默认本地模式，多副本访问会导致它崩溃。
9. **系统模型**：使用外部或托管模型。
10. **缓存**：`ENABLE_BASE_MODELS_CACHE=True`、`MODELS_CACHE_TTL=300`、`ENABLE_QUERIES_CACHE=True`。
11. **Redis**：使用单个实例，设置 `timeout 1800`，并设置 `maxclients 10000` 或更高。参见[调优 Redis](#redis-tuning)。
12. **压缩**：如果负载均衡器、Ingress 或 CDN 会压缩响应，请设置 `ENABLE_COMPRESSION_MIDDLEWARE=False`。参见[关闭应用侧压缩](#http-response-compression)。
13. **WebSocket 心跳**：`WEBSOCKET_HEARTBEAT_INTERVAL=60`。参见[延长 WebSocket 心跳间隔](#websocket-heartbeats)。
14. **WebSocket 压缩**：`UVICORN_WS_PER_MESSAGE_DEFLATE=false`。参见[关闭 WebSocket 帧压缩](#websocket-frame-compression)。
15. **JSON 编码器**：使用默认的 `ENABLE_ORJSON=True`。参见[保留快速 JSON 编码器](#json-encoder)。

## 为后台任务指定小模型 {#dedicated-system-models}

生成标题、标签和自动补全内容都在后台运行。如果这些任务和聊天模型共享资源，可能拖慢聊天模型。请选择速度快、体积小、费用低的非推理模型。大型推理模型写几个字的标题之前也要思考数秒，并产生相应费用。

- **云端**：`gpt-5.6-luna`、`gemini-3.5-flash-lite`、`claude-haiku-4-5-20251001`（直接使用或通过 OpenRouter）。
- **本地**：`qwen3.5:2b`、`gemma4:e2b`、`llama3.2:3b`。

![设置 > 系统模型中的系统模型设置](/images/admin/admin-interface.png)

模型选择器、后台请求的参数以及用于关闭任务的开关均位于 **设置 > 系统模型**。参见[系统模型](/features/models/model-settings#system-model)。

## 缓存模型列表 {#cache-the-model-list}

OpenRouter 等提供商如果列出数百个模型，未使用缓存时，加载页面可能要花 10 至 15 秒，甚至更久，因为系统需要查询所有模型。在 **设置 > 模型 > 高级**中开启**缓存基础模型列表**，或设置 [`ENABLE_BASE_MODELS_CACHE=True`](/reference/env-configuration#enable_base_models_cache)。

已配置 Redis 时，列表会缓存在 Redis 中，供所有副本共享。否则，每个副本会将列表缓存在自己的内存中。在 **设置 > 连接**中点击**保存**或开关旁的刷新按钮可刷新列表。未配置 Redis 时，重启也会刷新。开启缓存后，模型选择器会显示缓存列表。提供商新增或移除的模型不会立即反映，llama.cpp 和 LM Studio 模型的**已加载**标签也会保留缓存状态。在 Open WebUI 中加载、卸载、下载或删除模型会刷新列表。其他情况下，请点击**缓存基础模型列表**旁的**刷新**。

[`MODELS_CACHE_TTL=300`](/reference/env-configuration#models_cache_ttl) 将每个 OpenAI 和 Ollama 连接的模型列表响应缓存 5 分钟。默认值为 `1` 秒。

[`ENABLE_QUERIES_CACHE=True`](/reference/env-configuration#enable_queries_cache) 让同一聊天轮次的 RAG 复用为 Web 搜索生成的查询，省去一次 LLM 调用。

## 使用 PostgreSQL {#postgresql}

任何多用户或高并发部署都应使用 PostgreSQL。默认的 SQLite 并非为并发设计，出现锁定错误时会成为瓶颈。设置 [`DATABASE_URL`](/reference/env-configuration#database_url)，例如 `postgres://user:password@localhost:5432/webui`，并参见[数据库迁移](/getting-started/advanced-topics/database-migration)。SQLite 只支持使用直连的本地 SSD 或 NVMe，参见[网络存储上的 SQLite](/troubleshooting/slow-or-cut-off#disk-io-latency-sqlite--storage)。

## 限制活跃状态写入频率 {#user-active-status-write-throttling}

Open WebUI 通过写入每个用户的 `last_active_at` 记录在线状态。不限频时，几乎每个经过身份验证的请求都会发出自己的 `UPDATE` 和 `COMMIT`。[`DATABASE_USER_ACTIVE_STATUS_UPDATE_INTERVAL`](/reference/env-configuration#database_user_active_status_update_interval) 默认为 `60` 秒。设为 `120` 可再将写入量减半。请保持低于 `180`，因为活跃用户数根据最近 180 秒内出现的用户计算，更长的间隔会使此计数波动。`0` 禁用限频。

## 调整连接池大小 {#connection-pool-sizing}

未设置 [`DATABASE_POOL_SIZE`](/reference/env-configuration#database_pool_size) 时，PostgreSQL 使用 SQLAlchemy 默认的 5 个连接和 10 个溢出连接。如果遇到 `QueuePool limit reached` 或连接超时，请提高相关设置：

- `DATABASE_POOL_SIZE=15`
- `DATABASE_POOL_MAX_OVERFLOW=20`（设置 `DATABASE_POOL_SIZE` 后生效，默认值为 `0`）
- `DATABASE_POOL_TIMEOUT`（等待空闲连接的秒数，默认值为 `30`）

将同一服务器上的同步池、异步池及 pgvector 池全部纳入计算，再乘以所有副本中的工作进程总数，并为其他客户端留出余量。SQLite 使用不同的连接池大小，参见[容器因内存不足被终止](/troubleshooting/slow-or-cut-off#sqlite-memory-footprint-on-constrained-containers)。

## 决定是否共享数据库会话 {#database-session-sharing}

[`DATABASE_ENABLE_SESSION_SHARING`](/reference/env-configuration#database_enable_session_sharing)（默认 `False`）允许数据库调用复用当前请求的会话。使用 SQLite 或低配硬件（例如 Raspberry Pi 或 CPU 配额约 250m 的容器）时，请保持关闭。否则可能导致管理页面缓慢、请求超时或界面无响应。对于资源充足且用户较多的 PostgreSQL 部署，可考虑开启。

## 选择向量数据库 {#vector-database}

知识库搜索不会阻塞工作进程，且可同时搜索多个集合，因此向量数据库变慢时只会拖慢发起搜索的聊天。在多副本部署中，向量数据库的选择尤其重要：

- **ChromaDB（默认）**：无法安全支持多个副本。本地 ChromaDB 将数据保存在只允许一个进程写入的 SQLite 文件中。参见[多个副本](/troubleshooting/broken-page-or-replies#several-replicas)。
- **以服务器模式运行的 Milvus 或 Qdrant**：适合扩展，可安全支持多个副本。请启用多租户模式，否则大型实例会遇到扩展问题：`ENABLE_MILVUS_MULTITENANCY_MODE=True`（默认 `False`），`ENABLE_QDRANT_MULTITENANCY_MODE=True`（默认值）。参见[扩展指南的第 4 步](/getting-started/advanced-topics/scaling#step-4-switch-to-an-external-vector-database)。
- **PGVector**：如果已经在运行 PostgreSQL，可以直接使用它。它可安全支持多进程。
- **ChromaDB HTTP 模式**：将 ChromaDB 作为[独立服务器](/reference/env-configuration#chroma_http_host)运行。
- **Milvus Lite**：仅适用于小型单实例部署，见下文。

## 在小型部署中用 Milvus Lite 替换 ChromaDB {#swap-chromadb-for-milvus-lite}

在 Raspberry Pi 或小型 VPS 上，除模型外，本地 ChromaDB 通常是进程中占用资源最多的组件。Milvus Lite 与 ChromaDB 一样是嵌入式数据库，无需服务器，且存放相同内容时占用的磁盘和内存明显更少。节省资源有赖于多租户模式，因此请同时设置以下两项：

```
VECTOR_DB=milvus
ENABLE_MILVUS_MULTITENANCY_MODE=True
```

保持 `MILVUS_URI` 未设置。默认值已指向数据目录中的嵌入式数据库，显式设为该路径会使启动失败，参见 [`MILVUS_URI`](/reference/env-configuration#milvus_uri)。启用多租户后，用户共用一组按用户分区的集合。关闭时，每个用户和知识库各有独立集合。Milvus Lite 的文件由一个进程独占，因此增加副本时需要使用 Milvus 服务器。

:::danger 不适用于批量文档导入

保存文件前，Open WebUI 会查询其内容哈希，以免重复建立索引。Milvus Lite 不支持在元数据上建立索引，因此每次查询都会读取整个集合。摄取整批文档的耗时会随文档数量的平方增长。以下数据使用 Open WebUI 自身的架构测得：

| 集合中的行数 | 单次查询耗时 |
| --- | --- |
| 500 | 0.72s |
| 1,000 | 1.43s |
| 2,000 | 2.94s |
| 3,000 | 4.51s |
| 4,000 | 7.94s |

ChromaDB 的耗时基本不随规模增长（500 行时为 0.024s，4,000 行时为 0.002s）。端到端摄取 Markdown 时，Milvus Lite 每分钟处理 8 个文件，随着集合增大降至不到 5 个，而 ChromaDB 每分钟处理 200 至 368 个。摄取 28,000 个文件约需 170 小时。这些测试未测量搜索速度，也未测试 Milvus 服务器。对于体量较大或持续增长的文档库，请继续使用 ChromaDB，或使用 Milvus 服务器。

:::

## 在独立进程中提取内容 {#content-extraction-engine}

默认提取器使用 pypdf 等 Python 库，摄取期间会发生内存泄漏。这是生产环境中内存无故增长的最常见原因。定期处理文档的部署应通过 [`CONTENT_EXTRACTION_ENGINE`](/reference/env-configuration#content_extraction_engine) 使用外部引擎：

| 引擎 | 适用场景 | 配置 |
|---|---|---|
| **Apache Tika** | 通用场景和大多数文档类型 | `CONTENT_EXTRACTION_ENGINE=tika` + `TIKA_SERVER_URL=http://tika:9998` |
| **Docling** | 保留版面结构的提取 | `CONTENT_EXTRACTION_ENGINE=docling` + `DOCLING_SERVER_URL=http://docling:5001` |
| **PaddleOCR-vl** | 扫描版 PDF、图像及混合版式（自托管视觉语言 OCR） | `CONTENT_EXTRACTION_ENGINE=paddleocr_vl` + `PADDLEOCR_VL_BASE_URL=http://paddleocr-vl:8080` + `PADDLEOCR_VL_TOKEN=...` |
| **其他任何外部加载器** | 自定义提取流程 | `CONTENT_EXTRACTION_ENGINE=external` + `EXTERNAL_DOCUMENT_LOADER_URL=...` |

## 将嵌入交给外部服务 {#embedding-engine}

默认的 SentenceTransformers 引擎（all-MiniLM-L6-v2）会在启动时为每个副本加载 PyTorch 和模型。个人使用时可保留默认设置。对于多用户部署，请将 [`RAG_EMBEDDING_ENGINE`](/reference/env-configuration#embedding_engine) 设为 `openai`、`azure_openai` 或 `ollama`（例如搭配 `nomic-embed-text`），这样 Open WebUI 就不会加载嵌入模型。在 Raspberry Pi 上，默认引擎仍比同一设备上运行完整的 Ollama 更轻量。在 **设置 > 文档**的**嵌入模型引擎**中配置。

如果保留本地引擎，请提高 **设置 > 文档**中的**嵌入批大小**，或提高 [`RAG_EMBEDDING_BATCH_SIZE`](/reference/env-configuration#embedding_batch_size)。默认值 `1` 每次只嵌入一个分块，处理大 CSV、XLSX 和多文件上传时较慢。更大的批次会占用更多内存。

## 合理拆分文档 {#document-chunking}

使用 Markdown 标题分割器保留文档结构，并设置 [`CHUNK_MIN_SIZE_TARGET`](/reference/env-configuration#chunk_min_size_target)（例如 `1000`），使只有一个子标题等过小的分块与相邻分块合并。这样可以减少向量数量并改善检索效果。

## 运行多个副本 {#scaling-infrastructure}

面向数百名用户时，可用 Docker Compose、Docker Swarm 或 Kubernetes 在负载均衡器后运行多个副本，每个副本运行一个工作进程。完整步骤（PostgreSQL、Redis、向量数据库、存储和可观测性）参见[扩展 Open WebUI](/getting-started/advanced-topics/scaling)，Kubernetes 问题参见[多个副本](/troubleshooting/broken-page-or-replies#several-replicas)。

- **Redis** 是多副本部署支持 WebSocket 和会话同步的必要条件。参见 [Redis 集成](/tutorials/integrations/redis)。
- **负载均衡**：普通的轮询即可。
- **在代理侧缓存静态资源**（nginx、Caddy、Cloudflare）。参见 [nginx](/getting-started/advanced-topics/https/nginx) 或 [Caddy](/getting-started/advanced-topics/https/caddy)。
- **关闭代理缓冲**以支持流式输出（nginx 中使用 `proxy_buffering off;` 和 `proxy_cache off;`），否则回复会出现乱码和延迟。参见[回复内容出现乱码](/troubleshooting/broken-page-or-replies#garbled-markdown--streaming-response-corruption)。

## 针对大量并发用户调优 {#high-concurrency--network-optimization}

### 批量发送流式 token {#batch-streaming-tokens}

默认情况下（`1`），模型输出的每个 token 都会立即发送。在高负载下，这会消耗网络 I/O 和 CPU 资源。[`CHAT_RESPONSE_STREAM_DELTA_CHUNK_SIZE=7`](/reference/env-configuration#chat_response_stream_delta_chunk_size)（高并发实例可用 5 至 10）会分组发送 token，但流式输出会略显不连贯。

### 关闭应用侧压缩 {#http-response-compression}

Open WebUI 会在进程内使用 ZStd/Brotli/Gzip 压缩大于 500 字节的 HTTP 响应，包括 JSON API 响应和静态 JS/CSS 文件。生产部署的 py-spy 性能分析显示，这约占工作进程 CPU 用量的 3% 至 4%。WebSocket 和流式聊天响应始终不压缩。如果代理、负载均衡器或 CDN 已执行压缩，或用户位于高速局域网中，请设置 [`ENABLE_COMPRESSION_MIDDLEWARE=false`](/reference/env-configuration#enable_compression_middleware)。如果后端直接对公网开放且用户连接较慢，请保持开启。未压缩时，首次加载页面会多传输数 MB，长聊天和大型模型列表的数据量会增加，倍率为 5 至 10。

将压缩移到代理后，也请在代理侧缓存静态资源。`/_app/immutable/` 下的包文件名包含内容哈希，可以使用 `Cache-Control: public, max-age=31536000, immutable` 提供这些文件。参见[同时在代理侧缓存静态资源](/getting-started/advanced-topics/scaling#pair-it-with-static-asset-caching-at-the-proxy)。

### 就地追加流式文本 {#streamed-response-assembly}

默认情况下，每收到一个分块都会复制整条回答，因此一条很长的回答会拖慢同一工作进程中的其他流式响应。[`ENABLE_CHAT_RESPONSE_STREAM_INPLACE_APPEND=true`](/reference/env-configuration#enable_chat_response_stream_inplace_append) 就地追加文本，降低内存峰值。并发流式输出长回答（例如智能体记录、大段代码和较长的工具输出）时，请开启此选项。小型实例的收益不明显。如果追加时无法分配内存，仅该条消息会保留为空。

### 关闭 WebSocket 帧压缩 {#websocket-frame-compression}

WebSocket 服务器会逐帧压缩。流式输出对每位订阅者的每个 token 发送一小帧，几乎没有压缩收益。[`UVICORN_WS_PER_MESSAGE_DEFLATE=false`](/reference/env-configuration#uvicorn_ws_per_message_deflate) 可节省这部分 CPU 开销（默认启用压缩）。即使是很长的回复，未压缩时也只有几百 KB。

### 延长 WebSocket 心跳间隔 {#websocket-heartbeats}

默认情况下，每个打开的标签页每 30 秒向服务器发送一次心跳。[`WEBSOCKET_HEARTBEAT_INTERVAL=60`](/reference/env-configuration#websocket_heartbeat_interval) 会将这部分流量减半。服务器将在线状态保留四倍心跳间隔或 120 秒，取较大者。因此已离开的用户计入活跃用户的时间会更长。值限制在 `5` 至 `90` 之间，无需重新构建前端即可将该设置传给浏览器。

### 保留快速 JSON 编码器 {#json-encoder}

所有 JSON（请求体、响应、已保存聊天、提供商请求、流式分块，以及包括通过 Redis 传输的 Socket.IO 事件）都由 [orjson](https://pypi.org/project/orjson/) 处理。它比标准 `json` 模块快数倍，对集群部署、解析流式分块和较长的聊天影响最大。保持 [`ENABLE_ORJSON=True`](/reference/env-configuration#enable_orjson) 开启。orjson 无法编码时会回退到标准库。`NaN` 和 `Infinity` 会序列化为 `null`，而标准库会抛出异常。

### 提高日志级别 {#log-level}

不会生成被过滤的日志消息，因此 [`GLOBAL_LOG_LEVEL=WARNING`](/reference/env-configuration#global_log_level) 可节省繁忙服务器及使用大型知识库的聊天的 CPU 开销。它会过滤启动记录、关键事件和请求的 `INFO` 日志。如果日志聚合器需要这些记录，请保留 `INFO`。切勿在生产环境持续开启 `DEBUG`，它的开销最高，且会将完整的聊天数据写入日志。修改后须重启。参见[日志级别的开销](/getting-started/advanced-topics/logging#what-the-log-level-costs)。

### 增大线程池 {#thread-pool-size}

[`THREAD_POOL_SIZE`](/reference/env-configuration#thread_pool_size) 限制并发阻塞操作数。未设置时使用 AnyIO 的上限 40，对服务器来说太低。请设为 `500` 或以上。低配硬件请保留默认值，或设为约 `100`。参见[整个应用挂起](/troubleshooting/slow-or-cut-off#thread-pool-size)。

### 设置客户端超时 {#aiohttp-client-timeouts}

- [`AIOHTTP_CLIENT_TIMEOUT`](/reference/env-configuration#aiohttp_client_timeout)：默认未设置，因此提供商请求的总耗时没有上限。设置该值（例如 `1800`）可限制提供商无响应时的等待时间。
- [`AIOHTTP_CLIENT_STREAM_IDLE_TIMEOUT`](/reference/env-configuration#aiohttp_client_stream_idle_timeout)：默认未设置。持续指定秒数没有新数据时，结束请求。
- [`AIOHTTP_CLIENT_TIMEOUT_MODEL_LIST`](/reference/env-configuration#aiohttp_client_timeout_model_list)：默认为 `10`。较慢的提供商若列出数百个模型，请增大此值。

### 使用 c-ares DNS 解析器 {#use-the-c-ares-dns-resolver}

默认由操作系统解析主机名，负载高时查询会排队。启用 [`AIOHTTP_CLIENT_ASYNC_DNS_RESOLVER=True`](/reference/env-configuration#aiohttp_client_async_dns_resolver) 后，多次查询所需时间与一次查询相近，对同时发出大量出站请求的实例有帮助。c-ares 读取的名称数据源比操作系统少。启用后请测试模型、Web 搜索和内部服务。如果查询失败，请关闭此选项。参见[刚才还可用的模型报 `Model not found`](/troubleshooting/models-unreachable#intermittent-name-lookup-failures-often-reported-as-model-not-found)。修改后须重启。

### 为容器分配足够的资源 {#container-resource-limits}

```yaml
deploy:
  resources:
    limits:
      memory: 8G      # Adjust based on usage
      cpus: '4.0'
    reservations:
      memory: 4G
      cpus: '2.0'

# Increase file descriptor limits
ulimits:
  nofile:
    soft: 65536
    hard: 65536
```

检查方法：

```bash
# Container resource usage
docker stats openwebui --no-stream

# Connection states
docker exec openwebui netstat -an | grep -E "ESTABLISHED|TIME_WAIT|CLOSE_WAIT" | sort | uniq -c

# Open file descriptors
docker exec openwebui ls -la /proc/1/fd | wc -l
```

## 降低内存占用 {#cut-memory-use}

### 使用 slim 镜像 {#use-the-slim-image}

如果模型、嵌入、文档提取和语音均在外部服务上运行，请使用 `ghcr.io/open-webui/open-webui:slim`，也可使用 `:main-slim` 或 `:<version>-slim`。这是用 `USE_SLIM=true` 构建的标准镜像。它不安装 PyTorch、SentenceTransformers、Transformers、faster-whisper、pgvector 以外的向量数据库客户端、Playwright、本地 PDF 和 Office 解析器以及 Azure 或 Google Cloud 存储 SDK，也不安装 ffmpeg、git 和编译器。它不预装模型（标准镜像包含嵌入模型、辅助嵌入模型、Whisper `base` 和 tiktoken 编码）。镜像包含代码解释器的 Pyodide 运行时，但未包含其 Python 软件包。

amd64 镜像下载约需 200 MB，标准镜像约为 1.6 GB。无论开启哪些功能，内存都保持在应用的基础占用，额外副本也不会产生模型副本。参见[内存用量](/getting-started/quick-start#slim-memory-usage)。使用 slim 镜像时：

| 功能 | 设置 |
|---|---|
| 嵌入 | `RAG_EMBEDDING_ENGINE=openai`、`azure_openai` 或 `ollama`。本地引擎不可用 |
| 向量数据库 | `VECTOR_DB` 默认为 `pgvector`。请设置 `PGVECTOR_DB_URL`，或使用带 pgvector 扩展的 PostgreSQL `DATABASE_URL`。其他存储在首次使用时就会失败 |
| 文档 | `CONTENT_EXTRACTION_ENGINE` 用于 PDF 和 Office 文件。纯文本、Markdown、CSV、HTML 和 XML 在进程内读取 |
| 重排序 | `RAG_RERANKING_ENGINE=external`，或把重排序模型留空以使用余弦打分 |
| 语音 | 外部的 `AUDIO_STT_ENGINE`，或用 `web` 进行浏览器识别。外部的 `AUDIO_TTS_ENGINE`，或默认浏览器语音。`BYPASS_PYDUB_PREPROCESSING` 始终开启 |
| 数据库与文件 | SQLite 或 PostgreSQL 的 `DATABASE_URL`，`STORAGE_PROVIDER=local` 或 `s3`。其他任何组合都会导致启动失败 |

首次使用 `token` 文本分割器时会下载 tiktoken 编码，缓存在 `TIKTOKEN_CACHE_DIR`。浏览器会从 `cdn.jsdelivr.net` 获取代码解释器的 Python 软件包。参见[为何选择 slim](/getting-started/quick-start#what-slim-leaves-out)。

### 避免在标准镜像的应用进程中加载模型 {#offload-auxiliary-models}

- **语音转文本**：默认的本地 Whisper 会在首次转写时加载并常驻。可在 **设置 > 音频 > 语音转文本引擎**中选择浏览器处理，或设置 [`AUDIO_STT_ENGINE=web`](/reference/env-configuration#audio_stt_engine)。使用支持原始音频的外部 STT 引擎（OpenAI、Deepgram、Azure、Mistral）时，[`BYPASS_PYDUB_PREPROCESSING=true`](/reference/env-configuration#bypass_pydub_preprocessing) 可跳过消耗 CPU 的 pydub 转换、压缩和分割。仅在提供商能处理未经预处理的音频时使用。
- **重排序**：开启混合搜索（`ENABLE_RAG_HYBRID_SEARCH=True`）并配置了本地 `RAG_RERANKING_MODEL` 后，每个工作进程都会在启动时加载重排序器。请使用 [`RAG_RERANKING_ENGINE=external`](/reference/env-configuration#reranking_engine)，或留空模型设置。
- **文本转语音**：`AUDIO_TTS_ENGINE=transformers` 会在首次使用时加载语音模型。请选用外部引擎。

图像生成和代码解释器在外部或浏览器中运行，不会在服务器内存中保留模型。

### 关闭后台任务 {#disable-background-tasks}

下列设置均位于 **设置 > 系统模型**，按影响从大到小排列：

1. **生成自动补全**：默认值为 [`ENABLE_AUTOCOMPLETE_GENERATION=False`](/reference/env-configuration#enable_autocomplete_generation)。请保持关闭，因为该任务会在每次按键时触发。
2. **生成后续问题**：`ENABLE_FOLLOW_UP_GENERATION=False`。
3. **生成标题**：`ENABLE_TITLE_GENERATION=False`。
4. **生成标签**：`ENABLE_TAGS_GENERATION=False`。

## 调优 Redis {#redis-tuning}

几乎所有部署只需一个 Redis 实例，数千名用户的部署也不例外。除非有特定的高可用性要求，否则通常无需使用 Redis Cluster 或 Sentinel。每个工作进程都会保留从 Redis 读取并解析的模型列表，每 1000 个模型约占 3 MB。流式响应保存在 Redis 中，以便浏览器重新连接时继续接收。工作进程在流式输出中途被终止后，留下的条目会在 [`REDIS_RESPONSE_STREAM_TTL`](/reference/env-configuration#redis_response_stream_ttl) 秒后过期（默认 `3600`，`0` 表示永久保留）。

| 问题 | 症状 | 修复方式 |
|---|---|---|
| **陈旧连接** | Redis 耗尽连接，或内存持续增长 | 在 redis.conf 中设置 `timeout 1800` |
| **maxclients 过低** | `max number of clients reached` | `maxclients 10000` 或更高 |
| **未限制连接数** | Pod 不断积累从未关闭的连接 | 设置 `timeout`，并在 Redis 客户端配置中限制连接池 |
| **Pub/Sub 输出缓冲区上限太低** | WebSocket 流停滞、出现 `Cannot publish to redis... giving up`，或 Redis 记录输出缓冲区断开连接 | 调高 `client-output-buffer-limit ... pubsub ...`。参见 [WebSocket Pub/Sub 缓冲区限制](/tutorials/integrations/redis#websocket-pubsub-buffer-limits) |

## 避免过度分配资源 {#common-anti-patterns}

| 不当做法 | 后果 | 修复方法 |
|---|---|---|
| **生产环境使用默认内容提取器** | pypdf 泄漏内存，容器重启，迫使你增加副本以弥补问题 | `CONTENT_EXTRACTION_ENGINE=tika` 或 Docling |
| **大规模部署中使用 SentenceTransformers** | 每个工作进程都会加载 PyTorch 和自己的模型副本 | 使用外部嵌入服务或 [slim 镜像](#use-the-slim-image) |
| **单个 Redis 足够时使用 Redis Cluster** | 副本和连接太多，迫使你部署集群 | 减少副本，设置 `timeout 1800`、`maxclients 10000` |
| **增加副本掩盖内存泄漏** | 进程因内存不足被终止，自动扩缩容组件增加 Pod，Redis 随之过载 | 先解决提取和嵌入的问题，再按需调整规模 |
| **旧版（基于提示词）工具调用** | 已停止支持。注入的提示词破坏 KV 缓存，使延迟上升，且没有内置工具 | 所有模型均使用原生模式 |
| **Redis 未设置空闲超时** | 连接不断堆积，最终耗尽 Redis 的内存 | `timeout 1800` |
| **操作和过滤器使用 Base64 图标** | 每次加载页面时，`/api/models` 都会在每个模型的数据中嵌入图标 | 托管图标，并在 `icon_url` / `self.icon` 中通过 URL 引用 |
| **在极小容器上使用 SQLite 的默认连接池** | 512 个连接，每个可使用约 64 MB 的页缓存和 256 MB 的 mmap 窗口，导致 1 GB 容器因内存不足而终止 | 限制连接池和缓存，参见[容器因内存不足被终止](/troubleshooting/slow-or-cut-off#sqlite-memory-footprint-on-constrained-containers) |
| **持续开启 `GLOBAL_LOG_LEVEL=DEBUG`** | 所有日志消息均会生成并写入，包括聊天数据，既浪费 CPU 又记录了用户内容 | `INFO`（默认），繁忙实例可使用 `WARNING` |
