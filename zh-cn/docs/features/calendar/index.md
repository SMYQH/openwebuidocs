---
sidebar_position: 2
title: "日历"
---

import ThemedImage from '@theme/ThemedImage';
import useBaseUrl from '@docusaurus/useBaseUrl';

# 📅 日历 {#calendar}

<ThemedImage
  alt="日历：一个月的日期方格，其中一天被抬起"
  sources={{
    light: useBaseUrl('/images/banners/calendar-light.svg'),
    dark: useBaseUrl('/images/banners/calendar-dark.svg'),
  }}
  style={{ width: '100%', margin: '0.25rem 0 1.75rem' }}
/>

打开**用户菜单 > 日历**。首次访问时，系统会创建你的**个人**日历。你可以添加带提醒的活动、创建和共享其他日历、导入 iCloud、Fastmail、Nextcloud 或任意 iCal 链接提供的日历，也可以让模型帮你安排日程。如果你使用[自动化](/features/automations/)，运行记录会出现在只读的**计划任务**日历中。

日历默认启用。管理员始终有权使用，其他用户需要**日历**权限。该权限位于**功能**下，默认开启。参见[开启或关闭日历](#turn-calendar-on-or-off)。

按住**Shift**可在**用户菜单**中显示固定按钮。固定**日历**后，它会出现在侧边栏的图标区。

## 创建活动 {#create-an-event}

1. 点击顶部栏的 **+**（**创建**），或在周视图或日视图中点击一个整点时段。
2. 填写**标题**（必填）、**日历**、**时间**（也可开启**全天**）、**地点**、**重复**、**提醒**和**描述**。
3. 点击**创建**。

点击 **+** 会打开今天的活动表单，起止时间按你的本地时钟设为当前时间至一小时后。点击一个整点时段会以该时间打开表单，例如 09:00 至 10:00。点击月视图中的某一天，或周视图中的日期标题，会打开当天的日视图。

## 修改、移动或删除活动 {#change-move-or-delete-an-event}

点击活动打开详情。修改后点击**保存**，也可点击**删除**。将单次活动拖到另一天即可移动日期。周视图和日视图还支持将活动拖到其他时间，步长为 15 分钟。

点击周期性活动的任意一次安排，会打开整个系列，日期从首次安排算起。点击**保存**会更改所有安排，点击**删除**会删除整个系列。要移动周期性活动，请使用编辑器，拖动操作不适用。

以读取权限共享给你的日历中的活动，以及订阅日历中的活动，都以只读方式打开。

## 设置周期性活动 {#repeat-an-event}

将**重复**设为**不重复**（默认）、**每天**、**周一至周五**、**每周**、**每月**或**每年**。各次安排从活动开始时间算起。每周活动在每周同一天举行，每月活动在每月同一日举行。

每次安排都保留你在自己时区设置的时间。例如，设在 09:00 的站会一直在 09:00 举行，服务器时区或夏令时切换均不影响。时区来自浏览器，并存储在你的账户中。账户没有可用时区时，周期性活动使用服务器时区。

### 为何活动每天最多重复一次？ {#why-cant-an-event-repeat-more-often-than-daily}

服务器会拒绝每日重复多次的规则，并返回 **Recurring events cannot repeat more often than daily**。通过界面、API 或模型创建的活动都受此限制。若需要更高的频率，请使用[自动化](/features/automations/)。已有活动若使用了这类规则，须先更改重复规则才能重新保存。

## 在活动开始前接收提醒 {#get-a-reminder-before-an-event}

活动的**提醒**设置决定何时发出提醒：**无**、**活动开始时**、提前 **5**、**10**、**15** 或 **30 分钟**，提前 **1 小时**或 **2 小时**，也可提前 **1 天**、**2 天**或 **1 周**。新活动默认**提前 10 分钟**。

从 `.ics` 文件、订阅日历或 CalDAV 账户导入的活动会保留原有提醒。原先没有提醒的活动不会添加提醒。如果保存时未指定提醒设置，例如通过 API 保存，活动会在开始前 [`CALENDAR_ALERT_LOOKAHEAD_MINUTES`](/reference/env-configuration#calendar_alert_lookahead_minutes) 分钟发出提醒（默认 10）。

只有活动创建者会收到提醒。每个开始时间最多触发一次提醒，移动活动后会重新安排提醒。

### 提醒显示在哪里 {#where-reminders-show-up}

- **弹出提示**会出现在每个打开的 Open WebUI 标签页中，显示活动标题和剩余时间，持续 30 秒。点击提示可打开日历。
- **浏览器通知**由你最近使用的标签页发出。请开启**浏览器通知**，开关位于**设置 > 通知**。
- 管理员保持收件箱开启时，提醒也会进入**你的[收件箱](/features/chat/#inbox)**（侧边栏顶部的铃铛）。

### 关闭标签页后接收提醒 {#get-reminders-when-the-tab-is-closed}

弹出提示和浏览器通知需要至少打开一个 Open WebUI 标签页。即使全部关闭，提醒仍会进入收件箱，供以后查看。以下方式可以立即通知你：

- **向 Slack、Discord 或你的端点发送 webhook。**在**通知目标**下添加一个目标，路径为**设置 > 通知**。选中**日历提醒**，此选项位于**自动事件**下。**自动发送**设为**仅离开时**（默认）时，只有约三分钟未使用 Open WebUI 才会发送。选择**始终**则每次都发送。载荷的 `action` 为 `calendar_alert`。管理员须启用**用户 Webhook**并授权。参见[在其他位置接收通知](/features/chat/#get-notified-somewhere-else-webhooks)。
- **通过 [Tether](/ecosystem/tether) 接收桌面通知。**在后台运行 Tether，并开启**浏览器通知**（位于**设置 > 通知**）后，即使浏览器已关闭，也会收到系统日历提醒。
- **通过 CalDAV 使用手机日历应用**。保存到 [CalDAV 日历](#connect-a-caldav-account)的活动及其提醒会一并写入服务器，因此设备上的 iCloud、Fastmail 或 Nextcloud 应用会自行提醒你。

日历不提供电子邮件提醒。

## 用日历整理活动 {#organize-events-into-calendars}

打开**日历**菜单（顶部栏中的筛选图标）：

- 点击**新建日历**，输入名称并选择颜色，即可创建日历。该日历归你所有，可以[共享](#share-a-calendar)。
- 在**编辑**下选择日历，可以重命名或更改颜色。在同一个对话框中，也可在确认后删除自己创建的日历及其所有活动。**个人**日历无法删除。
- 点击菜单中的日历可显示或隐藏其活动。显示的日历旁有勾选标记，按钮上出现圆点表示至少有一个日历被隐藏。重新加载页面后，所有日历都会重新显示。

在顶部栏切换**月**、**周**和**日**视图。使用箭头前后浏览，点击**今天**返回当天。点击顶部栏中的日期可打开小型月历，再点击其中的某一天即可打开当天视图。

## 在日历中查看自动化任务 {#see-your-automations-on-the-calendar}

有权使用自动化的用户可以看到**计划任务**日历。每次加载日历时，系统都会根据已启用的自动化任务生成它。它不会被存储，也无法在日历中编辑。

- **即将运行**的任务按你的时区根据各自的计划计算。点击条目可打开对应的自动化任务。
- **过去的运行**会显示自动化任务名称。点击条目可打开该次运行创建的聊天。

要管理自动化任务，请前往[自动化](/features/automations/)页面。

## 让模型管理日历 {#let-a-model-manage-your-calendar}

开启[原生函数调用](/features/tools#tool-calling-modes-default-vs-native)和模型内置工具下的**日历**类别（均为默认设置）后，模型可以列出日历，并按你的时区搜索、创建、更新或删除活动：

> **你**：从下周一开始，在每个工作日的 9am 安排一次团队站会。
>
> **你**：本周我的日历上有什么安排？
>
> **你**：把明天的设计评审移到 3pm，地点设为 A 座。

更改周期性活动会影响整个系列，删除后无法恢复。实例必须开启日历，你也须拥有**日历**权限。工具和参数详见[内置工具参考](/features/tools/built-in-tools#calendar)。

## 共享日历 {#share-a-calendar}

编辑你拥有的日历，点击**访问权限**，为用户或群组授予**读取**（查看日历及其活动）或**写入**权限（还可创建、更改和删除活动）。只有所有者或管理员可以更改共享设置或删除日历。共享给你的日历会在**日历**菜单中显示所有者姓名。

订阅日历只能以只读方式共享。CalDAV 日历支持两个权限级别。若要让所有有权使用日历的用户都能读取或写入某个日历，需要**日历公开共享**权限，默认关闭（参见[共享权限](/features/authentication-access/rbac/permissions#2-sharing-permissions)）。与特定人员和群组共享无需该权限。

## 连接其他日历 {#connect-other-calendars}

**日历**菜单提供**订阅日历…**和**添加 CalDAV 账户…**。编辑你自己的日历时还有**导入 .ics**和**发布日历**。各项功能都须由管理员开启后才能使用。

### 能与 Google 日历同步吗？ {#does-it-sync-with-google-calendar}

仅支持单向同步。Open WebUI 使用用户名和密码连接 CalDAV 服务器，但 Google 的 CalDAV 要求使用 Google 自己的登录方式，因此 Google 账户无法通过**添加 CalDAV 账户…** 添加。支持以下方式：

- **从 Google 同步到 Open WebUI，只读。**在 Google 日历中，打开某个日历的设置，复制其**iCal 格式的私密地址**并[订阅](#subscribe-to-an-ical-link)。Google 中的更改会在每次刷新时同步。
- **从 Open WebUI 同步到 Google，只读。**[发布日历](#publish-a-calendar-for-other-apps)后，在 Google 日历中选择**通过 URL 添加**并输入链接。Google 从自己的服务器抓取链接，因此你的 Open WebUI 必须能从互联网访问。
- **一次性复制**。导出 `.ics` 文件，来源为 Google，然后[导入](#import-an-ics-file)。

如需双向同步，请使用支持 CalDAV 和应用专用密码的日历服务，例如 iCloud、Fastmail 或 Nextcloud。

### 连接 CalDAV 账户 {#connect-a-caldav-account}

选择**添加 CalDAV 账户…**，输入**服务器**地址、**用户名**和**密码**（或应用专用密码），点击**继续**并选择要添加的日历。iCloud 和 Fastmail 需要在账户设置中创建的应用专用密码。

更改会双向同步。你在这里创建或编辑的活动，包括通过模型进行的操作，都会先写入 CalDAV 服务器。其他位置的更改会在下次刷新时同步，每隔 [`CALENDAR_ALERT_LOOKAHEAD_MINUTES`](/reference/env-configuration#calendar_alert_lookahead_minutes) 分钟刷新一次（默认 10）。你也可以在编辑日历时点击**立即刷新**。如果某个活动在你打开后已在服务器上更改，保存会被拒绝并返回 **This event changed on the server. Reload and try again.**

要更新已更改的密码，请编辑日历并点击**更改密码**。Open WebUI 使用从 [`WEBUI_SECRET_KEY`](/reference/env-configuration#webui_secret_key) 派生的密钥加密存储密码。密钥更改后，需要重新输入每个 CalDAV 日历的密码。删除 CalDAV 日历只会将它从 Open WebUI 中移除，日历及其活动仍保留在服务器上。

### 订阅 iCal 链接 {#subscribe-to-an-ical-link}

选择**订阅日历…**，粘贴 iCal 链接（也支持 `webcal://` 链接），然后点击**订阅**。订阅的日历为只读。它按订阅源指定的间隔在后台刷新，未指定时每隔 [`CALENDAR_ALERT_LOOKAHEAD_MINUTES`](/reference/env-configuration#calendar_alert_lookahead_minutes) 分钟刷新。编辑日历可以查看来源、上次更新时间或更新失败原因，也可点击**立即刷新**。仅所有者能看到链接。

### 导入 .ics 文件 {#import-an-ics-file}

编辑个人日历，或编辑你通过**新建日历**创建的日历，然后点击**导入 .ics**，把文件中的活动复制到该日历。再次导入同一个文件会更新这些活动，避免生成重复条目。

### 发布日历供其他应用使用 {#publish-a-calendar-for-other-apps}

编辑你自己的日历并开启**发布日历**，即可获得私密的 iCal 链接。**复制**可复制链接，**在日历中打开**会将链接交给你的日历应用，**重置链接**则会生成新链接并让旧链接失效。任何拿到链接的人都可以直接读取活动，无需登录，因此请只与信任的人共享。发布的活动不包含提醒。

如果你关闭发布、管理员关闭**日历发布**或日历所有者失去**日历**权限，链接就会失效。订阅日历和 CalDAV 日历不能发布。

位于私有网络地址的订阅链接和 CalDAV 服务器，例如局域网里的 Nextcloud，只有在开启 [`ENABLE_LOCAL_WEB_FETCH`](/reference/env-configuration#enable_local_web_fetch) 时才能使用。每次下载的大小受**最大上传大小**限制，可在管理区的**设置 > 文档**中调整。

## 通过 API 管理参与者和出席回复 {#through-the-api-attendees-and-rsvp}

界面中没有参与者、出席回复或新活动默认日历的设置。通过 API，可以为活动列出参与者，状态可为 `pending`（初始状态）、`accepted`、`declined`或 `tentative`。只有参与者本人可以更改自己的状态。你参与的活动会显示在日历中，除非你拒绝了邀请。只有你拥有的日历可设为默认日历。

## 开启或关闭日历 {#turn-calendar-on-or-off}

- **实例级设置：**调整**日历**开关，路径为管理区的**设置 > 功能**。也可使用 [`ENABLE_CALENDAR`](/reference/env-configuration#enable_calendar)。开启后，同一部分还会显示**日历订阅**（[`ENABLE_CALENDAR_SUBSCRIPTIONS`](/reference/env-configuration#enable_calendar_subscriptions)）、**日历发布**（[`ENABLE_CALENDAR_PUBLISHING`](/reference/env-configuration#enable_calendar_publishing)）和 **CalDAV 日历**（[`ENABLE_CALENDAR_CALDAV`](/reference/env-configuration#enable_calendar_caldav)）。四项均默认开启。
- **按用户或群组设置：** **日历**权限位于**功能**下，路径为**设置 > 群组**。默认开启（[`USER_PERMISSIONS_FEATURES_CALENDAR`](/reference/env-configuration#user_permissions_features_calendar)）。缺少该权限时，打开 `/calendar` 会转到首页，模型也不会获得日历工具。参见[权限](/features/authentication-access/rbac/permissions#4-features-permissions)。
- **公开共享：** **日历公开共享**权限位于**设置 > 群组**，默认关闭（[`USER_PERMISSIONS_CALENDAR_ALLOW_PUBLIC_SHARING`](/reference/env-configuration#user_permissions_calendar_allow_public_sharing)）。
- **检查频率**：调度器每隔 [`SCHEDULER_POLL_INTERVAL`](/reference/env-configuration#scheduler_poll_interval) 秒检查提醒并刷新已到期的日历，与自动化共用调度间隔。
