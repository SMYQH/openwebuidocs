---
sidebar_position: 7
title: "音频与图像"
---

# 音频与图像 {#audio--images}

| 端点 | 用途 |
| :--- | :--- |
| `POST /api/v1/audio/transcriptions` | 将语音转为文本。提交多部分表单字段 `file`，可选 `language`。转录结果在 `text` 中。需要语音转文本权限。 |
| `POST /api/v1/audio/speech` | 将文本转为语音。请求体为 `{"input": "..."}`，可选 `voice`。返回音频。需要文本转语音权限。 |
| `GET /api/v1/images/models` | 列出可使用的图像模型，以及 `image_generation` 和 `image_edit` 标志。 |
| `POST /api/v1/images/generations` | 生成图像。请求体包含 `prompt`，可选字段为 `model`、`size`、`n`、`steps`、`negative_prompt`。 |
| `POST /api/v1/images/edit` | 编辑图像。请求体包含 `image`（base64 或 URLs）和 `prompt`，可选字段为 `model`、`size`、`n`、`negative_prompt`、`background`。 |

```bash
curl -s "$OWUI_URL/api/v1/audio/transcriptions" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -F "file=@recording.wav" -F "language=en" | jq -r '.text'
```

图像请求的 `model` 可填写图像模型的 `id` 或原始 `model` ID。省略时使用管理员设置的默认图像模型。模型不存在时返回 `400` 和 `Image model "<model>" was not found`。模型无法执行请求的操作时，返回 `400` 和 `cannot be used for image generation`（或 `image edit`）。图像生成已关闭或缺少权限时返回 `403`。
