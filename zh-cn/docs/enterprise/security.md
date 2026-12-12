---
sidebar_position: 2
title: "安全"
---

### 企业级安全架构 {#enterprise-grade-security-architecture}

对企业组织而言，采用 AI 既是技术决策，也是安全决策。每次模型查询、每份上传的文档以及每项自动化工作流所涉及的数据都需要保护。

Open WebUI 从设计之初就把安全放在核心优先级上。无论你面对的是严格的监管要求，还是希望保护组织的知识产权，Open WebUI 都提供了相应控制能力，帮助你更有信心地部署 AI。和所有自托管软件一样，最终负责环境、基础设施与配置安全的，仍是部署方自己。

关于聊天存储、管理员可见性、静态加密、临时对话、模型提供商暴露及推荐控制措施的详细说明，请参阅[聊天数据隐私与加密](/security/chat-data-privacy-and-encryption)。

### 安全架构 {#security-architecture}

#### 你的数据，你的基础设施 {#your-data-your-infrastructure}

与数据需要经过第三方服务器的 SaaS AI 平台不同，Open WebUI 让你对**整个数据管道拥有完全控制权**：

| 部署模式 | 说明 |
| :--- | :--- |
| **本地部署** | 完全部署在你自己的数据中心中。默认情况下，数据始终留在你的网络内部。 |
| **私有云** | 部署在你组织自己的云租户中（AWS、Azure、GCP），并完全掌控基础设施。 |
| **隔离网络 / Air-Gapped** | 为安全要求最严格的环境提供彻底的网络隔离。 |
| **混合部署** | 用灵活配置在可访问性与安全边界之间取得平衡。 |

对于处理敏感数据的组织——无论是专有研究、客户信息还是涉密材料——这样的架构都旨在帮助你维护整体安全态势。

