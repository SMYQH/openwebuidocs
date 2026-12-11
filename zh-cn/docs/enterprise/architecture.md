---
sidebar_position: 1
title: "架构与高可用性"
---

### 为关键业务提供可靠性 {#built-for-mission-critical-reliability}

当 AI 成为组织运营的核心，停机就会带来高昂代价。Open WebUI 从设计之初就着眼于支持对可靠性有要求的企业级部署。

无论是为 15 人的团队试点，还是为全球数千名员工提供服务，Open WebUI 的无状态架构都能随需求扩展，无需重建系统。

### 架构概览 {#architecture-overview}

#### 无状态、容器优先的设计 {#stateless-container-first-design}

Open WebUI 采用**无状态、容器优先的架构**。扩展后，运行状态保存在各应用副本共同使用的服务中。PostgreSQL 保存应用数据，共用的向量数据库保存嵌入向量，共享存储保存文件，Redis 协调各实例。这带来的能力包括：

* **横向扩展。** 随需求增长增加实例数量，无需购置规格更高且更昂贵的硬件。
* **灵活部署：** 可在本地、私有云或混合环境中运行，而无需更改架构。
* **容器编排兼容性：** 完整支持 Kubernetes、Docker Swarm 及其他编排平台。

默认的单实例部署使用本地 SQLite 和 ChromaDB 存储。在增加副本前，按[扩展指南](/getting-started/advanced-topics/scaling)配置共享服务，并确保每个副本使用相同的密钥。

### 高可用配置 {#high-availability-configuration}

对于对可用性要求较高的组织，Open WebUI 支持生产级高可用配置：

| 组件 | 能力 |
| :--- | :--- |
| **负载均衡** | 在负载均衡器后运行多个容器实例，以获得更强韧性和更优性能。 |
| **外部数据库** | 使用 PostgreSQL 作为主数据库。SQLite 仅适用于单实例运行。 |
| **外部向量数据库** | 采用客户端—服务器架构的向量数据库（PGVector、Milvus、Qdrant），或让 ChromaDB 以 HTTP 服务端模式运行。默认的 ChromaDB 本地模式使用 SQLite，适合单实例。 |
| **Redis** | 跨实例协调 WebSocket、撤销 token 和共享缓存（如模型列表）均需要此项。配置通过 PostgreSQL 数据库共享。 |
| **持久化存储** | 提供灵活的存储后端，以满足你的数据驻留与性能需求。 |
| **可观测性** | 可集成现代日志与指标工具，支持主动监控。 |

在正确配置后，Open WebUI 可以提供适合企业环境的高可用能力。

### 现实中的可扩展性 {#scalability-in-practice}

Open WebUI 已投入**大规模部署**。已有多个支持大量用户的部署采用此平台，包括：

* 🎓 **高校**：为全校范围提供 AI 访问能力。
* 🏢 **跨国企业**：横跨多个区域和业务单元进行部署。
* 🏛️ **大型组织**：在高负载下仍要求稳定一致的性能。

配置合适的基础设施后，Open WebUI 可以从试点扩展到支撑全球关键业务。

### 这对你的组织意味着什么 {#what-this-means-for-your-organization}

#### 对 IT 管理层 {#for-it-leadership}

你采用的不是一个随着规模增长就不得不被替换的工具。Open WebUI 的架构能够支撑你的长期 AI 战略，而无需被迫迁移或重新选型。

#### 对安全与合规团队 {#for-security--compliance-teams}

无状态架构与灵活部署选项意味着，你可以满足数据驻留要求，并始终掌控 AI 基础设施的实际部署位置。

#### 对财务与采购团队 {#for-finance--procurement}

横向扩展意味着你只需按需购买容量，而不必为了“以防万一”提前过度配置昂贵硬件。

---

[**联系企业销售 →**](https://openwebui.com/contact/sales)
