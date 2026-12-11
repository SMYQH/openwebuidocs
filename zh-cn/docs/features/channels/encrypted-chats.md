---
sidebar_position: 4
title: "加密聊天"
---

# 加密聊天 {#encrypted-chats}

加密聊天是在[私信](/features/channels#direct-messages)或私有群组频道中进行的、临时的端到端加密会话。消息在每位参与者的浏览器中加密与解密。Open WebUI 服务器只在参与者之间转发加密数据包，不存储任何消息。加密聊天中的内容不会被保存、无法被搜索，也不会出现在频道的常规历史记录中。

加密采用 MLS 协议（Messaging Layer Security），通过编译为 WebAssembly 并在浏览器中运行的 openmls 库实现。

:::warning 加密聊天不会保留
加密聊天仅在参与者留在其中时存在。离开或重新加载页面会清除该设备上的聊天，且消息无法恢复。发起者离开后，所有人的聊天都会结束。
:::

---

## 使用加密聊天 {#using-encrypted-chats}

### 发起加密聊天 {#start-an-encrypted-chat}

1. 打开一个私信或私有群组频道。
2. 在侧边栏或顶部栏中打开该会话的 **...** 菜单。
3. 点击 **加密聊天**。

加密聊天会在独立页面中打开，并标记为 **已加密**。你是它的主持人。每个会话同一时间最多只能有一个加密聊天。

### 加入加密聊天 {#join-an-encrypted-chat}

加密聊天进行期间，其他成员会在会话名称下方看到 **加密聊天进行中 · 加入**。点击 **加入** 即可进入。主持人的浏览器会把你加入加密群组，你从此刻起就能看到发送的消息。一个加密聊天最多容纳 128 名参与者，且每人同一时间只能从一个标签页或设备参与。

### 消息 {#messages}

- 一条消息最多容纳 16 KiB 文本。更长的消息会显示 **Message exceeds the 16 KiB limit.**，并且不会被发送。
- 一旦其他所有参与者都收到了你的消息，将鼠标悬停到该消息上或让它获得焦点时，下方就会显示 **已送达**。
- 正在输入提示会显示是谁在打字。
- 每台设备最多保留当前聊天最近 500 条消息，更早的会被丢弃。

### 核验参与者 {#verify-participants}

每位参与者都有一个由其加密密钥生成的校验码。打开 **参与者**（顶栏中的参与者数量），点击某位参与者即可看到其校验码。通过另一个渠道与此人核对，例如当面或通话。校验码一致时，点击 **校验码一致**，该参与者就会显示为 **已核验**。核验结果仅在你的设备上为当前聊天保留。

同一面板中的 **刷新加密密钥** 会为你的设备在群组中获取新的加密密钥。在一场长时间的聊天中途需要更换密钥时可以使用它。

### 聊天何时结束 {#when-a-chat-ends}

在以下情况下会出现 **加密聊天已结束**，且消息会从你的屏幕上消失：

- 你点击 **离开**、重新加载页面、关闭标签页或失去连接；
- 主持人离开；
- 某位成员被移出频道、频道被编辑或删除，或某个私信被通过 **隐藏对话** 隐藏；
- 某位参与者失去访问权限，例如因角色或权限变更；或
- 服务器无法协调该会话。

如果参与者的浏览器约 45 秒无响应，该参与者会被移出聊天。向频道添加新成员时，聊天会继续，新成员可以加入。

---

## 设置加密聊天 {#setting-up-encrypted-chats}

### 启用加密聊天 {#enable-encrypted-chats}

1. 进入**设置 > 功能**（管理区）。
2. 打开 **频道**。其下方会出现 **加密频道** 开关。
3. 打开 **加密频道** 并保存。

同一个开关也可以通过 [`ENABLE_ENCRYPTED_CHANNELS`](/reference/env-configuration#enable_encrypted_channels) 设置。它默认关闭。

### 谁可以使用 {#who-can-use-it}

管理员始终可以发起和加入加密聊天。普通用户必须同时拥有**频道**和**加密频道**权限（[`USER_PERMISSIONS_FEATURES_CHANNELS`](/reference/env-configuration#user_permissions_features_channels) 和 [`USER_PERMISSIONS_FEATURES_ENCRYPTED_CHANNELS`](/reference/env-configuration#user_permissions_features_encrypted_channels)）。**加密频道**默认关闭。可在默认权限中授予该权限，也可按[用户组](/features/authentication-access/rbac/groups)授予。参见[权限](/features/authentication-access/rbac/permissions#4-features-permissions)。

加密聊天仅在私信和私有群组频道中可用，且仅对该会话的成员开放。

### 环境要求 {#requirements}

除非以下条件全部满足，否则 Open WebUI 会拒绝发起或加入加密聊天：

| 要求 | 设置 |
|-------------|---------|
| 浏览器通过 websocket 连接。HTTP 长轮询会被拒绝。 | [`ENABLE_WEBSOCKET_SUPPORT`](/reference/env-configuration#enable_websocket_support) 已开启（默认），且反向代理会转发 websocket 升级请求 |
| Websocket 服务器日志关闭，数据包不会进入日志 | 关闭 [`WEBSOCKET_SERVER_LOGGING`](/reference/env-configuration#websocket_server_logging) 和 [`WEBSOCKET_SERVER_ENGINEIO_LOGGING`](/reference/env-configuration#websocket_server_engineio_logging)（默认设置） |
| HTTPS 当 [`ENV`](/reference/env-configuration#env) 为 `prod` 时（Docker 的默认值） | Open WebUI 须通过 HTTPS 提供服务。如果在终止 TLS 的反向代理之后运行，代理必须发送 `X-Forwarded-Proto`，且 [`FORWARDED_ALLOW_IPS`](/reference/env-configuration#forwarded_allow_ips) 必须信任该代理 |

浏览器还需要一个安全上下文：HTTPS，或本地测试时的 `localhost`。

缺少任何一项要求时，加密聊天在打开后就会立即结束。

### 多实例 {#multiple-instances}

当多个工作进程或实例共享 Redis（`WEBSOCKET_MANAGER=redis`）时，会话元数据（谁在哪个聊天中及其公钥）通过 Redis 协调。每条记录在最后一次活动之后 90 秒过期。加密数据包在实例之间通过 Redis Pub/Sub 传输，且绝不会存放在其中。参见[扩展 Open WebUI](/getting-started/advanced-topics/scaling)。

### 速率限制 {#rate-limits}

每位用户每分钟最多发起或加入 10 次加密聊天。其他加密聊天流量，包括消息、输入指示、回执和保活，每位用户每秒最多 100 个请求和 4 MiB。使用 Redis 时限额在所有实例之间共享，否则每个工作进程分别计算。
