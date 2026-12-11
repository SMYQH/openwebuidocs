需要安装 [Docker](https://docs.docker.com/get-docker/)。将 `your-secret-key` 替换为 `openssl rand -hex 32` 的输出，再运行下列命令拉取镜像并启动容器：

```bash
docker run -d -p 3000:8080 --add-host=host.docker.internal:host-gateway -v open-webui:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui --restart always ghcr.io/open-webui/open-webui:main
```

| 参数 | 作用 |
|---|---|
| `-p 3000:8080` | 界面运行在你机器的 3000 端口上。如果 3000 已被占用，请修改左边的数字。右边的数字请保持为 8080，这是 Open WebUI 在容器内监听的端口（除非你设置了 `PORT`）。使用 `-p 3000:3000` 时页面永远加载不出来。 |
| `-v open-webui:/app/backend/data` | 对话、用户和设置都保存在该卷中。卷在更新后仍会保留，请始终挂载它。挂载点应为 `/app/backend/data`。挂载到 `/app/backend` 会[遮住](https://docs.docker.com/engine/storage/volumes/)镜像中的应用代码，导致容器运行挂载内容中的代码，看上去更新不起作用。 |
| `--add-host=host.docker.internal:host-gateway` | 让容器能够访问运行在你机器上的 Ollama 或其他任何服务。 |
| `--restart always` | 重启之后自动恢复运行。 |
| `-e WEBUI_SECRET_KEY=your-secret-key` | 设置一次并妥善保存。没有固定的密钥，每次重建容器都会让所有人退出登录。用 `openssl rand -hex 32` 生成一个。 |

日志行 `Waiting for application startup.` 每次正常启动都会出现。日志显示 `Uvicorn running on http://0.0.0.0:8080` 后，Open WebUI 才会接受连接。

## 镜像变体 {#image-variants}

| 标签 | 适用场景 |
|-----|----------|
| `:main` | 标准镜像（推荐）。功能齐全：应用本身加上内置的语音转文字和 embedding 模型。 |
| `:dev` | 来自 `dev` 分支的预发布（每夜）构建。修复和新功能最先到达这里。参见[使用开发分支](#using-the-dev-branch)。 |
| `:slim`、`:main-slim` | Linux/amd64 平台上的下载大小约为 **197 MB**，比 `:main`（1.62 GB）**小 88%**。使用模型提供商时，聊天体验相同。参阅[为何选择 slim？](#what-slim-leaves-out) |
| `:cuda` | 在 NVIDIA GPU 上运行 Open WebUI 自带的本地模型（嵌入、重排序、本地 Whisper），使用 CUDA 12.8（在 `docker run` 中加入 `--gpus all`）。聊天速度取决于模型服务器。参阅 [GPU 支持](#gpu-support-nvidia) |
| `:cuda126` | 与 `:cuda` 相同，基于 CUDA 12.6 构建 |
| `:ollama` | 在容器内捆绑 Ollama，适合一体化部署 |

每个变体也有对应的开发构建：`:dev-slim`、`:dev-cuda`、`:dev-cuda126` 和 `:dev-ollama`。简短标签 `:slim`、`:cuda`、`:cuda126` 和 `:ollama` 跟随 `main`。请选择一个变体。Slim 无法与 CUDA 或内置 Ollama 一起使用。

### 为什么选择 slim？ {#what-slim-leaves-out}

**下载大小从 1.62 GB 降到 197 MB，聊天体验相同。** `:slim` 镜像比 `:main` **小 88%**，**全新拉取时少下载约 1.42 GB**。配置新机器或部署新实例时，下载 Open WebUI 所需的时间更短。它可搭配托管 API、自建模型服务器或单独的 Ollama 实例使用，同机运行的实例也可以。

以上是 Linux/amd64 上的压缩下载体积，核验于 2026 年 10 月 16 日。体积会随构建和架构变化。`:slim` 与 `:main-slim` 是同一个镜像的两个标签。

<!-- Verified from GHCR manifest layer sizes on October 16, 2026. main linux/amd64: sha256:d90e4762f94cae56e74d329a176f0dc76c6460ee7cb01ad6e4b91a503aa70d66 = 1,620,712,040 bytes; slim linux/amd64: sha256:c5645947013018ed78b0740ccdb29a01a673dbfd815ac168c641d9a80427ca9f = 197,296,335 bytes. -->

体积的节省来自于不包含捆绑的机器学习栈，其中包括 PyTorch、本地 embedding 与语音运行时，以及文档处理工具和可选的数据库与存储客户端。如果你使用 Open WebUI 通过 API 与模型对话，这些依赖本来就会闲置在你的容器中。

**要开始使用，请将上方 Docker 命令中的 `:main` 改为 `:slim`。** 默认 SQLite 数据库与本地文件存储照常工作。连接模型提供商即可开始聊天。基础聊天配置无需额外服务。

对于知识检索、文档提取或语音，slim 需要连接由相应服务来完成这些工作。如果你已经在使用这些服务，或者只需要聊天，它会是一个合适的选择。如果你希望 Open WebUI 在自己的容器内完成 embedding、语音识别和文档提取，请选择标准镜像。下表列出了每项功能对应的配置方式。

#### 内存占用 {#slim-memory-usage}

在 2026 年 10 月 16 日的测试中，Open WebUI 0.12.3 的 Slim 镜像在 Docker Desktop 的 Linux/arm64 环境中空闲时**占用约 300 MiB 内存**。这只计算 Open WebUI 容器。浏览器、Docker 虚拟机、模型服务器和外部服务还需要各自的内存。启动和处理实际负载时请预留额外内存，空闲占用只是基准值。

#### 将现有部署迁移到 slim {#moving-an-existing-deployment-to-slim}

切换前请检查你的数据库和文件存储：

- **数据库：** SQLite 和 PostgreSQL 在 slim 上都可用，它们是 Open WebUI 支持的两种数据库。PostgreSQL 的 AWS RDS IAM 认证需要标准镜像。
- **文件存储：** 支持本地文件和 S3（`STORAGE_PROVIDER=s3`）。Azure Blob 和 Google Cloud Storage 需要标准镜像。

Slim 会在启动时检查这些设置，并对不支持的配置报错。默认安装已经使用 SQLite 和本地文件。

#### 每项功能需要什么 {#what-each-feature-needs}

| 如果你需要 | 让 slim 指向 | 否则 |
|---|---|---|
| **文档、知识库或 RAG** | 配置嵌入提供商，将 `RAG_EMBEDDING_ENGINE` 设为 `ollama`、`openai` 或 `azure_openai` | 嵌入调用返回 503，设置中无法保存本地引擎 |
| | 使用安装了 pgvector 的 PostgreSQL，它是 slim 默认且唯一的向量存储。`DATABASE_URL` 指向 PostgreSQL 时会使用该值，否则需要设置 `PGVECTOR_DB_URL` | 首次检索时返回 503。其他功能不受影响，因为只在用到向量存储时才会打开它 |
| **PDF 和 Office 文件** | Tika、Docling、外部提取器或云端引擎 | 上传此类文件会返回 503。纯文本格式仍由 slim 自行读取 |
| **语音输入** | 使用任一外部语音转文字引擎，如 OpenAI、Deepgram、Azure 或 Mistral | 不提供本地 Whisper，且设置中无法选择它 |
| **语音回复** | 任意外部文字转语音引擎 | 不提供本地 Transformers 语音，且请求语音会返回 503 |
| **网页搜索** | 使用 DDGS 以外的任意提供商 | 设置中的 DDGS 选项显示为灰色，无法保存 |
| **重排序** | 外部 reranker | 选择本地重排序模型会被拒绝 |
| **代码解释器** | 无需额外服务，但浏览器会直接从 `cdn.jsdelivr.net` 下载 Python 软件包 | 浏览器无法访问该 CDN 时，代码执行失败 |

**Playwright** 网页加载器也不可用，因此需使用普通 HTTP 或外部网页加载器获取页面。由于没有 **Transformers** 文本切分器，请使用字符切分器或 tiktoken token 切分器。Slim 也没有 `git`，若工具或函数需要直接从仓库安装依赖，请用标准镜像。

如果你只是把 Open WebUI 当作托管模型的聊天前端，上述内容都不适用，slim 就是更小的镜像。

#### 没有服务也能用的功能 {#what-still-works-without-a-service}

- **纯文本提取。** `csv`、`html`、`txt`、`md`、`markdown`、`rst`、`xml` 以及其他被识别为文本的格式都由 slim 自行读取。
- **重排序，只是方式不同。** 把重排序模型留空，结果会依据已有的 embedding 以余弦相似度打分，这不需要任何模型运行时。
- **音频直通。** Slim 无法转码。外部提供商返回的语音会按原始格式提供。如果返回浏览器无法播放的格式，系统会在存储前拒绝该音频。

#### 自行构建 {#building-it-yourself}

如果自定义镜像修改了 `backend/requirements.txt` 或 `backend/requirements-slim.txt`，必须运行 `backend/update-locks.sh`（需要 [uv](https://docs.astral.sh/uv/)）重新生成带哈希固定的锁文件，否则修改不会生效。`USE_SLIM=true` 无法和 `USE_CUDA=true` 或 `USE_OLLAMA=true` 一起使用，同时设置会让构建报错并停止。

#### 离线与隔离网络环境 {#offline-and-air-gapped}

Slim 从不下载模型，因为它无法运行模型；而在隔离网络环境中，部署只需要访问你自有网络上的相应服务。`OFFLINE_MODE=true` 仍会屏蔽对 Hugging Face 的流量以及版本检查。

有两项功能会在首次使用时访问互联网。**分词分割器**会下载其 tiktoken 编码，因此离线实例应使用字符分割器。**代码解释器**会让浏览器从 `cdn.jsdelivr.net` 拉取其 Python 包，因为 slim 只包含 Pyodide 运行时，而标准镜像则捆绑了这些包。隔离网络环境的实例应关闭代码解释器，或改用标准镜像。

### 标签的更新机制 {#how-the-tags-update}

`:main` 和 `:latest` 是**同一个滚动更新的镜像**。两者都指向 `main` 分支的最新构建。每次有改动合入都会重建，因此摘要会随着开发进度变化。`:latest` 跟随 `main`。要使用最新稳定版本，请固定到一个版本标签。

`:dev` 是 `dev` 分支的同一套机制，同样是滚动的。它就是预发布版本，实际上相当于每夜构建，并且会比这些修复和功能出现在 `:main` 下早好几周。

版本标签（例如 `:vX.Y.Z` 以及简写的 `:X.Y.Z`）**固定**在某一个稳定发布版本上，永不改变。`:X.Y` 跟随该次版本线的最新补丁发布。`:git-<short-sha>` 固定到某一个确切提交。

因此，`:main` 和具体的发行标签在同一时间可能显示不同的镜像摘要。`:main` 包含该版本发布之后合入的所有改动，而版本标签仍固定在发布时的状态。

| 标签 | 指向 | 是否不可变？ |
| :--- | :--- | :--- |
| `:main`, `:latest` | `main` 分支的最新构建 | 否（滚动） |
| `:dev` | `dev` 分支的最新构建，即预发布版本 | 否（滚动） |
| `:vX.Y.Z`, `:X.Y.Z` | 某个特定的稳定发布版本 | 是 |
| `:X.Y` | 该次版本线的最新补丁发布 | 否（在该次版本内滚动） |
| `:git-<sha>` | 某个确切提交 | 是 |

对于可重现或生产部署，请固定到版本标签。想要最新构建就用 `:main`（或与之相同的 `:latest`）。想在正式发布前抢先体验下一个版本就用 `:dev`。

### 固定特定发布版本 {#specific-release-versions}

在生产环境中，请固定到具体版本，因为浮动标签会随每次改动变更。将 `X.Y.Z` 替换为[发行页面](https://github.com/open-webui/open-webui/releases)中的版本：

```bash
docker pull ghcr.io/open-webui/open-webui:vX.Y.Z
docker pull ghcr.io/open-webui/open-webui:vX.Y.Z-slim
docker pull ghcr.io/open-webui/open-webui:vX.Y.Z-cuda
docker pull ghcr.io/open-webui/open-webui:vX.Y.Z-ollama
```

:::info Docker Hub
相同镜像也以 `openwebui/open-webui` 为名称镜像到 Docker Hub，但只提供部分标签。`latest`、`latest-<variant>` 和不带前缀的 `<variant>` 标签（例如 `slim`、`cuda`、`ollama`）跟随 `main`。`X.Y.Z` 和 `X.Y`（无论是否带变体后缀）跟随正式版本。`:main`、`:dev`、`:vX.Y.Z` 和 `:git-<sha>` 只在 ghcr.io 上提供。
:::

---

## 常见配置 {#common-configurations}

### GPU 支持（Nvidia） {#gpu-support-nvidia}

```bash
docker run -d -p 3000:8080 --gpus all --add-host=host.docker.internal:host-gateway -v open-webui:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui --restart always ghcr.io/open-webui/open-webui:cuda
```

`:cuda` 镜像会在 GPU 上运行本地嵌入模型、本地重排序模型和本地 Whisper 语音转文字模型。聊天回复由 Ollama 或模型提供商生成，速度取决于聊天模型在哪里运行。请给 Ollama 分配 GPU。如果容器无法使用 CUDA，Open WebUI 会记录 `CUDA unavailable (USE_CUDA_DOCKER=true), falling back to CPU` 和原因，并在 CPU 上运行这些模型。启动时没有使用 `--gpus all` 的情况下，该日志行以 `CUDA not available` 结尾。

`--gpus all` 需要主机上安装 [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html)。没有它，`docker run` 会失败并报 `could not select device driver "" with capabilities: [[gpu]]`，容器不会启动。请安装该工具包，运行 `sudo nvidia-ctk runtime configure --runtime=docker`，用 `sudo systemctl restart docker` 重启 Docker，然后再次运行该命令。Docker 的 [GPU 访问](https://docs.docker.com/engine/containers/gpu/)页面列出了驱动相关步骤。

Open WebUI 没有 ROCm 镜像。使用 AMD GPU 时，请运行 `:main` 镜像，并把 GPU 交给 Ollama 的 `rocm` 镜像，如 [Ollama 的 Docker 指南](https://docs.ollama.com/docker)所示。

### 与 Ollama 打包在一起 {#bundled-with-ollama}

将 Open WebUI 和 Ollama 放在同一个容器中：

**使用 GPU：** `--gpus=all` 会传入 NVIDIA GPU，需要 NVIDIA Container Toolkit，参见 [GPU 支持](#gpu-support-nvidia)。使用 AMD GPU 时，请改用那里介绍的 ROCm 配置。

```bash
docker run -d -p 3000:8080 --gpus=all -v ollama:/root/.ollama -v open-webui:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui --restart always ghcr.io/open-webui/open-webui:ollama
```

**仅 CPU：**
```bash
docker run -d -p 3000:8080 -v ollama:/root/.ollama -v open-webui:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui --restart always ghcr.io/open-webui/open-webui:ollama
```

要检查聊天模型是否使用 GPU，请发送一条消息，在模型仍加载时运行 `ollama ps`。查看 `PROCESSOR` 列，确认使用 CPU、GPU，或两者分担。

- 对于捆绑的 Ollama，运行 `docker exec open-webui ollama ps`。
- 对于独立的 Ollama 容器，运行 `docker exec ollama ollama ps`，或换成实际的容器名称。
- 对于原生安装，请在提供模型的机器上运行 `ollama ps`。

确保 **设置 > 连接**中的 Ollama URL 指向该实例。用 `nvidia-smi` 等命令检查 GPU 是否可见，并用 `ollama ps` 查看 Ollama 将具体模型加载到了哪里。

### 连接另一台服务器上的 Ollama {#connecting-to-ollama-on-a-different-server}

```bash
docker run -d -p 3000:8080 -e OLLAMA_BASE_URL=https://example.com -v open-webui:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui --restart always ghcr.io/open-webui/open-webui:main
```

### 单用户模式（无登录） {#single-user-mode-no-login}

```bash
docker run -d -p 3000:8080 --add-host=host.docker.internal:host-gateway -e WEBUI_AUTH=False -v open-webui:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui --restart always ghcr.io/open-webui/open-webui:main
```

:::warning
完成此更改后，无法在单用户模式与多账户模式之间切换。
:::

---

## 使用开发分支 {#using-the-dev-branch}

`:dev` 是 Open WebUI 的预发布通道，实际采用每日构建方式。改动都会先进入 `dev` 分支，并触发镜像重建。`dev` 是测试版。并入 `dev` 的改动会保留，因此下一个正式版本就是发布当天的 `dev`。

这带来两点值得了解的影响：

- **如果你在等待某项修复，它可能已经可以用了。** 查看 `dev` 上的[变更日志](https://github.com/open-webui/open-webui/blob/dev/CHANGELOG.md)，然后在正式发布前先运行 `:dev`。
- **如果你为他人运行 Open WebUI，测试预发布版本是避免意外的方式。** 在 `:dev` 上跑第二个实例，能让你的用户遇到下一个版本之前先看到它，并告诉你你的插件、模型和配置是否仍然行为正常。

配置方式与其他任何镜像相同，只需改动标签：

```bash
docker run -d -p 3001:8080 --add-host=host.docker.internal:host-gateway -v open-webui-dev:/app/backend/data -e WEBUI_SECRET_KEY=your-secret-key --name open-webui-dev --restart always ghcr.io/open-webui/open-webui:dev
```

:::warning 使用单独的卷
**绝不要在 dev 与生产之间共享数据卷。** Dev 构建可能包含发布镜像无法回读的数据库迁移，因此共享卷会让你无法再回到 `:main`。上面的 `-v open-webui-dev:/app/backend/data` 与快速开始中使用的 `open-webui` 是不同的卷，这是有意为之。容器名也不同，因此两者可以同时运行。
:::

如果在 `:dev` 上发现异常，请在 [GitHub](https://github.com/open-webui/open-webui/issues) 上报告。

如果你不想使用 Docker，也可以参考[开发 Open WebUI](/getting-started/advanced-topics/development)。

---

## 卸载 {#uninstall}

### 使用 docker run 时 {#with-docker-run}

1. **停止并删除容器：**
    ```bash
    docker rm -f open-webui
    ```

2. **删除镜像（可选）：**
    ```bash
    docker rmi ghcr.io/open-webui/open-webui:main
    ```

3. **删除数据卷（可选，会删除所有数据）：**
    ```bash
    docker volume rm open-webui
    ```
