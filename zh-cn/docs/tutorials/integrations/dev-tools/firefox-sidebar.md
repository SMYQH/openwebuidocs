---
sidebar_position: 40
title: "Firefox 侧栏"
---

## 🦊 Firefox AI 聊天机器人侧栏 {#firefox-ai-chatbot-sidebar}

# 在 Mozilla Firefox 中将 Open WebUI 集成为本地 AI 浏览器助手 {#integrating-open-webui-as-a-local-ai-chatbot-browser-assistant-in-mozilla-firefox}

## 前置条件 {#prerequisites}

在将 Open WebUI 集成到 Mozilla Firefox 作为浏览器 AI 聊天助手之前，请确认已具备以下条件：

- 已准备 Open WebUI 实例 URL（本地地址或域名均可）
- 已安装 Firefox 浏览器

## 在 Firefox 中启用 AI Chatbot {#enabling-ai-chatbot-in-firefox}

1. 点击右上角汉堡菜单按钮（三条横线，位于 `X` 按钮下方）
2. 打开 Firefox 设置
3. 进入 `Firefox Labs`
4. 打开 `AI Chatbot` 开关

你也可以通过 `about:config` 页面启用 AI Chatbot（见下节）。

## 配置 about:config 选项 {#configuring-aboutconfig-settings}

1. 在 Firefox 地址栏输入 `about:config`
2. 点击 `Accept the Risk and Continue`
3. 搜索 `browser.ml.chat.enabled`，若未在 Firefox Labs 启用则将其设为 `true`
4. 搜索 `browser.ml.chat.hideLocalhost` 并设为 `false`

### 自定义提示词：browser.ml.chat.prompts.\{#} \{#browsermlchatprompts}

如需添加自定义提示词，请按以下步骤操作：

1. 搜索 `browser.ml.chat.prompts.{#}`（将 `{#}` 替换为数字，如 `0`、`1`、`2`）
2. 点击 `+` 新增提示词
3. 填写提示词的标签、内容和 ID（例如 `{"id":"My Prompt", "value": "This is my custom prompt.", "label": "My Prompt"}`）
4. 按需重复以上步骤添加更多提示词

### 设置提供商：browser.ml.chat.provider {#browsermlchatprovider}

1. 搜索 `browser.ml.chat.provider`
2. 填入你的 Open WebUI 实例 URL，并可附带可选参数（例如 `https://my-open-webui-instance.com/?model=browser-productivity-assistant&temporary-chat=true&tools=jina_web_scrape`）

## Open WebUI URL 参数 {#url-parameters-for-open-webui}

Open WebUI 读取 URL 参数（如 `model`、`tools` 和 `q`）来设置聊天。完整列表见[URL 参数](/features/chat/url-parameters)页面。[临时聊天中的文档附件](/features/knowledge/document-extraction#document-attachments-in-temporary-chats)一节说明了使用 `temporary-chat` 时，浏览器会提取什么内容以及发送什么内容到后端。

## 打开 AI Chatbot 侧栏 {#accessing-the-ai-chatbot-sidebar}

可使用以下方式打开 AI Chatbot 侧栏：

- 按 `CTRL+B` 打开书签侧栏后切换到 AI Chatbot
- 按 `CTRL+Alt+X` 直接打开 AI Chatbot 侧栏
