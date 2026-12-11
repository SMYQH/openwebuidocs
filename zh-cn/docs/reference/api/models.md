---
sidebar_position: 4
title: "模型"
---

# 模型 {#models}

列出密钥可用的模型，并通过代码管理工作区模型。

| 端点 | 用途 |
| :--- | :--- |
| `GET /api/models` | 返回你可以使用的所有模型，位于 `data` 中。`/api/v1/models` 是此端点的别名。 |
| `GET /api/v1/models/model?id=<id>` | 返回一条工作区模型记录，包含基础模型、`params`、`meta.toolIds`、`meta.knowledge` 和 `meta.machineId`。 |
| `POST /api/v1/models/create` | 创建工作区模型。 |
| `POST /api/v1/models/model/update` | 更新工作区模型。 |
| `POST /api/v1/models/model/delete` | 删除工作区模型，请求体为 `{"id": "..."}`。返回 `true`。所有者、有写入权限的用户和管理员可以删除。 |
| `GET /api/v1/models/export` | 将所有工作区模型导出为 JSON。可通过重复使用 `?ids=a&ids=b` 参数仅导出指定模型。非管理员需要 `workspace.models_export` 权限。 |
| `POST /api/v1/models/import` | 创建或更新 `{"models": [...]}` 中的模型。不会删除。非管理员需要 `workspace.models_import` 权限。 |
| `POST /api/v1/models/sync` | 仅限管理员。使实例与 `{"models": [...]}` 完全匹配：创建或更新列表中的模型，并**删除**列表中没有的模型。 |
| `GET /api/v1/models/all` | 仅限管理员。返回所有已保存的模型记录，包括当前没有任何连接提供的模型。 |

**隐藏的模型仍会列出。** **隐藏模型**只会将 `info.meta.hidden` 设为 `true`。`GET /api/models` 仍返回该模型，`/api/chat/completions` 仍可调用它。如需禁止 API 用户使用该模型，请撤销其访问权限。

**将模型存入 git。**先导出并编辑，再在部署时同步：

```bash
curl -s -H "Authorization: Bearer $OWUI_KEY" "$OWUI_URL/api/v1/models/export" > models.json

curl -s -X POST "$OWUI_URL/api/v1/models/sync" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"models\": $(cat models.json)}"
```

导出时包含的内容：

- 模型背景图存入记录的 `background_image_data` 字段，格式为 `data:image/...;base64,...` URI。导入时会重新上传。缺少背景图文件时，导出以 `400` 失败。导入时拒绝超过 5 MiB 或 25 百万像素的图片，也拒绝 PNG、JPEG、WebP 和 GIF 以外的格式。
- 存储在实例上的头像会导出为数据 URI。如果无法读取文件，则导出为 `null`。
- [语音虚拟形象](/features/voice/voice-mode#voice-avatars)只导出文件 ID。目标实例上缺少这些文件时，导入或同步会返回 `403`（`Avatar or animation file is not accessible. Upload it again.`）。

**Functions 也用相同方式同步。**使用 `GET /api/v1/functions/export` 导出（添加 `?include_valves=true` 可包含 Valves），通过 `POST /api/v1/functions/sync` 发送 `{"functions": [...]}` 同步。同步会删除列表之外的函数及其版本历史。两个端点均仅限管理员。
