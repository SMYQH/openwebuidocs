---
sidebar_position: 9
title: "搜索服务提供商"
---

# 搜索服务提供商 {#search-provider}

将 **网页搜索引擎**设为 `external` 后，Open WebUI 会将每次搜索发送至你自己的 HTTP 服务。将 **外部网页搜索 URL**（[`EXTERNAL_WEB_SEARCH_URL`](/reference/env-configuration#external_web_search_url)）设为完整端点，再填写 **外部网页搜索 API 密钥**（[`EXTERNAL_WEB_SEARCH_API_KEY`](/reference/env-configuration#external_web_search_api_key)）。两项均位于 **设置 > 网页搜索**。

## Open WebUI 会发送什么？ {#what-does-open-webui-send}

发送一条 `POST` 请求，目标为 URL，请求头如下：

- `Content-Type: application/json`
- `Authorization: Bearer <External Web Search API Key>`
- `User-Agent: Open WebUI (https://github.com/open-webui/open-webui) RAG Bot`
- 用户身份通过 `X-OpenWebUI-User-Name`、`X-OpenWebUI-User-Id`、`X-OpenWebUI-User-Email` 和 `X-OpenWebUI-User-Role` 传递。改用签名 JWT 的条件是已设置 [`FORWARD_USER_INFO_HEADER_JWT_SECRET`](/reference/env-configuration#forward_user_info_header_jwt_secret)
- 搜索来自聊天时发送 `X-OpenWebUI-Chat-Id`（[`FORWARD_SESSION_INFO_HEADER_CHAT_ID`](/reference/env-configuration#forward_session_info_header_chat_id) 可重命名该请求头，`FORWARD_USER_INFO_HEADER_*` 系列变量可重命名身份请求头）

请求体如下，其中 `count` 对应 **搜索结果数量**：

```json
{
  "query": "the search query",
  "count": 5
}
```

## 搜索服务必须返回什么？ {#what-must-my-service-return}

返回 JSON 对象数组，对象包含 `link`、`title` 和 `snippet`：

```json
[
  {
    "link": "https://example.com/page",
    "title": "Title of the page",
    "snippet": "A short passage from the page that matches the query"
  }
]
```

Open WebUI 最多保留 `count` 条结果，并将 **域名筛选列表**应用于 `link`。没有匹配项时返回 `[]`。错误状态、非 JSON 响应或其他失败都会记录为 `Error in External search: <error>`，并按无结果处理，因此聊天中不会显示错误。

## 示例服务（Python、FastAPI） {#example-service-python-fastapi}

以下是由 [DDGS](https://pypi.org/project/ddgs/) 提供搜索能力的最简服务。使用 `pip install fastapi uvicorn ddgs` 安装，将代码保存为 `main.py`，并将 **外部网页搜索 URL** 指向 `http://<host>:8888/search`。

```python
import uvicorn
from ddgs import DDGS
from fastapi import Body, FastAPI, Header, HTTPException
from pydantic import BaseModel

EXPECTED_BEARER_TOKEN = "your_secret_token_here"

app = FastAPI()


class SearchRequest(BaseModel):
    query: str
    count: int


class SearchResult(BaseModel):
    link: str
    title: str | None
    snippet: str | None


@app.post("/search")
async def external_search(
    search_request: SearchRequest = Body(...),
    authorization: str | None = Header(None),
) -> list[SearchResult]:
    if authorization != f"Bearer {EXPECTED_BEARER_TOKEN}":
        raise HTTPException(status_code=401, detail="Unauthorized")

    try:
        hits = DDGS().text(
            search_request.query,
            safesearch="moderate",
            max_results=search_request.count,
        )
    except Exception as e:
        print(f"Search failed: {e}")
        return []

    return [
        SearchResult(link=hit["href"], title=hit.get("title"), snippet=hit.get("body"))
        for hit in hits
    ]


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8888)
```
