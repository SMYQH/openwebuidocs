---
sidebar_position: 5
title: "文件与知识库"
---

# 文件与知识库 {#files--knowledge}

上传文件后，系统会提取文本并建立索引。知识库将文件归组以供检索，与[工作区 > 知识库](/features/knowledge/knowledge-bases)的行为一致。

## 文件 {#files}

| 端点 | 用途 |
| :--- | :--- |
| `POST /api/v1/files/` | 上传文件，使用多部分表单字段 `file`。返回带 `id` 的文件对象。选项见下文。 |
| `GET /api/v1/files/?page=1&content=false` | 列出你的文件，每页 50 个，格式为 `{"items": [...], "total": n}`。`content=false` 可省略提取的文本。 |
| `GET /api/v1/files/search?filename=*.pdf` | 按名称查找文件，支持通配符。无匹配项时返回 `404`。 |
| `GET /api/v1/files/{id}` | 读取文件记录。 |
| `GET /api/v1/files/{id}/process/status` | 获取处理状态。请参阅[下文](#checking-file-processing-status)。 |
| `GET /api/v1/files/{id}/content` | 下载原始文件。仅包含文本的文件返回 `404` 和 `Original file is unavailable.`。 |
| `GET /api/v1/files/{id}/content/{file_name}` | 以附件方式下载。原始文件丢失时改用已索引的文本。 |
| `GET /api/v1/files/{id}/data/content` | 读取提取的文本。 |
| `POST /api/v1/files/{id}/data/content/update` | 替换已提取的文本，请求体为 `{"content": "..."}`，并在所有包含该文件的知识库中重新建立索引。内容为空时返回 `400`。 |
| `POST /api/v1/files/{id}/rename` | 重命名文件，请求体为 `{"filename": "..."}`。 |
| `DELETE /api/v1/files/{id}` | 删除文件、对应的向量，以及与知识库的关联。所有者、有写入权限的用户和管理员可以删除。 |
| `DELETE /api/v1/files/all` | 仅限管理员。删除实例上的所有文件。 |

上传选项：

- `?process=false` 仅存储文件，无需提取文本或建立索引。
- `?process_in_background=false` 等待处理完成。检查响应中的 `data.status` 和 `data.error`。仅凭 `true` 这一顶层 `status` 值无法判断处理成功。
- 在表单字段 `metadata` 中提供 JSON 值 `{"knowledge_id": "..."}`（可添加 `"directory_id"`），服务器就会将文件添加到该知识库，即使客户端断开连接也能建立关联。需要该知识库的写入权限。
- 服务器将文件字节的 SHA-256 哈希存入 `meta.file_hash`。将 `file_hash` 放在 `metadata` 中发送，可跳过服务器端哈希计算。

```bash
curl -s -H "Authorization: Bearer $OWUI_KEY" \
  -F "file=@handbook.pdf" \
  -F 'metadata={"knowledge_id": "KNOWLEDGE_ID"}' \
  "$OWUI_URL/api/v1/files/"
```

## 检查文件处理状态 {#checking-file-processing-status}

默认在后台处理文件。向知识库添加未经处理的文件会失败，并返回 `400` 和 `The content provided is empty...`。轮询 `GET /api/v1/files/{id}/process/status`，直到 `status` 为 `completed`（或 `failed`，原因见 `error`）。添加 `?stream=true` 可改用服务器发送事件接收相同的对象。

```python
import time, requests

def wait_for_file(url, key, file_id, timeout=300):
    deadline = time.time() + timeout
    while time.time() < deadline:
        r = requests.get(f"{url}/api/v1/files/{file_id}/process/status",
                         headers={"Authorization": f"Bearer {key}"}).json()
        if r["status"] == "completed":
            return r
        if r["status"] == "failed":
            raise RuntimeError(r.get("error"))
        time.sleep(2)
    raise TimeoutError(file_id)
```

## 知识库 {#knowledge-bases}

| 端点 | 用途 |
| :--- | :--- |
| `GET /api/v1/knowledge/?page=1` | 列出可读取的知识库，每页 30 个，格式为 `{"items": [...], "total": n}`。 |
| `GET /api/v1/knowledge/search?query=...` | 按名称搜索知识库。 |
| `POST /api/v1/knowledge/create` | 创建知识库，请求体为 `{"name": "...", "description": "..."}`，可选 `access_grants`。非管理员需要工作区的知识库权限。 |
| `GET /api/v1/knowledge/{id}` | 读取知识库。 |
| `POST /api/v1/knowledge/{id}/update` | 修改名称、描述或元数据，请求体与创建时相同。 |
| `DELETE /api/v1/knowledge/{id}/delete` | 删除知识库。返回 `true`。 |
| `POST /api/v1/knowledge/{id}/reset` | 清空知识库：移除所有文件。除非指定 `?include_directories=false`，否则也会移除所有目录。未开启文件保留功能时，你拥有的文件会被删除。 |
| `POST /api/v1/retrieval/query/collection` | 无需模型即可搜索知识库，请求体为 `{"collection_names": ["<id>"], "query": "...", "k": 5}`。 |

```bash
KB_ID=$(curl -s -X POST "$OWUI_URL/api/v1/knowledge/create" \
  -H "Authorization: Bearer $OWUI_KEY" \
  -H "Content-Type: application/json" \
  -d '{"name": "Policies", "description": "HR and security policies"}' | jq -r '.id')
```

## 知识库中的文件 {#files-in-a-knowledge-base}

| 端点 | 用途 |
| :--- | :--- |
| `POST /api/v1/knowledge/{id}/file/add` | 添加已处理的文件，请求体为 `{"file_id": "..."}`，可选 `directory_id`。如果知识库已有相同的文本，返回 `400` 和 `Duplicate content detected...`。 |
| `POST /api/v1/knowledge/{id}/files/batch/add` | 批量添加文件，请求体为 `[{"file_id": "..."}]`。重复文件会标记为添加失败，其余文件照常添加。 |
| `POST /api/v1/knowledge/{id}/file/remove` | 移除文件，请求体为 `{"file_id": "..."}`。除非传入 `?delete_file=false` 或启用了 [`ENABLE_KNOWLEDGE_FILE_RETENTION`](/reference/env-configuration#enable_knowledge_file_retention)，否则文件本身也会被删除。 |
| `GET /api/v1/knowledge/{id}/files?page=1` | 列出文件。修改文件的调用只返回发生变化的文件。要读取完整列表，请使用此端点。 |
| `GET /api/v1/knowledge/{id}/files/pending` | 列出仍在等待或处理中的文件。 |
| `POST /api/v1/knowledge/{id}/files/validate` | 在发送文件之前，根据[文件限制](/features/knowledge/knowledge-bases#file-limits)检查上传内容。请求体包含 `count`，可选 `file_size` 和 `removed_file_ids`。 |
| `POST /api/v1/knowledge/{id}/file/move` | 将文件移到另一目录，请求体包含 `file_id` 和 `directory_id`（`null` 表示根目录）。 |
| `POST /api/v1/knowledge/{id}/dirs/create` | 创建目录，请求体包含 `name`，可选 `parent_id`。 |
| `POST /api/v1/knowledge/{id}/dirs/{dir_id}/update` | 重命名或移动目录。 |
| `DELETE /api/v1/knowledge/{id}/dirs/{dir_id}/delete` | 删除目录。默认值 `?move_files=true` 将其中的文件移至父目录。`false` 会将这些文件删除。 |

添加文件需要拥有该知识库、获得**写入**授权或拥有管理员账户，同时还需要文件的读取权限。

## 将本地文件夹同步到知识库 {#sync-a-local-folder-into-a-knowledge-base}

1. 调用 `POST /api/v1/knowledge/{id}/sync/diff`，请求体为 `{"manifest": [{"path", "filename", "checksum"}]}`，其中 `checksum` 是文件的 SHA-256 哈希。它返回 `added`、`modified`、`deleted`、`mkdir`、`rmdir` 和 `unmodified_count`，不会修改数据。上传未满一小时且仍在处理的匹配文件视为未修改。
2. 先创建 `mkdir` 中的目录，再上传 `added` 和 `modified` 中的文件，在 `knowledge_id` 和 `file_hash` 两个字段中提供相应的值，并将两项都放在 `metadata` 中。
3. 调用 `POST /api/v1/knowledge/{id}/sync/cleanup`，请求体为差异比较返回的 `{"file_ids": [...], "dir_ids": [...]}`。最后执行此步骤，以免先于上传执行删除。

[知识库同步 (oikb)](/ecosystem/knowledge-base-sync)使用此流程同步本地文件夹和远程来源。

## 为网页建立索引 {#index-a-web-page}

使用 `POST /api/v1/retrieval/process/web` 提交 `{"url": "...", "collection_name": "..."}` 可抓取网页，并将其文本分块存入指定集合。默认值 `?overwrite=true` 会先清空集合。`?process=false` 返回提取的文本，不会存储。无法抓取时返回 `400` 和 `[ERROR: Could not read content from <url>]`。
