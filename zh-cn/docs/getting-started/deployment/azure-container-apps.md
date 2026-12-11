---
slug: /deployment/azure-container-apps
sidebar_position: 3
title: "Azure 容器应用"
description: "在 Azure 容器应用上部署 Open WebUI，配合 PostgreSQL、Redis、Blob 存储与托管密钥。"
---

# 在 Azure 容器应用上部署 Open WebUI {#open-webui-on-azure-container-apps}

Azure 容器应用让你无需运维 Kubernetes 即可运行本应用。本指南使用 Azure 门户来配置应用以及一个单独的手动迁移作业。对于 AKS，请参阅 [Kubernetes 部署](./kubernetes)。

共享架构参见已有的[容器服务指南](/enterprise/deployment/container-service)。下面的应用设置针对 **Open WebUI v0.13.0**。

## 1. 准备 Azure 服务 {#1-prepare-the-azure-services}

| 组件 | 创建应用前需要准备 |
| :--- | :--- |
| 镜像 | 将带版本的标准镜像（`ghcr.io/open-webui/open-webui:v0.13.0`）同步到 Azure 容器注册表，并保留其不可变 digest。slim 镜像不包含 Azure Blob 客户端。 |
| 容器应用环境 | 一个具备后端服务所需 VNet 连通性、DNS、出口与私有端点访问能力的环境。 |
| 数据库 | Azure Database for PostgreSQL 灵活服务器、一个应用数据库/角色，并由管理员启用 `vector` 扩展。 |
| Redis | 一个兼容的 Redis 端点，例如 [Azure 托管 Redis](https://learn.microsoft.com/en-us/azure/redis/overview)。请确认其集群模式、认证与 TLS 设置。 |
| 文件 | 一个 Blob 存储账户，以及一个用于应用上传的私有容器。 |
| 密钥 | Key Vault，以及一个有权读取应用密钥的标识。 |
| 模型与文档解析 | 可访问的对话/嵌入 API，以及一个私有的 Tika 服务。 |
| 浏览器访问 | 一个经过批准的 HTTPS 主机名，以及访问该应用的路径。 |

如果所选端点使用 Redis Cluster，请设置 `REDIS_CLUSTER=true`（除非设置 `WEBSOCKET_REDIS_CLUSTER`，否则 WebSocket 会沿用此设置）。按所选端点执行 [Redis 配置](/reference/env-configuration#redis_url)。Container Apps 的本地文件系统是临时的，请勿用于 SQLite 或持久化文件存储。

## 2. 配置凭据与环境变量 {#2-configure-credentials-and-environment-values}

在 Key Vault 中存储下列凭据。使用容器应用机密引用获取这些凭据，并为其托管标识授予读取 Key Vault 机密的权限。该标识还需要相应的镜像拉取权限。参见[容器应用机密与 Key Vault 引用](https://learn.microsoft.com/en-us/azure/container-apps/manage-secrets)。

| 环境变量 | 密钥值 |
| :--- | :--- |
| `WEBUI_SECRET_KEY` | 一个稳定的随机签名密钥，所有实例保持一致。使用 `openssl rand -hex 32` 生成一次即可。 |
| `DATABASE_URL` | PostgreSQL 连接 URL，并附带服务商要求的 TLS 参数。除非设置了 `PGVECTOR_DB_URL`，PGVector 也会使用它。 |
| `REDIS_URL` | Redis 连接 URL，包含所需的认证与 TLS 配置。除非设置了 `WEBSOCKET_REDIS_URL`，WebSocket 也会使用它。 |
| `OPENAI_API_KEY` | 对话提供方的 API 密钥。 |
| `RAG_OPENAI_API_KEY` | 嵌入提供方的 API 密钥。未设置时默认使用 `OPENAI_API_KEY`。 |
| `WEBUI_ADMIN_EMAIL` 与 `WEBUI_ADMIN_PASSWORD` | 空数据库的初始管理员凭据。请将密码保存在密钥库中。 |
| `LICENSE_KEY` | 可选，已签发的企业版许可证密钥。 |

如果使用账户密钥，也要将 `AZURE_STORAGE_KEY` 保存为机密。留空时，Open WebUI 使用 `DefaultAzureCredential` 向 Blob Storage 验证身份，因此 Container App 的托管标识只要拥有存储账户上的 Blob 数据角色就可访问。Key Vault 的访问权限需要单独授予。

在应用配置中把每个密钥映射到对应的环境变量。请替换下面的非机密取值：

```ini
WEBUI_URL=https://ai.example.com
UVICORN_WORKERS=1
ENABLE_DB_MIGRATIONS=false
ENABLE_OLLAMA_API=false
WEBSOCKET_MANAGER=redis
VECTOR_DB=pgvector
PGVECTOR_CREATE_EXTENSION=false
OPENAI_API_BASE_URL=https://models.example.com/v1
RAG_EMBEDDING_ENGINE=openai
RAG_EMBEDDING_MODEL=REPLACE_WITH_EMBEDDING_MODEL_ID
RAG_OPENAI_API_BASE_URL=https://embeddings.example.com/v1
CONTENT_EXTRACTION_ENGINE=tika
TIKA_SERVER_URL=http://REPLACE_WITH_PRIVATE_TIKA_ENDPOINT:9998
STORAGE_PROVIDER=azure
AZURE_STORAGE_ENDPOINT=https://REPLACE_ACCOUNT.blob.core.windows.net
AZURE_STORAGE_CONTAINER_NAME=openwebui
```

**预期结果：** 环境中包含全部端点设置与密钥引用，并在各副本之间共享同一个稳定的签名密钥。镜像与部署配置中不会出现真实密码或密钥。

## 3. 运行手动迁移作业 {#3-run-a-manual-migration-job}

在创建服务应用之前，先在同一环境中创建一个 **Container Apps Job**。让它访问相同的镜像、网络、标识与数据库密钥。

| 作业设置 | 值 |
| :--- | :--- |
| 触发器类型 | 手动 |
| 并行度 | `1` |
| 副本完成数 | `1` |
| 副本重试上限 | `0` |
| 副本超时 | 初始值设为 1800 秒。迁移预计更长时，请在运行前评估。 |
| CPU / 内存 | 先从 1 vCPU / 2 GiB 开始。 |

使用与服务相同的固定应用镜像。设置 `ENABLE_DB_MIGRATIONS=true`，并按如下方式覆盖容器命令：

| 字段 | 值 |
| :--- | :--- |
| 可执行文件 / 入口点 | `python` |
| 参数，拆分为两个独立值 | `-c` 与 `import open_webui.config` |

该标志为 true 时，导入此模块会运行数据库架构迁移，失败时退出并报错。这是可能发生变化的内部入口，因此更换版本时请重新核对[迁移代码](https://github.com/open-webui/open-webui/blob/v0.13.0/backend/open_webui/config.py)。它会初始化架构，随后常规应用启动过程会初始化运行时设置和管理员账户。

迁移容器需要相同的数据库连接、签名密钥、网络访问权限与镜像拉取权限。每次只运行一个执行实例，关闭自动重试，并确保所有使用该数据库的应用实例都已停止。只有在它成功退出且日志中没有迁移错误时才能继续。

启动一次执行并等待其状态变为 **Succeeded**，同时查看执行日志。请勿为该作业配置 HTTP 健康探针。参见 [Azure 容器应用作业](https://learn.microsoft.com/en-us/azure/container-apps/jobs)。

## 4. 创建服务容器应用 {#4-create-the-serving-container-app}

在同一环境中创建 `openwebui`，使用固定的镜像及第 2 步中的环境变量和机密映射。保留镜像的常规命令。提供服务的应用使用 `ENABLE_DB_MIGRATIONS=false`。

| 应用设置 | 初始值 |
| :--- | :--- |
| CPU / 内存 | 1 vCPU / 2 GiB，并根据实际负载调整。 |
| 修订版本模式 | 单修订版本。 |
| 扩缩容 | 最小 `1`，最大 `1`，直至验证通过。 |
| 入口 | HTTP，目标端口 `8080`，传输方式 `auto`，仅允许 HTTPS。请选择与环境的访问策略一致的暴露方式。 |
| 启动探针 | 探测 `8080` 上的 HTTP `/health`。为实测启动时间留出余量。 |
| 就绪探针 | `8080` 上的 HTTP `/ready`。它在启动完成且数据库与 Redis 正常响应后返回结果。 |
| 存活探针 | `8080` 上的 HTTP `/health`。 |

显式配置探针。启动探针可先允许 60 次失败，每 10 秒探测一次，单次超时为 5 秒。测量启动时间和外部服务延迟后再调整。

Container Apps 入口支持 WebSocket，普通 HTTP 请求的超时为 240 秒。请通过实际入口测试长时间流式输出和文档处理。参见[入口行为](https://learn.microsoft.com/en-us/azure/container-apps/ingress-overview)。仅在关闭 WebSocket（`ENABLE_WEBSOCKET_SUPPORT=false`）时需要粘性会话。参见[会话亲和性要求](https://learn.microsoft.com/en-us/azure/container-apps/sticky-sessions)。

使用以下命令验证应用并跟踪日志：

```bash
az containerapp show --name openwebui --resource-group RESOURCE_GROUP \
  --query '{state:properties.provisioningState,fqdn:properties.configuration.ingress.fqdn}'
az containerapp logs show --name openwebui --resource-group RESOURCE_GROUP --follow
```

打开获准使用的 HTTPS 主机名，以初始管理员凭据登录。验证后，提高最大副本数。此基线配置至少保留一个副本，按最大副本数规划数据库连接。保留最低副本数可提高可用性。

## 添加用户前的验证 {#verify-before-adding-users}

- 使用初始管理员账户登录，确认开放注册已关闭（用 `WEBUI_ADMIN_EMAIL` 和 `WEBUI_ADMIN_PASSWORD` 创建管理员会关闭它）。在放开更多访问权限前，请先配置你的[身份提供方](/features/authentication-access/auth/sso)。
- 选择一个模型并以流式方式获取响应，然后重新打开已保存的会话。
- 上传一份包含明显事实的小文档。确认索引完成，并就该事实提问以验证能够检索到来源。
- 替换一个应用实例，确认同一账户、会话与已上传文件依然可用。
- 在多实例场景下，通过真实入口测试重复请求与 WebSocket 重连，检查是否存在登录循环与状态不一致。

初始管理员环境变量仅在数据库没有用户时创建账户。此后更改它们不会修改现有账户或密码。设置完毕后，在应用中轮换初始密码。许多应用设置会在首次启动后持久保存。依赖环境变量覆盖已保存的设置之前，请阅读[配置持久化](/reference/env-configuration)。

对于企业部署，请独立于服务健康状态验证许可状态。应用设置和许可网络要求见[许可和品牌定制](./kubernetes#enterprise-licensing-and-branding)。通过平台的机密机制注入密钥。

## 更新与恢复 {#updates-and-recovery}

单修订版模式下，Azure 通常会保留旧修订版继续提供服务，直到替代版本就绪。参见[修订版行为](https://learn.microsoft.com/en-us/azure/container-apps/revisions)。在普通应用修订版更新中，请勿启用启动时迁移。

1. 保存应用配置及活跃修订版列表。阻断新流量并暂停发布自动化。通过[修订版管理](https://learn.microsoft.com/en-us/azure/container-apps/revisions-manage)停用**全部**应用修订版，包括仍可通过标签访问的修订版，并确认其副本全部终止。必要时，切换到多修订版模式，显式管理停用操作。启动新版本后，恢复使用单修订版模式。
2. 协调完成 PostgreSQL 与 Blob 存储备份，并保留签名密钥。
3. 把迁移作业更新到新镜像并运行一次手动执行。要求结果为 **Succeeded** 且迁移日志干净。
4. 使用同一镜像部署一个新的服务修订版本，并关闭迁移。在恢复流量与正常扩缩容之前，先验证已有数据、流式响应与上传功能。

架构迁移后，请勿重新激活不兼容的旧修订版。回滚镜像不会撤销数据库更改。必要时恢复兼容的数据库和存储状态。参见[备份与恢复](/getting-started/updating#backup--restore)。

## 故障排查与移除 {#troubleshooting-and-removal}

| 现象 | 检查项 |
| :--- | :--- |
| 镜像或密钥无法加载 | 注册表拉取权限、托管标识、Key Vault 权限，以及私有 DNS/出口。 |
| 修订版本未通过就绪检查 | 端口 `8080`、应用日志、PostgreSQL 的 TLS/登录、向量扩展，以及探针预算。 |
| Redis 连接失败 | TLS、认证、网络可达性，以及单机模式与集群模式的差异。 |
| 上传失败 | Blob 端点/容器、存储密钥或托管标识的 Blob 数据角色、账户网络规则，以及 Tika/嵌入端点。 |
| 流式响应或请求超时 | 入口请求限制、亲和性设置，以及客户端重连行为。 |

删除应用或迁移作业时，单独预配的 PostgreSQL、Blob Storage 和 Key Vault 资源仍会保留。在保留策略允许删除前，请保留备份和凭据。
