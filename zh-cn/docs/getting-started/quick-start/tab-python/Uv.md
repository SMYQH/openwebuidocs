## 使用 `uv` 安装 {#installation-with-uv}

按以下步骤使用 `uv` 安装并运行 Open WebUI：

### 1. 安装 `uv` {#1-install-uv}

根据你的操作系统选择合适的安装命令：

- **macOS/Linux**:

  ```bash
  curl -LsSf https://astral.sh/uv/install.sh | sh
  ```

- **Windows**:

  ```powershell
  powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
  ```

### 2. 运行 Open WebUI {#2-run-open-webui}

安装 `uv` 后，用下列命令运行 Open WebUI。请设置 `DATA_DIR` 环境变量以防数据丢失。下面列出各平台的示例路径：

- **macOS/Linux**:

  ```bash
  DATA_DIR=~/.open-webui uvx --python 3.12 open-webui@latest serve
  ```

- **Windows**（PowerShell）：

  ```powershell
  $env:DATA_DIR="C:\open-webui\data"; uvx --python 3.12 open-webui@latest serve
  ```

Open WebUI 运行在 [http://localhost:8080](http://localhost:8080)。

:::tip 为什么要设置 DATA_DIR？
设置 `DATA_DIR` 后，对话和设置会保存在指定位置。未设置时，数据会存到已安装的软件包中。`uvx` 将该包保存在缓存中，运行 `uv cache clean` 时会移除。
:::

### 卸载 {#uninstall}

如果你是通过 `uvx` 运行 Open WebUI，可按以下方式移除：

1.  **停止服务：**
    在运行它的终端中按 `Ctrl+C`。

2. **从 UV 中卸载：**
    运行 `uv tool uninstall open-webui`

3.  **可用的清理命令：**
    `uvx` 会以临时方式或从缓存中运行应用。如需移除缓存组件：
    ```bash
    uv cache clean
    ```

4.  **删除数据（警告：会删除所有数据）：**
    删除设为 `DATA_DIR` 的目录。如果未设置，数据保存在 uv 缓存内，执行第 3 步时会一并清除：
    ```bash
    rm -rf ~/.open-webui
    ```

---
