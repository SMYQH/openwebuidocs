---
sidebar_position: 52
title: "使用 Dragonfly（兼容 Redis）"
---

# 使用 Dragonfly {#using-dragonfly}

:::warning

本教程由社区贡献，Open WebUI 团队不提供支持。它仅演示如何根据你的使用场景定制 Open WebUI。想参与贡献？请参阅贡献教程。

:::

## 什么是 Dragonfly？ {#what-is-dragonfly}

[Dragonfly](https://www.dragonflydb.io/)（[GitHub 上的源代码](https://github.com/dragonflydb/dragonfly)）是一种支持 **Redis 协议**的内存数据存储。Open WebUI 使用同一套 `REDIS_*` 设置与它通信。**配置方式与 [Redis 教程](/tutorials/integrations/redis)相同**，只需换用 Dragonfly 镜像。Dragonfly 不在 Open WebUI 的测试范围内，详情见[第 2 步：添加 Redis](/getting-started/advanced-topics/scaling#step-2-add-redis)。

## 什么时候需要使用 Dragonfly？ {#when-do-you-need-it}

适用场景与 Redis 相同。参见[何时需要 Redis？](/tutorials/integrations/redis#when-is-redis-required)。

## 配置 Dragonfly {#setting-up-dragonfly}

创建以下 `docker-compose.yml` 文件。

```yml
services:
  dragonfly:
    image: docker.dragonflydb.io/dragonflydb/dragonfly
    container_name: dragonfly
    ulimits:
      memlock: -1
    volumes:
      - dragonfly-data:/data
    command: "dragonfly --dir=/data --snapshot_cron='*/30 * * * *' --maxclients=10000 --timeout=1800"
    restart: unless-stopped
    networks:
      - openwebui-network

volumes:
  dragonfly-data:

networks:
  openwebui-network:
    external: true
```

镜像自带健康检查，此处无需额外配置。如果还没有共享网络，请创建一个。

```bash
docker network create openwebui-network
```

下表对照 Dragonfly 参数与 Redis 教程[关键的 Redis 服务器配置](/tutorials/integrations/redis#critical-redis-server-configuration)中的参数。

| Redis 教程 | Dragonfly |
| --- | --- |
| `--maxclients 10000` | `--maxclients=10000` |
| `--timeout 1800` | `--timeout=1800` |
| `--maxmemory-policy noeviction` | 无需配置。Dragonfly 仅在以 `--cache_mode=true` 启动时才会驱逐键，请保持该选项关闭。 |
| `--save` 和 `--appendonly yes` | `--dir` 配合 `--snapshot_cron` 定期写入快照。未测试仅追加文件。 |

:::warning 不要使用 `--cache_mode=true`
缓存模式会在内存不足时驱逐键。Open WebUI 将会话状态、锁和共享配置存放在同一个 Redis 实例中，键被驱逐后这些数据可能丢失。出于同样的原因，Redis 教程要求使用 `noeviction`。
:::

## 连接 Open WebUI {#connecting-open-webui}

将 Open WebUI 指向 Dragonfly 容器。变量和 `redis://` 前缀保持不变，只需更换主机名（容器名称）。

```bash
REDIS_URL="redis://dragonfly:6379/0"
WEBSOCKET_MANAGER="redis"
```

请将 Dragonfly 作为单台独立服务器运行。集群模式不支持实时更新所需的发布/订阅功能。参见[第 2 步：添加 Redis](/getting-started/advanced-topics/scaling#step-2-add-redis)。

## 验证 {#verify}

```bash
docker exec -it dragonfly redis-cli ping    # → PONG
```

`dragonfly` 镜像自带 `redis-cli`。要确认副本共享状态，请打开 `redis-cli` 并运行 `KEYS open-webui*`。副本启动后，会出现 `open-webui:session_cleanup_lock` 和 `open-webui:usage_cleanup_lock` 等键。

## 测试配置 {#tested-configuration}

测试使用 Open WebUI 0.13.5（`ghcr.io/open-webui/open-webui:main`）和 Dragonfly v2.1，以 Redis 8 作为对照。两个 Open WebUI 副本共用一个 Postgres 数据库和一个 Redis 实例。测试设置了 `WEBSOCKET_MANAGER=redis` 和 `ENABLE_WEBSOCKET_SUPPORT=true`。两种服务器的测试结果相同。

- 在副本 A 上创建的用户可以登录副本 B，副本 B 也接受副本 A 发放的令牌。
- 副本 A 上的 socket.io 客户端发出的输入状态事件传到了副本 B 上的客户端，验证了 Redis 发布/订阅链路。
- 在副本 A 修改一项管理设置后，副本 B 能看到修改。
- 服务器上出现了 Open WebUI 的清理锁和限速键。两个副本均未记录 Redis、Lua 或脚本错误。
- 直接执行 Open WebUI 源代码中的四个 Lua 脚本（锁续期、锁释放、追加响应流内容和临时聊天归属）均返回预期结果。两种服务器均通过全部 12 项检查。

测试在未启用身份验证或 TLS 的单台独立服务器上进行。未测试 Dragonfly 集群、Sentinel 式故障转移、Open WebUI 的 `REDIS_CLUSTER` 和 `REDIS_SENTINEL_HOSTS` 设置、仅追加持久化或大规模负载。

## 其余配置与 Redis 相同 {#everything-else-is-identical-to-redis}

Open WebUI 通过 Redis 协议与 Dragonfly 通信，因此 [Redis Websocket 支持](/tutorials/integrations/redis)教程中的配置和故障排查方法可直接使用，包括以下内容。

- [配置变量](/tutorials/integrations/redis#configuring-open-webui)，涵盖 `REDIS_*` 和 websocket 设置
- [连接耗尽的解决办法](/tutorials/integrations/redis#critical-redis-server-configuration)，涵盖 `maxclients`、`timeout` 和健康检查
- [故障排查](/tutorials/integrations/redis#troubleshooting)

## 其他资源 {#additional-resources}

- [Dragonfly 文档](https://www.dragonflydb.io/docs)
- [Dragonfly 的 GitHub 仓库](https://github.com/dragonflydb/dragonfly)
- [Redis Websocket 支持](/tutorials/integrations/redis)（完整参考）
- [Open WebUI 环境变量](/reference/env-configuration)
