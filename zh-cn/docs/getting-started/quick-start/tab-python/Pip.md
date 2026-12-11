```bash
python -m pip install open-webui
open-webui serve
```

Open WebUI 运行在 [http://localhost:8080](http://localhost:8080)。设置 `DATA_DIR` 可以指定数据存放位置，例如 `DATA_DIR=~/.open-webui open-webui serve`。使用 `--host` 和 `--port` 可以更改绑定地址，例如 `open-webui serve --port 3000`。

该命令使用密钥签署会话，并将密钥写到启动目录下的 `.webui_secret_key`。请设置环境变量 `WEBUI_SECRET_KEY`，或始终从同一个目录启动。更换密钥会让所有用户退出登录。

**找不到命令？** 请激活安装时使用的环境。`open-webui` 命令位于该环境的 `bin` 目录（Windows 上为 `Scripts`）。

**需要尚未发布的修复？** PyPI 只提供正式版本。可以用单独的卷运行 Docker `:dev` 镜像，与现有实例并行，也可以按 [Open WebUI 开发指南](/getting-started/advanced-topics/development)从 `dev` 分支运行。从本地检出的源码或 Git URL 安装会运行构建钩子，需要 Node.js 和 npm 来构建前端。PyPI 的 wheel 包会跳过这一步。

## 卸载 {#uninstall}


1. **卸载包：**
    ```bash
    pip uninstall open-webui
    ```

2. **删除数据（可选，会删除所有数据）：** 删除你设置为 `DATA_DIR` 的目录。如果没有设置，数据位于环境内的 `site-packages/open_webui/data`，而 `pip uninstall` 会保留它，因为它是在运行时创建的。
    ```bash
    rm -rf ~/.open-webui
    ```
