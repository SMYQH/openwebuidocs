---
sidebar_position: 2
title: "OpenTelemetry"
---

# 如何将追踪、指标和日志发送到 Grafana 或其他 OTel 后端？ {#how-do-i-send-traces-metrics-and-logs-to-grafana-or-another-otel-backend}

Open WebUI 通过 OTLP 将追踪、指标和日志导出到任何 OpenTelemetry 后端，例如 Grafana LGTM、Jaeger、Tempo 或 Prometheus。要用本地 Grafana 技术栈试用：

```bash
curl -fsSLO https://docs.openwebui.com/docker-compose.otel.yaml
docker compose -f docker-compose.otel.yaml up -d
```

| 服务 | 端口 | 说明 |
| :--- | :--- | :--- |
| `lgtm` | 3000（Grafana）、4317（OTLP gRPC）、4318（OTLP HTTP） | Grafana LGTM，包括 Loki、Grafana、Tempo 和 Mimir |
| `open-webui` | 宿主机为 8088，容器为 8080 | 已开启 OTel 导出的 Open WebUI |

Open WebUI 位于 [http://localhost:8088](http://localhost:8088)，Grafana 位于 [http://localhost:3000](http://localhost:3000)（用户名和密码为 `admin` / `admin`）。Open WebUI 在 Compose 网络内将数据发往 `http://lgtm:4317`。

Docker 镜像已包含 OpenTelemetry 软件包。如果通过 `pip` 或源码安装，请安装 `backend/requirements.txt` 中 `## Trace` 块列出的依赖。该块固定了 API、SDK、OTLP 导出器及 8 个 `opentelemetry-instrumentation-*` 软件包的版本。

## 如何连接自己的收集器？ {#how-do-i-point-it-at-my-own-collector}

```bash
docker run -d --name open-webui -p 8080:8080 \
  -e ENABLE_OTEL=true \
  -e ENABLE_OTEL_TRACES=true \
  -e ENABLE_OTEL_METRICS=true \
  -e ENABLE_OTEL_LOGS=true \
  -e OTEL_EXPORTER_OTLP_ENDPOINT=http://your-collector:4317 \
  -e OTEL_EXPORTER_OTLP_INSECURE=true \
  -v open-webui:/app/backend/data \
  ghcr.io/open-webui/open-webui:main
```

除非为指标和日志另行设置各自的端点，否则它们会使用同一个端点。如果收集器使用 TLS，请移除 `OTEL_EXPORTER_OTLP_INSECURE`。

## 哪些变量控制导出？ {#which-variables-control-it}

未设置这些变量时，所有 `ENABLE_OTEL*` 开关均关闭，端点为 `http://localhost:4317`，且 `OTEL_EXPORTER_OTLP_INSECURE` 关闭。

| 变量 | 默认值 | 说明 |
| :--- | :--- | :--- |
| `ENABLE_OTEL` | `false` | 总开关 |
| `ENABLE_OTEL_TRACES` | `false` | 导出追踪 |
| `ENABLE_OTEL_METRICS` | `false` | 导出指标 |
| `ENABLE_OTEL_LOGS` | `false` | 导出日志（也需要 `ENABLE_OTEL`） |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | `http://localhost:4317` | 追踪数据的 OTLP 端点。指标和日志未单独配置时也使用此端点 |
| `OTEL_METRICS_EXPORTER_OTLP_ENDPOINT` | 追踪端点 | 指标的 OTLP 端点 |
| `OTEL_LOGS_EXPORTER_OTLP_ENDPOINT` | 追踪端点 | 日志的 OTLP 端点 |
| `OTEL_EXPORTER_OTLP_INSECURE` | `false` | 不使用 TLS 连接 |
| `OTEL_SERVICE_NAME` | `open-webui` | 追踪和指标中的服务名称 |
| `OTEL_OTLP_SPAN_EXPORTER` | `grpc` | `grpc`（4317 端口）或 `http`（4318 端口，端点需包含对应信号的路径，例如 `/v1/traces`）。`OTEL_METRICS_OTLP_SPAN_EXPORTER` 和 `OTEL_LOGS_OTLP_SPAN_EXPORTER` 可分别覆盖指标和日志的值 |
| `OTEL_METRICS_EXPORT_INTERVAL_MILLIS` | `10000` | 指标导出间隔。`60000` 表示大约每分钟发送一个数据点 |
| `OTEL_BASIC_AUTH_USERNAME`、`OTEL_BASIC_AUTH_PASSWORD` | 空 | 收集器的基本身份验证 |

## 会收集哪些数据？ {#what-gets-collected}

追踪覆盖以下内容：

- **FastAPI** 路由。
- **SQLAlchemy** 仅追踪同步引擎，包括对 `/ready` 和 `/health/db` 的探测、用户计量指标，以及与主数据库共用同一数据库时的 pgvector 或 openGauss。处理请求时的查询在异步引擎上运行，不会被追踪。
- **Redis**.
- 通过 **requests**、**httpx** 和 **aiohttp** 发出的调用。
- **logging**（在日志记录中附加 trace ID 和 span ID）及宿主机的**系统指标**。

Span 带有 `db.statement`、`redis.args`、`http.url`、`http.method` 和 `http.status_code` 等属性，出现异常时还带有 `error.message` 和 `error.kind`。

指标：

| 指标名称 | 类型 | 单位 | 标签 |
| :--- | :--- | :--- | :--- |
| `http.server.requests` | 计数器 | 1 | `http.method`、`http.route`、`http.status_code` |
| `http.server.duration` | 直方图 | ms | 同上 |
| `webui.users.total` | 计量器 | 用户 | 无 |
| `webui.users.active` | 计量器 | 用户 | 无 |
| `webui.users.active.today` | 计量器 | 用户 | 无 |

每次导出时都会从数据库读取用户计量指标，包括注册用户数、过去 3 分钟内活跃的用户数，以及自 **UTC** 午夜起活跃的用户数。

要从追踪和 HTTP 指标中排除健康检查等路由，请将 `OTEL_PYTHON_FASTAPI_EXCLUDED_URLS`（或 `OTEL_PYTHON_EXCLUDED_URLS`）设为以逗号分隔的正则表达式。每个表达式可以匹配 URL 的任意位置，所以 `/health,/_app/immutable/.*` 也会覆盖 `/health/db`。

## 为什么看不到追踪或指标？ {#why-dont-traces-or-metrics-appear}

- 检查 `ENABLE_OTEL` 和各信号的开关是否为 `true`。
- 确认在 Open WebUI 容器内可以解析该端点。示例 Compose 文件使用 `http://lgtm:4317`。
- 检查容器日志（示例中用 `docker logs open-webui-otel`）是否有 OTLP 错误。
- 直接用 `curl` 请求 `4317` 端口，无法判断收集器是否接受通过 gRPC 发送的 OTLP 数据。

### 为什么导出器报告 UNAVAILABLE？ {#why-does-the-exporter-report-unavailable}

导出器协议与收集器的监听端口不匹配。`4317` 用于 gRPC，`4318` 用于 HTTP。使用 HTTP 时，端点需要包含信号路径，例如 `/v1/traces`、`/v1/metrics` 或 `/v1/logs`（参见 [OTLP 规范](https://opentelemetry.io/docs/specs/otlp/)）。检查 `OTEL_OTLP_SPAN_EXPORTER`，如果设置了 `OTEL_METRICS_OTLP_SPAN_EXPORTER` 和 `OTEL_LOGS_OTLP_SPAN_EXPORTER`，也请检查这两项。

### 如何向收集器进行身份验证？ {#how-do-i-authenticate-to-the-collector}

设置 `OTEL_BASIC_AUTH_USERNAME` 和 `OTEL_BASIC_AUTH_PASSWORD` 以使用基本身份验证。对于 API 密钥等其他标头，将标准变量 `OTEL_EXPORTER_OTLP_HEADERS` 设为逗号分隔的 `key=value` 对（例如 `x-api-key=your-key,x-team-id=your-team`）。设置基本身份验证变量时，此项会被忽略。
