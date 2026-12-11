---
sidebar_position: 1
title: "监控"
---

# 如何确认 Open WebUI 正在运行并能响应？ {#how-do-i-know-open-webui-is-up-and-answering}

从开销最低到最全面，分三个层级检查。第一个层级不需要凭据：

```bash
curl http://your-open-webui:8080/health
```

| 检查项 | 端点 | 可发现的问题 |
| :--- | :--- | :--- |
| 服务正在运行 | `GET /health` | Web 服务器已停止 |
| 模型可访问 | 使用 API 密钥请求 `GET /api/models` | 模型提供商已停止或不可访问 |
| 推理正常 | 使用 API 密钥请求 `POST /api/chat/completions` | 模型无法加载或回答 |

有关追踪、指标和日志，请参见 [OpenTelemetry](/getting-started/advanced-topics/monitoring/otel)。

## 服务正在运行吗？ {#is-the-service-up}

`/health` 无需身份验证。只要 Web 服务器能响应，就返回 `200` 和 `{"status": true}`。还有两个检查更严格的端点：

- `GET /health/db` 会探测数据库。数据库无响应时返回 `503`。
- 在启动完成且数据库及已配置的 Redis 能够响应之前，`GET /ready` 返回 `503`。将它用于就绪探测和负载均衡器检查。

在 Uptime Kuma 中，为 `http://your-open-webui:8080/health` 添加一个 **HTTP(s)** 监控，将间隔设为 60 秒，重试次数设为 3 次。

## Open WebUI 能访问模型吗？ {#can-open-webui-reach-its-models}

`/api/models` 列出 Open WebUI 能访问的模型，因此空列表意味着提供商不可用：

```bash
curl -H "Authorization: Bearer YOUR_API_KEY" \
  http://your-open-webui:8080/api/models
```

使用专用的非管理员账户，例如 `monitoring-bot`。开启此账户的 API 密钥权限（默认关闭），并用该账户生成密钥。这样即使密钥泄露，影响也很有限。参见 [API 密钥](/features/authentication-access/api-keys)。

在 Uptime Kuma 中，添加一个 **HTTP(s) - Json Query** 监控：

| 字段 | 值 |
| :--- | :--- |
| URL | `http://your-open-webui:8080/api/models` |
| 方法 | `GET` |
| 请求标头 | `{"Authorization": "Bearer YOUR_API_KEY"}` |
| JSON 查询 | `$count(data[*])>0` |
| 预期值 | `true` |
| 间隔 | 300 秒 |

其他实用查询（可在 [try.jsonata.org](https://try.jsonata.org/) 中用实际响应测试）：

| 目标 | 查询 |
| :--- | :--- |
| 至少存在一个 Ollama 模型 | `$count(data[owned_by='ollama'])>0` |
| 存在某个指定模型 | `$exists(data[id='gpt-5.6-sol'])` |
| 存在多个指定模型 | `$count(data[id in ['gpt-5.6-sol', 'gpt-5.6-luna']]) = 2` |

## 模型确实能回答吗？ {#does-a-model-actually-answer}

发送实际的补全请求并检查回复：

```bash
curl -X POST http://your-open-webui:8080/api/chat/completions \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [{"role": "user", "content": "Respond with the word HEALTHY"}],
    "model": "qwen3.6:27b",
    "temperature": 0
  }'
```

如果响应状态为 `200`，且消息包含 `HEALTHY`，则整个链路均正常，包括 API、后端、提供商和模型。在 Uptime Kuma 中，使用 **HTTP(s) - Json Query** 监控，方法为 `POST`，填入上面的请求体和标头，查询可用 `$contains(choices[0].message.content, "HEALTHY")`，预期值为 `true`。每次检查都会实际生成回复，因此请使用小模型和较长的间隔。
