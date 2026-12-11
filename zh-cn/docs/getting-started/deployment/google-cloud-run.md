---
slug: /deployment/google-cloud-run
sidebar_position: 4
title: "Google Cloud Run"
description: "在 Google Cloud Run 上部署 Open WebUI，配合 Cloud SQL、Redis、Cloud 存储与独立的迁移作业。"
---

# 在 Google Cloud Run 上部署 Open WebUI {#open-webui-on-google-cloud-run}

本指南使用 Google Cloud 的托管容器服务 Cloud Run。请使用共享的外部状态和独立的迁移作业。对于 GKE，请使用 [Kubernetes 部署](./kubernetes)。总体架构见[容器服务指南](/enterprise/deployment/container-service)。

:::info 检查负载适配性
Cloud Run 支持 WebSocket，但连接仍受其请求超时限制，最长可达 60 分钟。客户端必须能够重连，实例之间也仍然需要 Redis。引入该平台前请先测试长会话与后台任务。参见 [Cloud Run WebSocket](https://docs.cloud.google.com/run/docs/triggering/websockets)。
:::

## 1. 准备 Google Cloud 服务 {#1-prepare-the-google-cloud-services}

| 组件 | 创建服务前需要准备 |
| :--- | :--- |
| 镜像 | 将 `ghcr.io/open-webui/open-webui:v0.13.0` 镜像复制到 Artifact Registry，并保留其不可变摘要。请选择标准镜像，因为 slim 镜像没有 Cloud Storage 客户端。 |
| 数据库 | Cloud SQL for PostgreSQL、一个应用数据库/角色，并由管理员启用 `vector` 扩展。本指南使用私有 IP 的数据库连接。 |
| Redis | 一个兼容的 Memorystore 或其他 Redis 端点。将认证、TLS 与集群设置调整为与所选服务一致。 |
| 文件 | 一个私有 Cloud Storage 存储桶。 |
| 标识与密钥 | 一个专用服务账号，以及用于应用凭据的 Secret Manager 密钥。 |
| VPC 访问 | 直连 VPC 出口，或 Serverless VPC Access 连接器，用于访问私有数据库、Redis 与文档解析服务。 |
| 模型与文档解析 | 可访问的对话/嵌入 API，以及应用可以调用的 Tika 端点。 |
| 浏览器访问 | 一个经过批准的 HTTPS 主机名，以及浏览器身份验证/访问路径。 |

为所有后端服务配置防火墙规则、私有 DNS 与出口。如果全部流量都经由 VPC 路由，请为模型 API 与其他外部端点提供相应的 NAT 或私有访问。迁移作业应使用相同的网络配置。参见[直连 VPC 出口](https://docs.cloud.google.com/run/docs/configuring/vpc-direct-vpc)。

## 2. 配置服务标识与环境 {#2-configure-the-service-identity-and-environment}

授予服务账户访问特定 Secret Manager 机密的权限，以及对存储桶中对象执行读取、写入、列出和删除的权限。通过 Application Default Credentials 使用附加的服务身份访问 Cloud Storage。请勿将下载的服务账户密钥嵌入镜像。

创建并映射下列机密环境变量。固定机密版本，使部署使用确定的凭据组合。授予运行时身份访问各项引用机密的权限。参见 [Cloud Run 机密配置](https://docs.cloud.google.com/run/docs/configuring/services/secrets)。

| 环境变量 | 密钥值 |
| :--- | :--- |
| `WEBUI_SECRET_KEY` | 一个稳定的随机签名密钥，所有实例保持一致。使用 `openssl rand -hex 32` 生成一次即可。 |
| `DATABASE_URL` | PostgreSQL 连接 URL，并附带服务商要求的 TLS 参数。除非设置了 `PGVECTOR_DB_URL`，PGVector 也会使用它。 |
| `REDIS_URL` | Redis 连接 URL，包含所需的认证与 TLS 配置。除非设置了 `WEBSOCKET_REDIS_URL`，WebSocket 也会使用它。 |
| `OPENAI_API_KEY` | 对话提供方的 API 密钥。 |
| `RAG_OPENAI_API_KEY` | 嵌入提供方的 API 密钥。未设置时默认使用 `OPENAI_API_KEY`。 |
| `WEBUI_ADMIN_EMAIL` 与 `WEBUI_ADMIN_PASSWORD` | 空数据库的初始管理员凭据。请将密码保存在密钥库中。 |
| `LICENSE_KEY` | 可选，已签发的企业版许可证密钥。 |

配置以下非机密取值，并替换示例中的端点与存储桶：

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
STORAGE_PROVIDER=gcs
GCS_BUCKET_NAME=REPLACE_WITH_BUCKET
```

Cloud Run 设置 `PORT`。将容器端口配置为 `8080`。Open WebUI 的常规容器入口会在 `0.0.0.0` 上监听该端口。

容器本地文件是临时的，并且会占用实例内存。请勿使用 SQLite、本地 ChromaDB 或 Cloud Storage FUSE 挂载来替代共享的数据库/向量后端。上传请使用应用的 Cloud Storage 存储提供方。

## 3. 使用 Cloud Run Job 初始化数据库 {#3-initialize-the-database-with-a-cloud-run-job}

创建名为 `openwebui-migrate` 的作业，使用已固定的镜像、服务账户、机密引用和 VPC 配置。将任务数和并行度均设为 `1`，重试次数设为 `0`，并按预计迁移时间设置任务超时。可先使用 1800 秒。

使用与服务相同的固定应用镜像。设置 `ENABLE_DB_MIGRATIONS=true`，并按如下方式覆盖容器命令：

| 字段 | 值 |
| :--- | :--- |
| 可执行文件 / 入口点 | `python` |
| 参数，拆分为两个独立值 | `-c` 与 `import open_webui.config` |

该标志为 true 时，导入此模块会运行数据库架构迁移，失败时退出并报错。这是可能随版本变化的内部入口，每次更换版本时请重新核对[迁移代码](https://github.com/open-webui/open-webui/blob/v0.13.0/backend/open_webui/config.py)。它会初始化架构，随后常规应用启动过程会初始化运行时设置和管理员账户。

迁移容器需要相同的数据库连接、签名密钥、网络访问权限与镜像拉取权限。每次只运行一个执行实例，关闭自动重试，并确保所有使用该数据库的应用实例都已停止。只有在它成功退出且日志中没有迁移错误时才能继续。

执行一次作业并等待成功。作业必须退出，因此不要让它运行镜像的常规 Web 服务器命令。参见[创建 Cloud Run 作业](https://docs.cloud.google.com/run/docs/create-jobs)。

```bash
gcloud run jobs execute openwebui-migrate --region REGION --wait
```

**预期结果：** 一项任务完成，执行成功，且日志记录了迁移。即使服务最多只允许一个实例也要运行此作业，因为 [Cloud Run 实例数可能暂时超限](https://docs.cloud.google.com/run/docs/configuring/max-instances)。

## 4. 创建 Cloud Run 服务 {#4-create-the-cloud-run-service}

在 Cloud Run 控制台中，使用相同的镜像、标识、VPC 访问与各项设置部署 `openwebui`。保持镜像默认入口点，并设置 `ENABLE_DB_MIGRATIONS=false`。

| 服务设置 | 初始值 |
| :--- | :--- |
| 容器端口 | `8080` |
| CPU / 内存 | 1 vCPU / 4 GiB。测量后再调整。 |
| 计费 / CPU | 按实例计费，CPU 在请求之外也可用。 |
| 实例数 | 最小 `1`，最大 `1`，直至验证通过。 |
| 并发 | 从 `20` 开始，并按真实的对话/摄取流量调整。 |
| 请求超时 | `3600` 秒。客户端仍需重新连接。 |
| 会话亲和性 | 可选。仅在 `ENABLE_WEBSOCKET_SUPPORT=false` 时需要。参见[会话亲和性](/troubleshooting/broken-page-or-replies#session-affinity-sticky-sessions)。 |
| 启动探针 | HTTP `/ready`，端口 `8080`，周期 10 秒，超时 5 秒，失败阈值 `24`。 |
| 存活探针 | HTTP `/health`，端口 `8080`，使用合适的间隔与失败阈值。 |

启动耗时需控制在 Cloud Run [支持的探针预算](https://docs.cloud.google.com/run/docs/configuring/healthchecks)之内。在独立服务中计算嵌入向量，并用单独的作业执行迁移，可以减少启动时的工作量。探针成功并不能验证模型提供方或存储桶权限。

基于实例的计费方式和最少实例数的设置支持在没有活跃请求时继续工作，但实例仍可能终止。进程内后台任务若要在实例停止后继续运行，仍需持久化作业基础设施。参见 [Cloud Run 计费设置](https://docs.cloud.google.com/run/docs/configuring/billing-settings)。

明确选择浏览器访问方式。Cloud Run IAM 身份验证需要 Google 身份令牌。登录 Open WebUI 无法通过该外层验证。请使用组织面向浏览器的身份网关，或仅在应用身份验证和网络暴露符合策略时，明确允许公开调用。切勿仅为绕过 Cloud Run 访问错误而关闭 Open WebUI 身份验证。

查看服务与日志：

```bash
gcloud run services describe openwebui --region REGION \
  --format='value(status.url,status.latestReadyRevisionName)'
gcloud run services logs read openwebui --region REGION --limit=50
```

打开经过批准的 HTTPS 主机名，并使用初始管理员凭据登录。验证通过后即可提高实例上限，同时为共享数据库连接预留预算，并测试跨实例的 WebSocket 重连。

## 添加用户前的验证 {#verify-before-adding-users}

- 使用初始管理员账户登录，确认开放注册已关闭（用 `WEBUI_ADMIN_EMAIL` 和 `WEBUI_ADMIN_PASSWORD` 创建管理员会关闭它）。在放开更多访问权限前，请先配置你的[身份提供方](/features/authentication-access/auth/sso)。
- 选择一个模型并以流式方式获取响应，然后重新打开已保存的会话。
- 上传一份包含明显事实的小文档。确认索引完成，并就该事实提问以验证能够检索到来源。
- 替换一个应用实例，确认同一账户、会话与已上传文件依然可用。
- 在多实例场景下，通过真实入口测试重复请求与 WebSocket 重连，检查是否存在登录循环与状态不一致。

初始管理员环境变量仅在数据库没有用户时创建账户。此后更改它们不会重置密码。设置后，在应用内轮换初始密码。许多应用设置会在首次启动后持久保存。依赖环境变量覆盖已保存的设置之前，请阅读[配置持久化](/reference/env-configuration)。

对于企业部署，请独立于服务健康状态验证许可状态。应用设置和许可网络要求见[许可和品牌定制](./kubernetes#enterprise-licensing-and-branding)。通过平台的机密机制（例如 Secret Manager）注入密钥。

## 更新与恢复 {#updates-and-recovery}

请勿在架构不兼容的版本之间拆分流量。即使为某个修订版分配零流量或将最少实例数设为零，旧容器也可能继续运行。

对于涉及结构变更的版本，请使用维护窗口并遵循以下保守流程：

1. 导出服务配置与 IAM 策略，记录你的域名/访问配置，并暂停部署自动化。阻断新请求并排空活动连接。
2. 删除 **Cloud Run 应用服务**，使旧修订版本无法再被调用；并在迁移前确认旧的应用数据库连接已排空。保留数据库、存储桶、密钥与迁移作业。为重建后的服务保留一个稳定的自定义主机名。
3. 协调完成数据库/存储备份，并保留签名密钥。
4. 把迁移作业更新到新镜像，并运行一次执行直至成功完成。
5. 使用新镜像重建服务，关闭迁移，并恢复已保存的网络、密钥、扩缩容、IAM 与入口设置。仅在验证服务之后再恢复域名路由。

例如，在删除 Cloud Run 服务**之前**先导出服务配置和 IAM 配置：

```bash
gcloud run services describe openwebui --region REGION \
  --format=export > openwebui-service.yaml
gcloud run services get-iam-policy openwebui --region REGION \
  --format=yaml > openwebui-iam.yaml
```

请单独备份数据库，因为导出仅覆盖服务和 IAM 配置。IAM 和域名设置也需要单独恢复。此流程需要停机并重建服务。如果这种运维模式不适用，可考虑 GKE 或能够明确控制应用进程停止的虚拟机或容器平台。

迁移后请勿将流量路由到不兼容的旧镜像。必要时恢复兼容的数据库和存储状态。参见[备份与恢复](/getting-started/updating#backup--restore)。

## 故障排查与移除 {#troubleshooting-and-removal}

| 现象 | 检查项 |
| :--- | :--- |
| 服务在登录页之前返回 403 | Cloud Run 的 IAM/入口策略与浏览器的访问路径。 |
| 启动失败 | 端口、启动预算、数据库私有 IP 路由/TLS、密钥权限与日志。 |
| Redis 无法连接 | VPC 出口、防火墙/DNS、认证/TLS，以及 Redis 集群模式。 |
| 文件消失或上传失败 | `STORAGE_PROVIDER=gcs`、存储桶名称、服务账号权限，以及外部向量存储。 |
| 长会话后 WebSocket 断开 | 请求超时与客户端重连。 |
| 后台任务暂停或消失 | 检查 CPU 分配、最少实例数和进程终止情况。需要在实例停止后继续运行的任务，应使用持久化作业基础设施。 |

删除 Cloud Run 服务或作业后，单独预配的 Cloud SQL、Redis、Cloud Storage 和 Secret Manager 资源仍会保留。仅按备份和保留策略移除这些资源。
