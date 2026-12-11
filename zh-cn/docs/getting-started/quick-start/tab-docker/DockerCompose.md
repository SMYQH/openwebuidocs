将其保存为 `docker-compose.yml`，把密钥替换为 `openssl rand -hex 32` 的输出，然后运行 `docker compose up -d`：

```yaml title="docker-compose.yml"
services:
  open-webui:
    image: ghcr.io/open-webui/open-webui:main
    ports:
      - "3000:8080"
    volumes:
      - open-webui:/app/backend/data
    extra_hosts:
      - host.docker.internal:host-gateway
    environment:
      - WEBUI_SECRET_KEY=your-secret-key
    restart: unless-stopped

volumes:
  open-webui:
```

`extra_hosts` 让 `host.docker.internal` 在 Linux 上解析到宿主机。在未设置 `OLLAMA_BASE_URL` 时，镜像会到 `http://host.docker.internal:11434`（然后是 `:12434`）查找 Ollama，正是这一行让它能够访问运行在宿主机上的 Ollama。

要更新，请运行 `docker compose pull`，然后再运行 `docker compose up -d`。"更新" 选项卡上的 Watchtower 命令针对名为 `open-webui` 的容器；除非你给服务添加 `container_name: open-webui`，Compose 会把这个容器命名为 `<project>-open-webui-1`。

标签与 Docker 选项卡上的相同：修改 `image:` 那一行即可。要试用 `:dev`，请把它作为第二个服务添加，并使用独立的数据卷和端口，参见[运行预发布镜像](/getting-started/quick-start#running-the-pre-release-image)。请使用 Docker Compose v2（`docker compose`，中间带空格）。



下面的各节是对上面这份 `docker-compose.yml` 的扩展。

:::warning

**警告：** 较早的 Docker Compose 教程可能使用 1 版语法，例如 `docker-compose build`。请确保使用 2 版语法，例如 `docker compose build`（注意是空格而不是连字符）。

:::

### 运行预发布镜像 {#running-the-pre-release-image}

`:dev` 是 Open WebUI 的预发布通道，实际采用每日构建方式。所有改动都会先合并到 `dev` 分支，下个正式版本就是发布当天的 `dev`。在第二个实例上运行它，可以提前试用下个版本，并在正式发布前报告发现的问题。

更改标签，并且重要的是，给它一个**独立的数据卷和独立的端口**：

```yaml
services:
  openwebui-dev:
    image: ghcr.io/open-webui/open-webui:dev
    ports:
      - "3001:8080"
    volumes:
      - open-webui-dev:/app/backend/data
    extra_hosts:
      - host.docker.internal:host-gateway
    environment:
      - WEBUI_SECRET_KEY=your-dev-secret-key
    restart: unless-stopped
volumes:
  open-webui-dev:
```

:::warning 绝不要让 dev 指向你的生产数据卷
开发构建可能会迁移数据库，而正式发布的镜像可能无法读取迁移后的数据库。因此，共用数据卷可能导致你无法退回 `:main`。请像上面那样，让 `open-webui-dev` 使用独立的数据卷。
:::

将其作为第二项服务添加到常用服务旁，两项服务便可分别在 3000 和 3001 端口上同时运行。如果发现异常，请在 [GitHub](https://github.com/open-webui/open-webui/issues) 上报告。

### 使用 Compose 支持 GPU {#gpu-support-with-compose}

:::note

**说明：** 如果需要 Nvidia GPU 支持，请把镜像从 `ghcr.io/open-webui/open-webui:main` 改为 `ghcr.io/open-webui/open-webui:cuda`，并在 `docker-compose.yml` 的服务定义中增加以下内容：

:::

```yaml
deploy:
  resources:
    reservations:
      devices:
        - driver: nvidia
          count: all
          capabilities: [gpu]
```

`:cuda` 镜像会将 Open WebUI 自带的本地模型（嵌入、重排序和 Whisper 语音转文字模型）移到 GPU 上运行。只有 Ollama 容器获分配 GPU 时，Ollama 模型才会使用它。`driver: nvidia` 设备预留需要在主机上安装 [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html)，与 [GPU 支持](#gpu-support-nvidia)中的 `--gpus all` 要求相同。如果容器看不到 GPU，镜像会回退到 CPU，并记录 `CUDA unavailable (USE_CUDA_DOCKER=true), falling back to CPU`。预发布通道的镜像标签为 `:dev-cuda`。

### 辅助脚本 {#helper-scripts}

代码库中附带了一组辅助脚本，用于简化常见的 Docker 工作流：

- `docker-compose-launcher.sh`：交互式 Compose 启动脚本，支持自动检测 GPU、自定义 WebUI 和 API 端口、为 Ollama 模型挂载主机目录，并可选用 Playwright。它运行仓库自带的 `docker-compose.yaml`，在 Open WebUI 之外启动第二个容器运行 Ollama。这一 Ollama 容器不在主机上发布端口。`--enable-api` 会添加 `docker-compose.api.yaml`，将服务发布到端口 `11435`。`--build` 会从当前检出的源码构建镜像。运行 `./docker-compose-launcher.sh --help` 查看全部参数。使用 `--drop` 拆除项目。包含方括号的选项需要加引号，例如 `./docker-compose-launcher.sh '--enable-gpu[count=1]'`，否则 zsh（macOS 的默认 Shell）会报 `no matches found` 并停止。
- `docker-cleanup.sh` —— 停止 Compose 项目，并用 `docker compose down -v` **删除所有卷**，包括你的聊天记录以及存放所有已下载模型的 Ollama 卷。销毁数据前会要求确认。
- `docker-run.sh` —— 构建 Open WebUI 镜像并运行单容器，通过 `OPEN_WEBUI_PORT`（默认 `3000`）对外暴露。它不会设置 `WEBUI_SECRET_KEY`，因此在把该容器用于快速测试之外的场景前，请先在其 `docker run` 命令行中补上一个。
- `docker-ollama.sh` —— 拉取并运行官方 Ollama 容器，支持可选的 GPU 透传，通过 `OLLAMA_PORT`（默认 `11434`）对外暴露。
- `docker-update-models.sh` —— 遍历 Ollama 容器中已安装的每一个模型，并拉取其最新版本。

---


## 卸载 {#uninstall}



1.  **停止并删除服务：**
    在包含 `docker-compose.yml` 的目录中运行：
    ```bash
    docker compose down
    ```

2.  **删除数据卷（可选，警告：会删除所有数据）：**
    如果你希望彻底移除数据（聊天、设置等）：
    ```bash
    docker compose down -v
    ```
    或手动删除：
    ```bash
    docker volume rm <your_project_name>_open-webui
    ```

3.  **删除镜像（可选）：**
    ```bash
    docker rmi ghcr.io/open-webui/open-webui:main
    ```
