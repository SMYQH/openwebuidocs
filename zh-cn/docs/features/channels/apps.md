---
sidebar_position: 2
title: "应用"
---

# 应用 {#apps}

应用是以成员身份加入[频道](/features/channels)的外部服务。提及某个应用，它就会在频道中作答。应用可以发布带有卡片和按钮的消息、私下回复你的按钮点击、更新自己的消息，并且在管理员允许时关注它们所属频道中的每一条消息。

应用运行在它自己的服务器上。由 Open WebUI 主动向应用建立连接，因此 Open WebUI 本身可以留在私有网络中，无需公开的回调地址。若只是想往频道里发消息而不回复任何人，[频道 webhook](/features/administration/webhooks#3-channel-webhooks-external-message-integration) 会更简单。

:::info
应用属于实验性功能。**设置 > 集成**（管理区）中的 **应用** 部分会显示 **实验性** 徽标。
:::

---

## 在频道中使用应用 {#using-apps-in-a-channel}

### 把应用添加到频道 {#add-an-app-to-a-channel}

1. 打开该频道，点击顶栏中人物图标旁的人数。
2. 点击 **添加成员**。
3. 在 **应用** 下选择该应用并点击 **添加**。

该应用现在会带着 **应用** 徽标出现在成员列表中。要再次移除它，请使用同一列表中它旁边的移除按钮。

只有频道创建者和管理员才能添加和移除应用。添加应用前，你还需要拥有使用权限，且该应用必须已启用。你只能看见获准使用的应用。应用可以加入标准频道和群组频道。

被授予 **读取已加入频道中的消息和历史记录** 的应用会收到该频道中发布的每一条消息，并能读取其历史记录。把应用添加到含敏感内容的频道之前，请先向管理员确认它拥有哪些权限范围。

### 提及某个应用 {#mention-an-app}

在应用已加入的频道中输入 `@`，从建议列表的**应用**分组中选择应用。也可以输入 `@` 和应用的全名。参见[提及人员和链接频道](/features/channels#tagging-people-and-linking-channels)。发送后，应用会收到消息。每条消息最多发给最先提及的 10 个应用。应用先确认收件，准备好回复后再发到频道。

### 私下回复与频道回复 {#private-and-channel-replies}

应用对提及的回应是一条频道消息。而对按钮点击的回应可以是以下两种之一：

- **私下回复**出现在你点击了按钮的那条应用消息下方，标注为 **仅你可见**，并带有一个 **关闭** 链接。只有你能看到它们，且只在你关闭它、重新加载页面或切换到其他频道或消息串之前可见。只有当它到达时你仍处于该频道或消息串中，私下回复才会出现。文件下载也始终只对你可见。
- **频道回复**会以应用的名义作为普通频道消息发布，并带有 **应用** 标签。频道中的所有人都能看到它们，并且它们会保留在历史记录中。

按钮点击之后，应用还可以把一个 Markdown 文件作为私下回复发送。它会显示为一个带文件名的 **下载** 按钮，例如 **下载 report.md**，点击即可把文件保存到你的设备。

如果提及失败，Open WebUI 会以该应用的名义把原因作为对你消息的回复发布出来，开头是 `App error:`，频道中的所有人都能看到。如果该应用无法在频道中发言（例如它已被禁用或缺少发言所需的权限范围），原因会显示在你的消息下方，且只有你能看到。如果按钮点击失败，原因会显示在该应用的消息下方，同样只有你能看到。请让管理员在 **设置 > 集成**（管理区）的 **应用** 部分中检查该应用。[故障排查](#troubleshooting)列出了你最可能看到的各类信息。

### 按钮 {#buttons}

应用发布的频道消息可以带有按钮和卡片。链接按钮会在新标签页中打开网页。点击其他按钮会向应用发送事件，应用可以私下回复、发布新消息或更新该按钮所在的消息。

---

## 设置应用 {#setting-up-apps}

### 启用应用 {#enable-apps}

1. 进入**设置 > 功能**（管理区）。
2. 打开 **应用** 与 **频道**，然后保存。应用只在频道中起作用，因此两者都需要。
3. **设置 > 集成**（管理区）底部会出现 **应用** 部分。

同一个开关也可以通过 [`ENABLE_APPS`](/reference/env-configuration#enable_apps) 设置。关闭它会断开所有应用连接。

### 安装应用 {#install-an-app}

你需要从应用运营方获得两样东西：它的 **应用 URL**（例如 `https://app.example.com/events`）和它的 **API key**。

若该应用位于你自己的网络、Docker 宿主机上，或使用明文 HTTP，请先配置[私有与明文 HTTP 的应用服务器](#private-and-plain-http-app-servers)。

1. 前往 **设置 > 集成**（管理区），滚动到 **应用** 并点击 **添加应用**（加号按钮）。
2. 填写 **应用 URL** 与 **API Key**，然后点击 **继续**。Open WebUI 会从该 URL 加载应用的详细信息。
3. 审阅该应用请求的权限范围。关掉你不想授予的项，然后点击 **继续**。
4. 检查**名称**、**应用标识**和**访问权限**。应用标识是**应用**列表中与名称一起显示的简短唯一 ID。它只能包含小写字母、数字和连字符，必须以字母开头，最多 40 个字符。保存后，应用标识和应用 URL 将固定。要更换应用地址，请使用新的应用标识重新安装。
5. 点击 **连接**。

如果 **连接** 失败，该应用仍会被保存，但处于禁用状态，并保留其应用标识。排查并解决原因后再次点击 **连接**。

如果应用没有发布详细信息，请填写**应用 URL**和 **API 密钥**，再点击**手动输入详细信息**。输入**名称**和应用的 Ed25519 **公钥**。点击**请求的权限范围**，开启应用请求的范围，然后点击**继续**。接着点击**审核**（位于**权限范围**旁），开启要授予的范围。将**应用标识**设为与应用 ID（oix 中的 `manifest_id`）完全相同。对于手动输入的应用，Open WebUI 将应用标识用作该 ID，两者不一致时无法连接。因此，应用 ID 也必须是有效的应用标识。其他 ID 的应用必须发布详细信息。

应用 URL 不能包含凭据、查询串（`?`）或片段（`#`），并且必须直接响应而不做重定向。Open WebUI 会直连应用，并忽略 `HTTP_PROXY`、`HTTPS_PROXY` 和 `NO_PROXY`，因此 Open WebUI 服务器需要到每个应用都有直达的网络路径。

API 密钥和应用的连接凭据使用从 [`WEBUI_SECRET_KEY`](/reference/env-configuration#webui_secret_key) 派生的密钥加密存储。请保持该值固定，并在所有 Open WebUI 实例上使用相同值。若该值变更，请参见[更改 WEBUI_SECRET_KEY 后应用无法连接](#apps-stop-connecting-after-webui_secret_key-changed)。

### 私有与明文 HTTP 的应用服务器 {#private-and-plain-http-app-servers}

默认情况下，每个应用 URL 必须使用 HTTPS，且其主机名解析出的所有地址都必须是公共地址。要允许应用使用本地主机、私有网络或明文 HTTP，请在 [`APP_ALLOWED_PRIVATE_ORIGINS`](/reference/env-configuration#app_allowed_private_origins) 中加入该应用的源。在 Open WebUI 服务器上设置后重启：

```bash
APP_ALLOWED_PRIVATE_ORIGINS=http://127.0.0.1:8000
```

协议、主机和端口必须完全匹配。列表中的 `http://` 源可以使用明文 HTTP。无论采用何种协议，列表中的源均可解析到私有、环回或保留地址。每个条目都要写明协议，例如 `http://host.docker.internal:8000`。缺少协议或包含凭据、片段的条目会导致所有应用失效，包括使用公共地址的应用。加载应用详细信息时会报 `Invalid app URL`，已安装的应用一直显示**正在连接**。

在 Docker 内部，`127.0.0.1` 指的是 Open WebUI 容器自身。若应用运行在 Docker 宿主机上，请以 `http://host.docker.internal:8000` 作为源（在 Linux 上需以 `--add-host=host.docker.internal:host-gateway` 启动容器）。若应用位于同一 Docker 网络中的另一个容器，请使用它的服务名或容器名，例如 `http://hello-app:8000`。若应用位于你网络中的另一台机器上，请使用它的局域网地址，例如 `http://192.168.1.50:8000`。此时应用 URL 就以该源开头，例如 `http://192.168.1.50:8000/events`。

应用连接始终会校验该应用的证书。对于位于你网络中且使用自签名证书的应用，请列出其 `http://` 源并使用明文 HTTP，或者为该应用配置一个 Open WebUI 服务器信任的证书。

### 权限范围 {#scopes}

权限范围限定了应用能做什么。安装应用时由你选择授予哪些权限范围，之后也可以在 **配置** 中点击 **权限范围** 旁的 **编辑** 更改选择。两份列表都只提供该应用请求过的权限范围。

应用详细信息会列出请求的权限范围。对于手动输入详细信息的应用，在**配置**中可以修改范围。依次点击**手动编辑详细信息**和**请求的权限范围**。关闭某个请求范围时，系统也会撤销已授予的相应权限。

| 权限范围 | 显示为 | 它允许的操作 |
|-------|----------|----------------|
| `channels:mentions:read` | 读取已加入频道中提及应用的消息 | 接收提及该应用的消息 |
| `channels:messages:read` | 读取已加入频道中的消息和历史记录 | 接收提及，以及已加入频道中每一条新增、编辑和删除的消息。读取消息历史与消息串 |
| `channels:messages:write` | 在已加入频道中发送消息和编辑应用自己的消息 | 发布频道消息并编辑该应用自己的消息 |
| `channels:read` | 读取已加入频道的详细信息 | 列出该应用被加入的频道，包括名称、类型以及是否为私有 |

接收提及需要 `channels:mentions:read` 或 `channels:messages:read`。回复提及还需要 `channels:messages:write`，因为回复属于频道消息。无论应用拥有何种权限范围，都能收到按钮点击事件。在频道回复和更新按钮需要 `channels:messages:write`。对按钮点击作私下回复无需其他权限。每个权限范围仅适用于应用已加入的频道。

### 访问权限 {#access}

**访问权限** 决定谁可以使用该应用：提及它、点击它的按钮，以及把它添加到频道。在频道中使用它还需要对该频道的读取权限。

- **所有人**（新应用的默认设置）：所有用户。
- **受限**：管理员，加上你添加的用户与[群组](/features/authentication-access/rbac/groups)。若未添加任何人，则只有管理员能使用该应用。

### 连接状态 {#connection-status}

Open WebUI 与每个启用的应用保持连接，断开后会自动重连，两次尝试最多间隔 30 秒。每个 Open WebUI 工作进程都建立自己的连接。参见[扩展 Open WebUI](/getting-started/advanced-topics/scaling)，了解工作进程和 Redis。**应用**区显示各已启用应用的状态，并每隔几秒刷新：

| 状态 | 含义 |
|--------|---------|
| **已连接** | 已建立经过校验的连接。多个工作进程共享 Redis 时，其中至少有一个已连接。 |
| **正在连接** | Open WebUI 正在尝试连接该应用，并会持续重试。 |
| **已断开** | 没有建立任何连接。 |

如果应用一直显示**正在连接**或**已断开**，先关闭再开启应用开关，然后在弹出的对话框中点击**连接**。对话框会显示连接失败原因。[故障排查](#troubleshooting)解释了每条消息。

### 更新、禁用与卸载 {#update-disable-and-uninstall}

- **配置**（齿轮图标）会打开该应用的设置。**更新应用**（URL 旁的刷新按钮）会重新加载该应用的详细信息，例如运营方新增了权限范围或更换了头像之后。保存会批准更新后的详细信息与所选权限范围，并重新连接该应用。当公钥或 API key 发生变化时，保存会像首次安装那样从头重新连接该应用。
- **手动编辑详细信息**（URL 下方）会打开该应用的 **公钥** 与 **请求的权限范围** 供你编辑。用于不公布自身详细信息的应用。保存会以同样方式批准编辑后的详细信息并重新连接该应用。
- 开关会立即禁用已启用的应用。重新打开它会弹出设置，其中的 **连接** 可再次连接该应用。
- **配置** 对话框底部的 **卸载** 会移除 API key、连接凭据以及该应用的频道成员关系。该应用已发布的消息仍会留在频道中。该应用会以 **已卸载** 状态留在列表里，保留其应用标识、权限范围与访问权限。若要再次使用，请打开其开关、填入 API key、点击 **连接**，并重新把它添加到频道中。

只要还存在应用发布的消息，数据库就无法回滚到应用迁移（`c92da83b017f`）之前。参见[降级（回滚）](/getting-started/advanced-topics/database-migration#downgrade-rollback)。

---

## 故障排查 {#troubleshooting}

### 在应用设置中 {#in-the-app-settings}

安装、更新或连接应用时，应用设置对话框中会出现下列信息。

| 信息 | 需要检查什么 |
|---------|---------------|
| `App endpoints require HTTPS. For local HTTP, configure APP_ALLOWED_PRIVATE_ORIGINS.` | 改用 HTTPS URL，或把该源列入 `APP_ALLOWED_PRIVATE_ORIGINS`。 |
| `App resolves to a private or reserved address. For local development, configure APP_ALLOWED_PRIVATE_ORIGINS.` | 该主机名指向私有地址。请把该源列入 `APP_ALLOWED_PRIVATE_ORIGINS`。 |
| `Invalid app URL. Use an HTTP(S) URL without credentials or a fragment.` | 删除凭据和 `#fragment`，使其不再出现在 URL 中。若每个应用 URL 都因此失败，则 `APP_ALLOWED_PRIVATE_ORIGINS` 中有条目缺少协议。 |
| `Invalid app URL` | 手动输入详细信息后点击**连接**时显示。URL 使用了明文 HTTP，但没有对应的 `APP_ALLOWED_PRIVATE_ORIGINS` 条目，或者包含凭据、查询字符串或片段。 |
| `App returned an invalid response. Expected JSON.` | 应用 URL 中含有查询串（`?...`），或该应用返回的不是 JSON。请移除查询串，或检查该应用 URL 返回的内容。 |
| `App response exceeds the allowed size.` | 该应用的详细信息超过 256 KiB。 |
| `App rejected the API key. Check the API key configured on the app server.` | 该密钥与应用上的密钥不一致。 |
| `App manifest endpoint returned HTTP <code>. Check the URL or enter details manually.` | URL 有误，或该应用发生了重定向。请使用最终 URL，或手动录入详细信息。 |
| `App returned an invalid manifest. Check its app details or enter them manually.` | 该应用的详细信息格式有误（参见[清单](/features/channels/building-apps#manifest)）。 |
| `App request timed out. Check that the app server is running and reachable.` | 加载其详细信息时，该应用未能在 10 秒内响应。 |
| `The app connection failed before a complete response was received.` | 加载其详细信息时，该应用关闭了连接或返回了损坏的 HTTP 响应。请查看应用服务器日志。 |
| `App TLS verification failed. Check its certificate and hostname.` | 该应用的证书无效，或与其主机名不匹配。 |
| `App hostname could not be resolved. Check DNS from the WebUI server.` | 在 Open WebUI 服务器上 DNS 解析失败。 |
| `Could not reach the app server. Check its address, port and network access.` | 网络路径、防火墙或端口。 |
| `App connection failed. Check the API key, pinned public key and Socket.IO endpoint.` | Open WebUI 无法完成连接。原因可能是应用拒绝 API 密钥、Socket.IO 路径错误、代理阻止 WebSockets、证书、DNS 或网络故障、应用响应超过 20 秒，或无法用已存储的公钥验证应用的证明。对于手动输入的应用，应用标识可能与应用 ID 不一致，或应用使用私有地址且未列入 `APP_ALLOWED_PRIVATE_ORIGINS`。应用的密钥变更后，请点击**更新应用**。若 `WEBUI_SECRET_KEY` 变更，请参见[更改 WEBUI_SECRET_KEY 后应用无法连接](#apps-stop-connecting-after-webui_secret_key-changed)。 |
| `App rejected its connection credential. Review credentials before reconnecting.` | 该应用不再接受上一次 **连接** 时签发的凭据，通常是因为它的签名密钥被替换了。请在 **配置** 中点击 **更新应用** 并保存；使用新的公钥时，Open WebUI 会从头重新连接，该应用也保留其频道。如果该应用的 API key 发生了变化，请填入新的密钥并点击 **连接**。若两者都没有变化，请卸载该应用，用其 API key 重新连接，并把它重新添加到频道中。 |
| `App could not complete its bidirectional connection check` | 该应用没有正确确认最后的连接步骤（参见[连接](/features/channels/building-apps#connection)）。 |
| `App slug is already registered` | 另一个应用（可能是已卸载的）正在使用该应用标识。请换一个应用标识，或重新启用那个已卸载的应用。 |
| `App identity cannot change` | 该应用的 ID 发生了变化。请把它作为一个新应用安装。 |

有关 TLS、DNS 和可达性的信息都来自加载该应用的详细信息的过程。在 **连接** 处，同样的问题会显示为 `App connection failed`。

### 在频道中 {#in-a-channel}

提及之后，下列信息会出现在应用以 `App error:` 开头的回复中；如果该应用无法在频道中发言，则出现在你的消息下方。按钮点击之后，它们会出现在该应用的消息下方。当该应用以错误状态和它自己的错误文本作答时，你会看到那段文本，最多 2,000 个字符。下列状态信息则出现在该应用只发送状态而没有文本时。

| 信息 | 需要检查什么 |
|---------|---------------|
| `App is disconnected; event was not sent` | 在 **设置 > 集成** 的 **应用** 部分中检查状态。 |
| `App response timed out; execution outcome may be unknown` | 该应用未能在 10 秒内确认提及、未能在 3 秒内回复按钮点击，或在 Open WebUI 等待期间断开了连接。它可能实际上已经执行了动作。提及之后还会跟上一行：`Delivery was not confirmed. The app may have accepted the message; check before retrying.` |
| `App returned an invalid delivery receipt` | 提及之后显示。该应用的应答不是它的送达确认。使用 oix 构建的应用需要 oix 0.8.0 或更高版本。 |
| `App is inactive` | 该应用已被禁用或已卸载。 |
| `App invocation denied` | 你无权使用该应用。请检查其 **访问权限**。 |
| `Channel access denied` | 你已失去对该频道的访问权限。 |
| `Invite the app into this channel first` | 该应用不是该频道的成员。 |
| `App scope was not granted` | 提及之后，该应用既没有 `channels:mentions:read` 也没有 `channels:messages:read`。按钮点击之后，该应用在没有 `channels:messages:write` 的情况下试图发布或更新频道消息。请检查它的权限范围。 |
| `App rejected the API key. Update the key in app settings.` | 该应用因其 API key 拒绝了该事件。请比较 **配置** 中的密钥与应用服务器上的密钥。 |
| `App rejected event authorization. Check the app server logs for the verification failure.` | 该应用无法向 Open WebUI 确认该提及或点击。该应用的日志会指出原因。 |
| `App returned HTTP <code>. Check the app server logs.` | 该应用以错误状态作答，例如其处理器崩溃之后。 |
| `App processing timed out; execution outcome may be unknown.` | 该应用的处理器超时。它可能实际上已经执行了动作。 |
| `App is busy or shutting down. The event was not accepted.` | 该应用已满负荷或正在重启。请稍后再试。 |
| `App returned an invalid response` | 按钮点击之后显示。该应用的回复含有未知字段或超出了某个字段的长度限制（参见[回复交互](/features/channels/building-apps#replying-to-interactions)）。 |
| `App returned an invalid or oversized response` | 该应用的应答不是 JSON 对象，或超过 256 KiB。 |
| `Buttons require a channel message` | 按钮点击之后显示。该应用在私下回复中、或在 `message` 与 `update` 之外的回复中发送了按钮。按钮需要 `visibility` 为 `channel`。 |
| `App event could not be delivered. Check the WebUI server logs.` | 发给该应用的事件超过 1 MiB，例如一条非常长的消息。 |

### 更改 WEBUI_SECRET_KEY 后应用无法连接 {#apps-stop-connecting-after-webui\_secret\_key-changed}

Open WebUI 会加密每个应用的 API 密钥和连接凭据，所用密钥由 `WEBUI_SECRET_KEY` 派生。该值变更后，Open WebUI 无法再读取这些信息。所有应用都会一直显示**正在连接**。重新输入 API 密钥也无法解决问题，即使在**配置**中操作。请按以下步骤逐个恢复应用：

1. 打开 **配置** 并点击 **卸载**。这会清除旧的凭据。
2. 打开该应用的开关，填入其 API key 并点击 **连接**。
3. 把该应用重新添加到它的频道中。

---

## 构建应用 {#building-an-app}

应用是 Open WebUI 会主动连接的一个服务器。你可以用 [oix](https://github.com/open-webui/oix#readme)（Python SDK）构建一个，或者按[构建应用](/features/channels/building-apps)中描述的协议自行实现。