如果你从主权 AI 的角度评估这一点，请首先定义你的部署必须控制的基础设施、数据、模型、身份、权限、日志和运维边界。请参阅[主权 AI 平台](/enterprise/sovereign-ai)清单，或 openwebui.com 上的[主权 AI 产品概述](https://openwebui.com/sovereign-ai)。

### 监管与合规考量 {#regulatory--compliance-considerations}

很多评估 AI 平台的组织，都受到 SOC 2、HIPAA、GDPR、FedRAMP 或 ISO 27001 等监管框架约束。Open WebUI 的自托管、本地部署与隔离网络架构，提供了可构成合规部署**一部分**的技术控制：

* **自托管数据管道**。数据默认留在你的基础设施中，除非配置了外部模型提供商。
* **身份集成**。通过 SSO、LDAP 和 RBAC 实施访问策略。
* **支持审计的日志**。容器原生日志流兼容企业 SIEM 工具。请求审计日志默认关闭（`AUDIT_LOG_LEVEL=NONE`），启用后写入 `DATA_DIR/audit.log`。设置 `ENABLE_AUDIT_STDOUT=true` 可同时发送到容器的标准输出。
* **数据驻留控制**。由你选择数据实际存储的位置。

:::warning 合规责任归属
Open WebUI 是自托管软件，在你的基础设施中部署和运行。合规认证适用于**你自己的部署**。部署、配置、访问控制和运行保障均由你的组织管理，满足各项监管要求的责任也由你的组织承担。使用此软件须遵守 [Open WebUI 许可证](/license)。

通用最佳实践可参考我们的[加固文档](/getting-started/advanced-topics/hardening)。符合相应层级的企业客户还可获得部署与配置决策方面的实操支持。

[**联系企业销售获取合规指导 →**](https://openwebui.com/contact/sales)
:::

### 身份与访问管理 {#identity--access-management}

与现有身份基础设施的无缝集成，可以在降低使用阻力的同时保持安全边界。

#### 企业身份集成 {#enterprise-identity-integration}

Open WebUI 可接入你组织已经在使用的身份系统：

* **LDAP 与 Active Directory**。直接连接现有目录服务，以验证和管理用户。
* **单点登录（SSO）。** 支持 OIDC 和 OAuth 2.0（Google、Microsoft Entra、GitHub 和任意 OIDC 提供商），用户可用现有企业凭据访问 Open WebUI。
* **多因素身份验证（MFA）。** 通过 SSO 委托登录时，由身份提供商强制执行。也可使用 Open WebUI 自带的[双重身份验证登录](/features/authentication-access/mfa)，通过身份验证器应用验证密码、LDAP、SSO 和可信请求头登录。

#### 访问控制与权限 {#access-control--permissions}

除了认证外，Open WebUI 还提供细粒度的用户权限控制：

* **基于角色的访问控制（RBAC）。** 定义符合组织结构的角色，限制管理权限。
* **模型级权限**。控制可以访问特定模型的用户或组。
* **工作空间隔离**。将团队或部门隔离开，以限制未经授权的数据访问。

### 数据治理 {#data-governance}

#### 审计与可追责性 {#audit--accountability}

对于受监管行业和重视安全的组织来说，系统使用可见性不是可选项。Open WebUI 支持标准企业日志模式：

* **基础设施级日志**。容器化架构可将标准输出流直接传送至日志基础设施（Splunk、Datadog、ELK）。
* **事件跟踪**。跟踪 API 使用情况和系统事件，以监测异常。
* **保留控制**。数据库归你所有，数据保留策略也由你控制。你可以按合规规定的时间清除或归档数据。

#### 数据驻留 {#data-residency}

对于有地理位置数据要求的组织——无论是出于 GDPR、数据主权法律还是内部政策——Open WebUI 的自托管部署模式都能支持你将数据实际保留在政策要求的地点。


### 漏洞管理与披露 {#vulnerability-management--disclosure}

Open WebUI 的安全问题按统一、明确的流程处理：

* **统一的权威渠道**。通过 [GitHub 安全公告](https://github.com/open-webui/open-webui/security)报告并协调处理漏洞。核心团队会对报告进行分流，并逐一对照代码验证。
* **修复、编号、披露**。已确认的问题会尽快修补，符合条件的会分配 CVE 编号，并在修复发布后以公告形式公开。可在[安全公告页](https://github.com/open-webui/open-webui/security/advisories)审查完整记录，了解发现的问题、解决方式和包含修复的版本。
* **公开回应存有争议的说法**。如果外部 CVE 错误描述了软件或威胁模型，团队会发布[厂商处置说明](/security/vendor-dispositions)，陈述理由。

参与规则、受支持版本、威胁模型以及什么被视为或不被视为漏洞，均记录在[安全政策](/security/security-policy)中。

### 供应链与包完整性 {#supply-chain--package-integrity}

Open WebUI 的已发布制品是从 [open-webui/open-webui](https://github.com/open-webui/open-webui) 仓库中的公开源代码构建的，并且可以从该源代码重现，因此任何关于发布的声明都可以对照代码进行验证。

自动化供应链扫描器（例如 socket.dev）会定期对软件包提出行为风险指标、未经确认的分类、许可证评分或维护者评分。这些标记描述的是软件的预期功能或元数据造成的结果。若审查中发现此类标记，请阅读[供应链与安全扫描器](/security/supply-chain-security)，了解各类别的处理立场和解读方法。第三方依赖项在日常维护中持续跟踪和更新。

### 代码执行与沙箱化 {#code-execution--sandboxing}

Open WebUI 的服务端代码执行需要管理员明确授权：

* **服务端执行引擎（如 Jupyter）需主动启用**，由管理员配置。
* **允许编写服务端工具和函数，等同于授予在服务器上执行代码的权限**。只有管理员可以创建函数。创建工具需要 `workspace.tools` 权限，该权限默认不对非管理员开放。授予此权限等同于允许该用户访问服务器的 Shell。
* **生产环境中执行代码和 Shell 命令应使用 Terminals 编排器。**[Terminals 编排器](/features/open-terminal/terminals)在有资源限制的隔离容器实例中执行代码。这是企业部署推荐的模式。其他引擎的通用隔离指引见[安全加固文档](/getting-started/advanced-topics/hardening)。

完整的模型请参见[工具和函数安全模型](/features/tools)。

### 这对你的组织意味着什么 {#what-this-means-for-your-organization}

#### 对安全团队 {#for-security-teams}

Open WebUI 的代码可公开审计，使你保有可见性和控制权，并兼容现有安全工具。若审查时供应链或软件包扫描器（如 socket.dev）标记了 Open WebUI 软件包，请参见[供应链与安全扫描器](/security/supply-chain-security)，了解我们对这些指标的立场。

#### 对合规负责人 {#for-compliance-officers}

相关技术控制已具备，可支撑你的整体合规姿态。无论你是在准备审计，还是在回复安全问卷，Open WebUI 的架构都能提供支持你回答的技术依据。

#### 对 IT 管理层 {#for-it-leadership}

Open WebUI 可接入现有身份基础设施，减轻管理负担，并帮助各工具保持一致的访问策略。

---

[**联系企业销售 →**](https://openwebui.com/contact/sales)
