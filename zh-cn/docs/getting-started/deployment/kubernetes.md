---
slug: /deployment/kubernetes
sidebar_position: 1
title: "Kubernetes 部署"
description: "使用 Helm 在 Kubernetes 上部署 Open WebUI，从单个持久化实例到使用共享服务的生产部署。"
---

# Kubernetes 部署 {#kubernetes-deployment}

使用官方 Open WebUI Helm chart 在你的 Kubernetes 集群上部署。本指南在一处集中讲解准备、安装、验证与更新。

如需企业版许可部署，请参阅[企业版 Helm 部署指南](/enterprise/deployment/kubernetes-helm)。

Open WebUI 会连接到现有的模型服务器或 API。示例只部署 Open WebUI，其 Pod 不使用 GPU。

## 选择部署方式 {#choose-your-deployment}

| 路径 | 你会得到什么 | 何时使用 |
| :--- | :--- | :--- |
| [单副本](#single-replica) | 一个应用 Pod，并为数据库和文件挂载持久卷。 | 你希望在适合 SQLite 的存储上进行简单安装。 |
| [生产环境](#production) | 一个或多个应用 Pod，使用共享的 PostgreSQL、Redis 和对象存储。 | 你需要共享服务、多个副本，或存储不适合 SQLite。 |

两种方案都能使用企业版许可。请根据并发聊天、文档处理和模型延迟确定副本数量。

**请按顺序执行第 1–5 步。** 在第 3 步中选择一条部署路径。许可、品牌定制、扩缩容与维护将在之后讲解。

## 1. 检查你的集群 {#1-check-your-cluster}

你需要一个正在运行的 Kubernetes 集群、Helm 3，以及已针对该集群配置好的 `kubectl`。你还需要创建命名空间、工作负载、Service 和 Secret 的权限，以及访问 chart 仓库、容器镜像仓库和模型端点的权限。

```bash
kubectl config current-context
kubectl get nodes
kubectl create namespace openwebui
helm repo add open-webui https://open-webui.github.io/helm-charts
helm repo update
```

**预期结果：** 节点处于就绪状态，且 `openwebui` 命名空间已存在。如果命名空间已存在，请直接复用。

本指南固定使用 **chart 18.0.0** 与 **application v0.13.0**。Chart 版本与应用版本彼此独立。修改版本之前，请查阅[已发布的 chart](https://github.com/open-webui/helm-charts/tree/open-webui-18.0.0/charts/open-webui)与[镜像参考](/getting-started/quick-start#image-variants)。

## 2. 配置应用 {#2-configure-the-application}

### 保存签名密钥与模型 API 密钥 {#store-the-signing-key-and-model-api-key}

生成一次签名密钥，然后将其保存在密钥管理器中，供日后重启与恢复使用：

```bash
openssl rand -hex 32
```

在 Git 仓库之外的私有目录中创建 `secrets.env`。输入实际凭据前，将权限设为 `600`。替换两处占位符。值应为单行，外部不要加引号。

```ini title="secrets.env"
WEBUI_SECRET_KEY=REPLACE_WITH_GENERATED_KEY
OPENAI_API_KEY=REPLACE_WITH_MODEL_API_KEY
```

```bash
kubectl -n openwebui create secret generic openwebui-secrets \
  --from-env-file=secrets.env
```

**预期结果：** Secret `openwebui-secrets` 已创建。Kubernetes Secret 需要恰当的 RBAC 与静态加密。你也可以使用负责管理密钥的 Operator 创建同名的 Secret 和键。

### 保存共享的 Helm 配置值 {#save-the-shared-helm-values}

将以下内容保存为 `values-common.yaml`。把 `https://models.example.com/v1` 替换为你自己的 OpenAI 兼容 API 基础 URL。你的 Pod 必须能够访问它，并且它的模型列表中必须包含一个聊天模型。

<details>
<summary>Show values-common.yaml</summary>

```yaml title="values-common.yaml"
fullnameOverride: openwebui
workload:
  kind: Deployment
strategy:
  type: Recreate
image:
  repository: ghcr.io/open-webui/open-webui
  tag: v0.13.0
ollama:
  enabled: false
pipelines:
  enabled: false
terminals:
  enabled: false
tika:
  enabled: false
service:
  type: ClusterIP
  port: 80
openaiBaseApiUrl: https://models.example.com/v1
openaiApiKeyExistingSecret: openwebui-secrets
openaiApiKeyExistingSecretKey: OPENAI_API_KEY
resources:
  requests:
    cpu: 500m
    memory: 1Gi
  limits:
    cpu: '2'
    memory: 4Gi
startupProbe:
  httpGet:
    path: /health
    port: http
  periodSeconds: 10
  timeoutSeconds: 5
  failureThreshold: 60
readinessProbe:
  httpGet:
    path: /ready
    port: http
  periodSeconds: 10
  timeoutSeconds: 5
livenessProbe:
  httpGet:
    path: /health
    port: http
  periodSeconds: 30
  timeoutSeconds: 5
  failureThreshold: 3
extraEnvVars:
  WEBUI_SECRET_KEY:
    valueFrom:
      secretKeyRef:
        name: openwebui-secrets
        key: WEBUI_SECRET_KEY
  UVICORN_WORKERS: '1'
```

</details>

这些值使应用的资源名称可预测，通过 Secret 引用其凭据，并配置健康探针。启动完成、数据库及 Redis（如已配置）均能响应后，`/ready` 才会响应。发布期间，`Recreate` 会先停止旧应用 Pod，再启动替代 Pod。资源请求和限制仅供初始配置，后续应根据实测用量调整。

Chart 支持映射形式的 `extraEnvVars`，这里用它合并多个文件中的设置。Chart 默认使用列表，因此 Helm 3 可能报告合并警告。安装前，在渲染后的清单中确认环境变量和 Secret 引用。

## 3. 选择存储配置 {#3-choose-a-storage-configuration}

将以下**其中一份**配置与 `values-common.yaml` 放在一起保存。

### 单副本 {#single-replica}

检查你现有的存储类：

```bash
kubectl get storageclass
```

选择具备可靠文件锁定和低延迟文件系统访问、适合 SQLite 的存储，例如本地存储或块存储。不要把 SQLite 放在 NFS、SMB 或其他共享网络文件系统上。如果你的存储不合适，请使用搭配 PostgreSQL 的生产环境配置。参见[数据库存储指引](/getting-started/advanced-topics/scaling#step-1-switch-to-postgresql)。

将以下内容保存为 `values-single.yaml`，并替换 `your-storage-class`：

```yaml title="values-single.yaml"
replicaCount: 1
websocket:
  enabled: true
  manager: ''
  redis:
    enabled: false
persistence:
  enabled: true
  provider: local
  storageClass: your-storage-class
  accessModes:
  - ReadWriteOnce
  size: 10Gi
  annotations:
    helm.sh/resource-policy: keep
ingress:
  enabled: false
extraEnvVars:
  ENABLE_DB_MIGRATIONS: 'true'
```

该 PVC 会在 `/app/backend/data` 下保存 SQLite、本地向量数据、上传文件和模型缓存。副本数与工作进程数都请保持为 1。keep 注解会在 Helm 卸载时保留这个 PVC。

本地嵌入模型可能在首次启动时下载。请允许模型下载所需的访问，或提前准备这些文件。此方案可选用 Redis。用于生产前，请阅读[令牌吊销](/getting-started/advanced-topics/hardening#token-revocation)。

### 生产环境 {#production}

安装前请先预配这些服务。下方 Chart 配置会连接到它们。

| 服务 | 需要准备的内容 |
| :--- | :--- |
| PostgreSQL + PGVector | 一个具备 schema 迁移权限的应用数据库与角色。请让数据库管理员在该数据库中启用 `vector` 扩展。 |
| Redis | 一个共享端点，并按需配置认证与 TLS。 |
| S3 兼容存储 | 一个已有的存储桶，以及具备所需读、写、列举和删除权限的凭据。 |
| 嵌入 API | 一个 OpenAI 兼容的嵌入端点、其 API 密钥，以及受支持的嵌入模型 ID。 |
| 内容提取 | 一个可达的 Apache Tika 服务。 |
| HTTPS 访问 | 已安装的 ingress controller、一个 DNS 主机名，以及它的 TLS 证书与私钥。 |

PGVector 会取代默认的 ChromaDB，因为后者的本地 SQLite 存储无法由多个副本共享。参见[外部向量数据库](/getting-started/advanced-topics/scaling#step-4-switch-to-an-external-vector-database)。

在应用网络内，验证数据库登录与向量扩展、Redis 访问、存储桶的上传/下载/删除、模型响应、嵌入请求以及 Tika 访问。按需为这些服务配置网络策略与私有 CA 信任。

:::warning 已有安装
这些值适用于新建的数据库和存储桶。现有 SQLite 用户、聊天和设置仍保留在 SQLite 数据库中。对于已有数据的部署，更换后端前请规划数据迁移、文件传输以及向量迁移或重建索引。
:::

创建一个私有的 `backends.env`，像保护 `secrets.env` 一样保护它，并替换其中的占位符。对数据库与 Redis 凭据中的特殊字符进行 URL 编码。请使用你的数据库服务商所要求的 [TLS 参数](/reference/env-configuration#database_url)。

```ini title="backends.env"
DATABASE_URL=postgresql://REPLACE_USER:REPLACE_PASSWORD@postgres.example.com:5432/openwebui
REDIS_URL=rediss://default:REPLACE_PASSWORD@redis.example.com:6379/0
RAG_OPENAI_API_KEY=REPLACE_WITH_EMBEDDING_API_KEY
S3_ACCESS_KEY_ID=REPLACE_WITH_STORAGE_ACCESS_KEY
S3_SECRET_ACCESS_KEY=REPLACE_WITH_STORAGE_SECRET_KEY
```

```bash
kubectl -n openwebui create secret generic openwebui-backends \
  --from-env-file=backends.env
kubectl -n openwebui create secret tls openwebui-tls \
  --cert=/path/to/tls.crt --key=/path/to/tls.key
```

将下方内容保存为 `values-production.yaml`。替换主机名、Ingress 类、存储桶、区域和嵌入模型。让 `WEBUI_URL` 与 Ingress 主机名保持一致。即使 Ingress 仍处于关闭状态，首次启动时也必须使用正确的值。

<details>
<summary>Show values-production.yaml</summary>

```yaml title="values-production.yaml"
replicaCount: 3
websocket:
  enabled: true
  manager: redis
  redis:
    enabled: false
  existingSecret: openwebui-backends
  existingSecretKey: REDIS_URL
databaseUrl: ''
persistence:
  enabled: false
  provider: s3
  s3:
    bucket: openwebui
    region: us-east-1
    endpointUrl: https://s3.example.com
    accessKeyExistingSecret: openwebui-backends
    accessKeyExistingAccessKey: S3_ACCESS_KEY_ID
    secretKeyExistingSecret: openwebui-backends
    secretKeyExistingSecretKey: S3_SECRET_ACCESS_KEY
ingress:
  enabled: true
  class: your-ingress-class
  host: ai.example.com
  tls: true
  existingSecret: openwebui-tls
extraEnvVars:
  WEBUI_URL: https://ai.example.com
  DATABASE_URL:
    valueFrom:
      secretKeyRef:
        name: openwebui-backends
        key: DATABASE_URL
  VECTOR_DB: pgvector
  PGVECTOR_CREATE_EXTENSION: 'false'
  RAG_EMBEDDING_ENGINE: openai
  RAG_EMBEDDING_MODEL: REPLACE_WITH_EMBEDDING_MODEL_ID
  RAG_OPENAI_API_BASE_URL: https://embeddings.example.com/v1
  RAG_OPENAI_API_KEY:
    valueFrom:
      secretKeyRef:
        name: openwebui-backends
        key: RAG_OPENAI_API_KEY
  CONTENT_EXTRACTION_ENGINE: tika
  TIKA_SERVER_URL: http://tika.example.com:9998
  ENABLE_DB_MIGRATIONS: 'false'
```

</details>

Chart 使用同一个 Secret 设置应用和 WebSocket 的 Redis URL。PostgreSQL 保存应用记录和向量（除非设置了 [`PGVECTOR_DB_URL`](/reference/env-configuration#pgvector_db_url)，否则 PGVector 使用 `DATABASE_URL`）。存储桶保存上传文件。此配置中的 `/app/backend/data` 是临时的，因此替换 Pod 时，保存在这些共享后端之外的本地缓存和特定功能文件会丢失。

仅运行一个生产副本时，在此文件中设置 `replicaCount: 1`。更多副本需要足够的数据库连接容量及共享服务。需要抵御单节点故障时，将副本部署在不同节点上。参见[扩展指南](/getting-started/advanced-topics/scaling)。

slim 镜像支持这套配置用到的所有服务，因此使用它时可以设置 `image.tag: v0.13.0-slim`，获得体积小得多的镜像而不含本地机器学习栈。参见[slim 镜像省略了哪些内容](/getting-started/quick-start#what-slim-leaves-out)。

## 4. 使用 Helm 安装 {#4-install-with-helm}

选择你保存的配置：

```bash
# Choose ONE:
OPENWEBUI_PROFILE=values-single.yaml
# OPENWEBUI_PROFILE=values-production.yaml
```

两条路径都以**恰好一个启用迁移的工作进程**启动，并禁用 ingress。请先检查渲染出的 manifest，然后安装：

```bash
helm template openwebui open-webui/open-webui \
  --version 18.0.0 --namespace openwebui \
  -f values-common.yaml -f "$OPENWEBUI_PROFILE" \
  --set replicaCount=1 --set ingress.enabled=false \
  --set-string extraEnvVars.ENABLE_DB_MIGRATIONS=true > rendered.yaml

helm install openwebui open-webui/open-webui \
  --version 18.0.0 --namespace openwebui \
  -f values-common.yaml -f "$OPENWEBUI_PROFILE" \
  --set replicaCount=1 --set ingress.enabled=false \
  --set-string extraEnvVars.ENABLE_DB_MIGRATIONS=true \
  --wait --timeout 15m

kubectl -n openwebui rollout status deployment/openwebui --timeout=10m
kubectl -n openwebui get pods,pvc,services
```

**预期结果：** 一个处于就绪状态的应用 Pod。单副本路径还会有一个已绑定的 `openwebui` PVC。镜像拉取与首次模型下载可能需要几分钟。

如果 Helm 超时，请检查 `helm status openwebui -n openwebui`、Pod 事件与日志。如果 release 已存在，请使用相同的引导参数改用 `helm upgrade` 重试。在初始化成功之前不要增加副本。

## 5. 打开并验证 Open WebUI {#5-open-and-verify-open-webui}

让下面这条命令保持运行：

```bash
kubectl -n openwebui port-forward service/openwebui 3000:80
```

打开 [http://localhost:3000](http://localhost:3000)，创建第一个管理员账户，选择一个模型并发送一条消息。如果模型缺失，请检查 **Settings → Connections**（管理员区域）。

在对外开放服务之前，请禁用开放注册或配置你的[身份提供方](/features/authentication-access/auth/sso)。请阅读[加固指南](/getting-started/advanced-topics/hardening)。

### 完成生产环境安装 {#finish-the-production-installation}

对于生产环境路径，请在第一个副本成功初始化之后应用已保存的配置：

```bash
helm upgrade openwebui open-webui/open-webui \
  --version 18.0.0 --namespace openwebui \
  -f values-common.yaml -f values-production.yaml \
  --wait --timeout 15m
kubectl -n openwebui rollout status deployment/openwebui --timeout=10m
kubectl -n openwebui get pods,ingress
```

这会在所有副本上禁用迁移、应用期望的副本数，并启用 ingress。预期会短暂重启。请把 DNS 指向你的 ingress controller，然后打开你的 HTTPS 主机名。

请为你的 controller 配置 WebSocket、无缓冲的流式响应、合适的请求/空闲超时，以及你所需的上传大小。Socket.IO 在 `/ws/socket.io/` 下提供服务，因此基于路径的 ingress 必须转发该前缀并带上 upgrade 头。参见[连接故障排查](/troubleshooting/broken-page-or-replies)。

只有在设置**最大上传大小**（`RAG_FILE_MAX_SIZE`）或知识库文件限制后，Open WebUI 才会执行大小限制。它返回的 `413` 会带有消息 `Oops! The file you're trying to upload is too large.`。知识库上传时的其他 `413` 来自 Ingress 控制器或其前方的其他代理，例如服务网格或 CDN。按[关键配置说明](/getting-started/advanced-topics/https/requirements#which-open-webui-settings-go-with-the-proxy)提高请求体大小限制。在 NGINX Ingress Controller 上，请使用 [`nginx.ingress.kubernetes.io/proxy-body-size`](https://kubernetes.github.io/ingress-nginx/user-guide/nginx-configuration/annotations/#custom-max-body-size) 注解，或在其 ConfigMap 中设置适用于所有 Ingress 规则的 `proxy-body-size`。

开启 WebSocket 时可选用会话亲和性，设置 [`ENABLE_WEBSOCKET_SUPPORT=false`](/reference/env-configuration#enable_websocket_support) 时则必须启用。参见[会话亲和性](/troubleshooting/broken-page-or-replies#session-affinity-sticky-sessions)。在 NGINX Ingress Controller 上，将以下注解添加到 Ingress 资源：

```yaml
metadata:
  annotations:
    nginx.ingress.kubernetes.io/affinity: 'cookie'
    nginx.ingress.kubernetes.io/session-cookie-name: 'open-webui-session'
    nginx.ingress.kubernetes.io/session-cookie-expires: '172800'
    nginx.ingress.kubernetes.io/session-cookie-max-age: '172800'
```

### 验证部署 {#verify-the-deployment}

- **聊天：** 登录，流式接收模型响应，然后重新打开已保存的会话。
- **持久性：** 运行 `kubectl -n openwebui rollout restart deployment/openwebui`，等待重启完成，必要时重新建立端口转发，并确认会话仍然存在。
- **生产环境的文档检索：** 上传一份包含容易辨认的事实的小文档。确认索引完成，再就该事实提问，验证能否检索到正确的来源。检查上传的对象是否存在于存储桶中。
- **多副本：** 在不同本地端口上分别端口转发两个不同的 Pod，分别登录，并验证两者都能访问同一份已保存的会话和同一个上传文件。同时也要通过 ingress 测试。运行在被替换 Pod 上的流式响应可能需要重试。

就绪的 Pod 已连接到数据库和 Redis。模型 API、存储和许可还需通过上面的检查。许多应用设置会在首次启动后持久保存，因此后续环境变量更改可能无法覆盖它们。参见[配置持久化](/reference/env-configuration)。

## 企业许可与品牌定制 {#enterprise-licensing-and-branding}

<details>
<summary>Add an enterprise license</summary>

创建一个私有且权限受限的 `license.env`，其中包含 `LICENSE_KEY=YOUR_ISSUED_KEY`，然后为它创建 Secret：

```bash
kubectl -n openwebui create secret generic openwebui-license \
  --from-env-file=license.env
```

在 `values-common.yaml` 的 `extraEnvVars` 下添加以下条目，与已有条目并列：

```yaml
  LICENSE_KEY:
    valueFrom:
      secretKeyRef:
        name: openwebui-license
        key: LICENSE_KEY
```

安装前创建 Secret，或按下文更新步骤应用更改。变更作为环境变量注入的 Secret 需要替换 Pod。在应用的管理界面中确认企业版状态及许可用户上限符合预期。

</details>

<details>
<summary>Use your own branding image or managed branding</summary>

对于内部维护的品牌定制，请构建你获得许可的分支镜像并推送到你的镜像仓库。修改 `values-common.yaml` 中已有的镜像设置，并添加拉取 Secret 引用：

```yaml
image:
  repository: registry.example.com/platform/openwebui
  tag: v0.13.0-branding.1
imagePullSecrets:
  - name: openwebui-registry
```

请通过你认可的镜像仓库凭据流程，在同一命名空间中创建该 Secret，例如：

```bash
kubectl -n openwebui create secret generic openwebui-registry \
  --type=kubernetes.io/dockerconfigjson \
  --from-file=.dockerconfigjson=/path/to/private/docker-config.json
```

请使用不可变的镜像标签，并通过下面的更新流程进行部署。在运行中的 Pod 内部所做的修改，会在 Pod 被替换后丢失。

托管品牌定制通过许可配置下发。[许可实现](https://github.com/open-webui/open-webui/blob/v0.13.0/backend/open_webui/utils/auth.py)会尝试在启动时通过 HTTPS 从 `api.openwebui.com` 和 `licenses.api.openwebui.com` 获取配置。请允许此流程所需的 DNS 解析和出站 HTTPS。自定义品牌图像仍需要上述许可网络访问。对于断网部署，请向企业联络人获取受支持的离线许可预配说明。

</details>

## 更新与恢复 {#updates-and-recovery}

请在维护窗口操作。常规 Deployment 发布期间，`Recreate` 可防止新旧 Pod 同时运行。每次仅启动一个启用了迁移的工作进程。

1. 记录已部署的镜像、chart 与配置值，保留你的签名密钥，并准备好备份。停止入口流量，并暂停任何可能重启应用 Pod 的自动扩缩容器或 GitOps 协调流程。
2. 停止**所有**共享该数据库的应用实例，并等待它们终止：

```bash
kubectl -n openwebui scale deployment/openwebui --replicas=0
kubectl -n openwebui wait --for=delete pod \
  -l app.kubernetes.io/instance=openwebui,app.kubernetes.io/name=open-webui \
  --timeout=10m
```

3. 对单副本路径执行 PVC 的最终备份，或对生产环境执行 PostgreSQL 与对象存储的最终备份。
4. 更新 `values-common.yaml` 中的镜像标签，并查看目标版本的发布说明。如果你使用了新的 shell，请重新把 `OPENWEBUI_PROFILE` 设为你保存的配置。启动一个启用迁移的工作进程，并保持 ingress 禁用：

```bash
helm upgrade openwebui open-webui/open-webui \
  --version 18.0.0 --namespace openwebui \
  -f values-common.yaml -f "$OPENWEBUI_PROFILE" \
  --set replicaCount=1 --set ingress.enabled=false \
  --set-string extraEnvVars.ENABLE_DB_MIGRATIONS=true \
  --wait --timeout 15m
kubectl -n openwebui logs deployment/openwebui -c open-webui --tail=100
```

5. 使用端口转发验证启动情况与已有数据。对于生产环境，请运行**完成生产环境安装**一节中的命令，恢复正常的副本数，重新启用 ingress，并禁用迁移。单副本配置会在它唯一的工作进程上保持迁移启用。在恢复正常流量与控制器之前，请重复执行上述验证检查。

更换 Chart 版本时，还要阅读其发行说明，并更新命令中的 `--version`。初始化失败时，停止其他副本并调查。Helm 回滚（包括使用 `--atomic`）仅撤销 Kubernetes 资源的更改。已应用的数据库迁移会保留。要恢复到不兼容的旧应用，必须恢复兼容的数据库和存储状态。参见[备份与恢复](/getting-started/updating#backup--restore)。

## 可选：自动扩缩容 {#optional-autoscaling}

<details>
<summary>Add an HPA and PodDisruptionBudget after the production deployment works</summary>

将下列独立资源保存为 `scaling.yaml`。HPA 需要可用的指标 API 及 CPU 资源请求。先确认 `kubectl top pods -n openwebui` 可正常运行。

```yaml title="scaling.yaml"
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: openwebui
  namespace: openwebui
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: openwebui
  minReplicas: 2
  maxReplicas: 4
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: openwebui
  namespace: openwebui
spec:
  minAvailable: 1
  selector:
    matchLabels:
      app.kubernetes.io/instance: openwebui
      app.kubernetes.io/name: open-webui
```

使用 `kubectl -n openwebui apply -f scaling.yaml` 应用配置。这些阈值是用于初始配置的示例，请根据实际负载调整。按最大副本数规划数据库连接，避免 GitOps 覆盖 HPA 对 `spec.replicas` 的修改。每个工作进程都有同步和异步数据库引擎，每个引擎都能打开 `DATABASE_POOL_SIZE` + `DATABASE_POOL_MAX_OVERFLOW` 个连接（未设置 `DATABASE_POOL_SIZE` 时使用 SQLAlchemy 的 5 + 10）。使用 `VECTOR_DB=pgvector` 时，PGVector 会创建自己的连接池，容量为 `PGVECTOR_POOL_SIZE` + `PGVECTOR_POOL_MAX_OVERFLOW`（未设置时同样为 5 + 10），即使它使用的是 `DATABASE_URL`。Helm 升级也可能重置副本数。

更新前，使用 `kubectl -n openwebui delete hpa openwebui` 移除此 HPA，暂停任何会重新创建它的控制器。仅在验证恢复后的部署后，重新应用该 HPA。PDB 仅限制节点排空等主动驱逐。

</details>

## 故障排查 {#troubleshooting}

```bash
kubectl -n openwebui get pods,pvc,services,ingress
kubectl -n openwebui get events --sort-by=.metadata.creationTimestamp
kubectl -n openwebui describe deployment openwebui
kubectl -n openwebui logs deployment/openwebui -c open-webui --tail=100
```

| 现象 | 检查项 |
| :--- | :--- |
| Pod 或 PVC 处于 Pending | 可用资源、StorageClass、访问模式以及调度器事件。生产环境的 S3 配置不会创建应用 PVC。 |
| ImagePullBackOff 或 init 容器失败 | 镜像标签、镜像仓库访问、拉取 Secret，以及 `copy-app-data` 的日志。 |
| 缺少 Secret 或键 | 同一命名空间中的确切 Secret 与键名。避免把凭据打印到诊断信息中。 |
| 数据库初始化失败 | 数据库登录/TLS、schema 权限、向量扩展，以及恰好一个启用迁移的工作进程。 |
| 上传或检索失败 | 存储桶权限、Tika 访问、嵌入模型/凭据，以及向量数据库连通性。 |
| 登录循环或设置不一致 | 共享签名密钥、数据库、Redis、公开 URL，以及已持久化的配置。 |
| 流式响应中断 | Redis 连通性、ingress 缓冲、WebSocket 处理，以及请求/空闲超时。 |
| 缺少许可 | 已发放的许可、Secret 引用、Pod 替换，以及许可端点访问。 |
| OOMKilled 或启动超时 | 应用日志、内存占用、模型下载，以及数据库延迟。 |

更多诊断信息请参阅[多副本故障排查](/troubleshooting/broken-page-or-replies#several-replicas)。

## 卸载时避免误删数据 {#uninstall-without-accidentally-deleting-data}

如果你安装了 `scaling.yaml`，请先删除这些可选资源。然后卸载 release：

```bash
helm uninstall openwebui --namespace openwebui
```

单副本配置的**保留注解**会保留其 PVC。使用 `kubectl -n openwebui get pvc openwebui` 验证。请勿假设所有 Chart 配置都会保留 PVC。要复用它，请设置 `persistence.existingClaim: openwebui` 并复用签名密钥。

卸载这项发布后，外部生产数据库、对象存储和单独创建的 Secret 仍会保留。按恢复策略保留备份和凭据。

:::danger 有意删除数据
删除命名空间将删除其中的 Secret 和 PVC。仅在无需这些数据且已做好必要备份后，才删除保留的 `openwebui` PVC。其回收策略也可能删除底层存储。
:::
