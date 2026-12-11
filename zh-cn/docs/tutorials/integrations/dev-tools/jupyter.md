---
sidebar_position: 30
title: "Jupyter Notebook"
---

# Jupyter Notebook 集成 {#jupyter-notebook-integration}

Open WebUI 可以在 Jupyter 服务器上运行聊天中的代码，因此代码写入的文件会出现在 Jupyter 中。本教程介绍如何在两个服务之间建立连接。

## 第 0 步：配置摘要 {#step-0-configuration-summary}

以下是本教程将要完成的目标配置。

![代码执行配置](/images/tutorials/jupyter/jupyter-code-execution.png)

# 第 1 步：启动 OUI 和 Jupyter {#step-1-launch-oui-and-jupyter}

使用 Docker Compose 运行这两个服务。下方文件会同时启动 Open WebUI 和 Jupyter。

```yaml title="docker-compose.yml"
services:
  open-webui:
    image: ghcr.io/open-webui/open-webui:latest
    container_name: open-webui
    ports:
      - "3000:8080"
    volumes:
      - open-webui:/app/backend/data
    extra_hosts:
      - host.docker.internal:host-gateway

  jupyter:
    image: jupyter/minimal-notebook:latest
    container_name: jupyter-notebook
    ports:
      - "8888:8888"
    volumes:
      - jupyter_data:/home/jovyan/work
    environment:
      - JUPYTER_ENABLE_LAB=yes
      - JUPYTER_TOKEN=123456

volumes:
  open-webui:
  jupyter_data:
```

`extra_hosts` 这一行让 `host.docker.internal` 在 Linux 上也能解析，下文的 `CODE_EXECUTION_JUPYTER_URL` 正依赖于此；在这个 Compose 项目内部，`http://jupyter:8888` 同样可用。

在保存了 `docker-compose.yml` 文件的目录中运行下面的命令即可启动上述服务栈：

```bash title="运行 Docker Compose"
docker compose up -d
```

现在可以通过以下 URL 访问这两个服务：

| 服务 | URL |
| ---------- | ----------------------- |
| Open-WebUI | `http://localhost:3000` |
| Jupyter | `http://localhost:8888` |

访问 Jupyter 服务时需要上述 `JUPYTER_TOKEN`。本教程使用虚拟 token 值 `123456`。

![Jupyter 登录页面要求输入密码或令牌](/images/tutorials/jupyter/jupyter-token.png)

# 第 2 步：为 Jupyter 配置代码执行 {#step-2-configure-code-execution-for-jupyter}

Open-WebUI 和 Jupyter 启动后，需要在管理员区域的旧版功能下打开设置 > 代码执行，将 Open-WebUI 的代码执行配置为使用 Jupyter。Open-WebUI 持续发布新版本并改进此功能，建议查看 [`configs.py` 文件](https://github.com/open-webui/open-webui/blob/dev/backend/open_webui/routers/configs.py)了解最新的配置选项。其中包括：

| Open-WebUI 环境变量 | 值 |
| ------------------------------------- | -------------------------------- |
| `ENABLE_CODE_INTERPRETER` | True |
| `CODE_EXECUTION_ENGINE` | jupyter |
| `CODE_EXECUTION_JUPYTER_URL` | http://host.docker.internal:8888 |
| `CODE_EXECUTION_JUPYTER_AUTH` | token |
| `CODE_EXECUTION_JUPYTER_AUTH_TOKEN` | 123456 |
| `CODE_EXECUTION_JUPYTER_TIMEOUT` | 60 |
| `CODE_INTERPRETER_ENGINE` | jupyter |
| `CODE_INTERPRETER_JUPYTER_URL` | http://host.docker.internal:8888 |
| `CODE_INTERPRETER_JUPYTER_AUTH` | token |
| `CODE_INTERPRETER_JUPYTER_AUTH_TOKEN` | 123456 |
| `CODE_INTERPRETER_JUPYTER_TIMEOUT` | 60 |

这些是持久化的管理员设置。环境变量仅在使用全新数据库首次启动时生效。此后以数据库保存的值为准，除非设置了 `ENABLE_PERSISTENT_CONFIG=False`。请在管理区的**设置 > 代码执行**中修改，该页面位于**旧版**下。`CODE_EXECUTION_JUPYTER_AUTH` 只接受 `token` 或 `password`。其他值不会发送凭据。密码模式通过 Jupyter 的 `/login` 表单登录。`CODE_INTERPRETER_JUPYTER_*` 变量默认沿用对应的 `CODE_EXECUTION_JUPYTER_*` 变量。`CODE_INTERPRETER_ENGINE` 有独立的默认值 `pyodide`，因此请同时设置两个引擎变量。

将 Jupyter 设为引擎后，默认启用的 [`ENABLE_ORJSON`](/reference/env-configuration#enable_orjson) 会加快运行结果显示在聊天中的速度，尤其在代码输出大量文本或生成图像时。请将其保持为 `True`。该值只在启动时读取一次，更改后请重启。

## 第 3 步：测试连接 {#step-3-test-the-connection}

先确认 Jupyter 目录中的内容。如下图所示，其中只有一个空的 `work` 文件夹。

![已打开启动器的空白 Jupyter 工作区](/images/tutorials/jupyter/jupyter-empty.png)

### 创建 CSV {#create-a-csv}

现在运行第一个提示词，确认已选择 `Code Interpreter` 按钮。

```txt
Prompt: Create two CSV files using fake data. The first CSV should be created using vanilla python and the second CSV should be created using the pandas library. Name the CSVs data1.csv and data2.csv
```

![Open WebUI 对话中，模型使用代码解释器创建两个 CSV 文件](/images/tutorials/jupyter/jupyter-create-csv.png)

CSV 文件已创建，现在可以在 Jupyter 中访问。

![在 Jupyter 中打开的 data1.csv，文件浏览器中还列有 data2.csv](/images/tutorials/jupyter/jupyter-view-csv.png)

### 创建可视化图表 {#create-a-visualization}

接下来运行第二个提示词，再次确认已选择 `Code Interpreter` 按钮。

```txt
Prompt: Create several visualizations in python using matplotlib and seaborn and save them to jupyter
```

![Open WebUI 对话中，模型使用 matplotlib 和 seaborn 创建图表](/images/tutorials/jupyter/jupyter-create-viz.png)

可视化图表已创建，现在可以在 Jupyter 中访问。

![模型保存的 Seaborn 箱线图已在 Jupyter 中打开](/images/tutorials/jupyter/jupyter-view-viz.png)

### 创建 Notebook {#create-a-notebook}

运行最后一个提示词。这次仅通过提示词创建一个新的 Notebook。

```txt
Prompt: Write python code to read and write json files and save it to my notebook called notebook.ipynb
```

![Open WebUI 对话中，模型创建名为 notebook.ipynb 的笔记本](/images/tutorials/jupyter/jupyter-create-notebook.png)

Notebook 已创建，可以在 Jupyter 中访问。

![在 Jupyter 中打开的 notebook.ipynb，含一个 Markdown 单元格和两个代码单元格](/images/tutorials/jupyter/jupyter-view-notebook.png)

## 关于工作流的说明 {#note-about-workflow}

在同一个提示词或后续提示词中要求生成文件，以便将它保存到 Jupyter。每次运行都会启动新的内核，结束后删除该内核，因此只有写入磁盘的文件能够保留到下次运行。

![聊天概览，展示创建和保存笔记本时使用的提示词及模型回复](/images/tutorials/jupyter/jupyter-workflow.png)
