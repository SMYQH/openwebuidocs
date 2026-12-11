---
sidebar_position: 5
title: "聊天导出格式"
---

# 聊天导出格式 {#chat-export-format}

JSON 由 **导出聊天** 写入，由 **导入聊天** 读取。这两个操作都位于 **设置 > 数据控制**。可用此格式备份聊天、在实例间迁移聊天，或转换其他工具中的对话。导入和导出的步骤见 [文件、导入与导出](/features/chat/files-import-export)。

文件是一个 **JSON 数组**，其中的聊天对象可以使用以下两种格式之一。

## 标准格式 {#standard-format}

Open WebUI 导出时使用此格式。每个对象通过 `chat` 键保存对话数据。

```json
[
  {
    "chat": {
      "title": "My Conversation",
      "models": ["qwen3.6:27b"],
      "history": {
        "currentId": "message-id-2",
        "messages": {
          "message-id-1": {
            "id": "message-id-1",
            "parentId": null,
            "childrenIds": ["message-id-2"],
            "role": "user",
            "content": "Hello, how are you?",
            "timestamp": 1700000000
          },
          "message-id-2": {
            "id": "message-id-2",
            "parentId": "message-id-1",
            "childrenIds": [],
            "role": "assistant",
            "content": "I'm doing well, thank you!",
            "model": "qwen3.6:27b",
            "done": true,
            "timestamp": 1700000005
          }
        }
      }
    },
    "meta": {
      "tags": ["greeting"]
    },
    "pinned": false,
    "folder_id": null,
    "created_at": 1700000000,
    "updated_at": 1700000005
  }
]
```

## 旧版格式 {#legacy-format}

如果对象 **没有** `chat` 键，系统会将整个对象当作聊天数据，自动包装到 `{ "chat": <object> }` 中。最小的有效导入文件使用此格式。

```json
[
  {
    "title": "Quick Chat",
    "history": {
      "currentId": "msg-1",
      "messages": {
        "msg-1": {
          "id": "msg-1",
          "parentId": null,
          "childrenIds": [],
          "role": "user",
          "content": "Hello!"
        }
      }
    }
  }
]
```

## 字段 {#fields}

### 顶层聊天对象（标准格式） {#top-level-chat-object-standard-format}

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `chat` | 对象 | 是 | 对话数据（见下文） |
| `meta` | 对象 | 否 | 元数据，如 `tags`（字符串数组）。默认 `{}` |
| `pinned` | 布尔值 | 否 | 聊天是否置顶。默认 `false` |
| `archived` | 布尔值 | 否 | 聊天是否已归档。默认 `false`。已归档的聊天会被导入到 **设置 > 已归档聊天** |
| `variables` | 对象 | 否 | 为该聊天的[聊天变量](/features/models/system-prompts-and-parameters#chat-variables)填入的值。默认 `{}` |
| `folder_id` | 字符串 \| null | 否 | 聊天所在的文件夹，默认为 `null`。必须指定有写入权限的文件夹，即自己拥有的文件夹，或以 **写入** 权限共享给你的文件夹。若文件夹不存在或你只有读取权限，导入时会清除此字段，聊天不会放入任何文件夹 |
| `created_at` | 整数 \| null | 否 | 创建聊天时的 Unix 时间戳（秒） |
| `updated_at` | 整数 \| null | 否 | 上次更新聊天时的 Unix 时间戳（秒） |

### 聊天数据对象 {#chat-data-object}

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `title` | 字符串 | 否 | 对话标题。默认 `"New Chat"` |
| `models` | 字符串[] | 否 | 对话中使用的模型标识符 |
| `history` | 对象 | 是 | 消息树（见下文） |
| `options` | 对象 | 否 | 聊天级选项和参数 |

### 历史记录对象 {#history-object}

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `currentId` | 字符串 | 是 | 当前分支最后一条消息的 ID |
| `messages` | 对象 | 是 | 从消息 ID 到消息对象的映射 |

### 消息对象 {#message-object}

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `id` | 字符串 | 是 | 消息唯一标识符 |
| `parentId` | 字符串 \| null | 是 | 父消息 ID；第一条消息则为 `null` |
| `childrenIds` | 字符串[] | 是 | 子消息的 ID。最后一条消息的值为 `[]` |
| `role` | 字符串 | 是 | `"user"` 或 `"assistant"`。系统消息通过模型配置设置 |
| `content` | 字符串 | 是 | 消息文本（Markdown） |
| `model` | 字符串 | 否 | 助手消息使用的模型标识符 |
| `done` | 布尔值 | 否 | 回复是否已完成 |
| `timestamp` | 整数 | 否 | Unix 时间戳（秒） |
| `context` | 字符串 \| null | 否 | 消息的附加上下文 |

消息组成一棵 **树**。每条消息用 `parentId` 指向父消息，用 `childrenIds` 指向子消息，以保存编辑提示词或重新生成回复所产生的分支。`history.currentId` 指向当前显示分支的最后一条消息。

## 转换其他工具的导出文件 {#converting-from-other-tools}

对于 ChatGPT 的导出文件，只要数组中有对象包含 `mapping` 键，系统就会在导入时自动识别并转换。缺少此键的条目（例如 ChatGPT 的文件夹和项目记录）会被跳过。其他平台的导出文件须先转换成上述结构。构建消息树时，请确保 `parentId` 和 `childrenIds` 的指向正确。
