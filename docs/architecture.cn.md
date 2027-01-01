<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# 架构

[English](architecture.md) | 中文

```
            智能体（Chen、客户智能体、A2A 对端）                    人工
                        │ MCP                                           │ 界面 / 命令行
        ┌───────────────┴───────────────┐                               │
        ▼                               ▼                               │
 L1 openstatera-mcp（只读）       L1 openstatera-hub-proxy ◄── openstatera-govern
 OSCAL 目录，本地文件             清单 · 授权 · 审批 · 哈希链审计日志
        │                               │ REST（写操作仅在批准后执行）
        │                               ▼
        │                    L0 CISO Assistant（AGPL，intuitem，未修改）
        │                               ▲ REST 上传
 L1 openstatera-convert ── 库 YAML ─────┤
 （OSCAL → CISO 库）                    │
                         L1 openstatera-pack（校验签名，导入）
                                        ▲
                         签名内容包（单独分发）
```

## 组件
| 组件 | 层 | 包 | 用途 |
|---|---|---|---|
| OSCAL 扩展 | L1 | `@openstatera/oscal-profile` | 命名空间名称/取值，结构校验 + 扩展校验 |
| 转换器 | L1 | `@openstatera/converter` | OSCAL 目录 → CISO Assistant 库 YAML |
| L0 适配器 | L1 | `@openstatera/l0-adapter` | CISO Assistant 的 REST 客户端（主机白名单，仅 https） |
| 只读 MCP | L1 | `@openstatera/mcp-readonly` | 智能体按法域/角色/义务查询要求 |
| 社区内容包 | L1 | `community/packs/` | 欧盟《人工智能法》基础义务（免费） |
| 内容包管理器 | L1 | `@openstatera/pack-manager` | 校验签名内容包（服务商订阅内容包可选许可证密钥）、导入 |
| 证据导入 | L1 | `@openstatera/evidence-import` | 任何工具的测试结果 -> OSCAL 评估结果，并记入审计日志 |
| 治理 Hub + MCP 代理 | L1 | `@openstatera/gateway` | AI 清单、授权、审批、委托、智能体工具调用的强制执行、审计日志 |
| CISO Assistant | L0 | 上游项目 | GRC 核心：框架、评估、证据、界面 |

## 边界
- 只使用独立进程。OpenStatera 绝不导入 L0 代码（`npm run check:boundaries`）。企业的商业模块是独立程序，只使用开放接口。
- 智能体的写操作一律经过Hub 的审批（L1）——或由人工在 L0 界面中完成。
- 任何组件都不访问互联网。L0 及所有镜像均来自自建镜像仓库。

## 智能体互操作（AAIF 协议）
- **集成标准**：智能体和 MCP 服务器的登记、身份与规则——[agent-integration.cn.md](agent-integration.cn.md)。
- **MCP**：两个服务器都实现了 MCP（基于 stdio 的 JSON-RPC，协议版本 2025-06-18），不依赖 SDK。
- **A2A**：计划中——提供一个 A2A 智能体卡片，开放 `find_controls` / `get_control`，使其他智能体能以智能体对智能体的方式提出合规问题。
- **AGENTS.md**：面向编程智能体的仓库规则。
- **agentgateway**：互为补充（流量调度）；OpenStatera 提供规则和证据。
协议仅作为规范使用——运行时不依赖任何基金会或厂商的服务。

## 外部智能体协议（设计上与协议无关）
OpenStatera 不绑定任何单一的智能体协议。网关使用一个中立的事件模型；每个协议通过一个小型、独立的适配器接入，仅在有实际需求时才添加。核心中不包含任何协议代码。

| 协议 | 用途 | 在 OpenStatera 中的状态 |
|---|---|---|
| MCP | 智能体调用服务器上的工具 | 已实现（只读服务器、网关） |
| A2A | 智能体之间对话 | 计划中（智能体卡片，L1） |
| Personal Agent Protocol（Poppy，个人智能体协议） | 个人智能体代表用户登录企业服务并执行操作；授权范围、签名审批 | 已纳入考虑——按其设计预留，有需求时再做适配器 |
| ANP（智能体网络协议） | 开放的智能体网络，去中心化身份 | 持续关注 |

**网关作为独立的中心（默认）。** 每个 MCP 服务器和每个智能体都在网关登记；该登记表即为 AI 清单。智能体（例如个人编排智能体、工作流自动化）通过网关接入，绝不直接调用彼此的工具：
- 授权管理者按智能体、服务器和工具授予权限范围，并设定到期日期；
- 在已授予的范围内，智能体可以执行操作，也可以对其他智能体的请求作出决定；
- 超出范围或不可撤销的操作，请求进入管理者审批队列；
- 未知的智能体、服务器或工具一律拒绝；
- 每一次授权、撤销和决定都写入审计日志；
- 智能体可以读取清单，但不能修改。
受治理的智能体绝不充当自身的执行检查点（职责分离）。

**中立的网关事件模型。** 网关看到的每个智能体操作都带有：
- `reversible`——该操作能否撤销？
- `touches-personal-data`——是否读取或修改个人数据？
- `approval-evidence`——由谁、何时、以何种方式批准（审批队列中的人工签核，或由外部协议传递的签名审批）。

策略依据这些字段而不是协议细节作出决定。不可撤销的操作和涉及个人数据的操作默认进入审批队列。审批记录作为审计证据（OSCAL Assessment Results，参见命名空间名称 `agent-proposal-id` 以及预留名称 `approval-attestation`）。

**适配器规则：** 独立进程，仅依据已公开的规范，采用与 Apache-2.0 兼容的开源许可，运行时不调用任何厂商或基金会的服务，可移除且无需改动核心。

## 路线图
1. 上手测试：L0 离线运行 + 对照 Omnibus 检查《人工智能法》库（`boarding/`）。
2. 中国标识内容包（GB 45438-2025）——第一个开放的亚洲内容包，同时是命名空间 v0.1。
3. 证据导入接口——**v0.1 已可用**（`openstatera-evidence`，docs/evidence-import.cn.md）：任何测试工具的结果都可作为清单中某个系统的 OSCAL 评估结果导入；每个工具一个适配器文件，首个适配器为 AI Verify Moonshot；其他工具使用中立格式 `openstatera-evidence/v1`。
4. 新加坡内容包（IMDA 智能体 AI 治理框架、MAS 人工智能风险管理指引），与欧盟和中国内容包建立映射。
5. 导出 OSCAL Mapping（对照映射），在 CI 中按官方模式校验。
6. 文档生成器（附件 IV、基本权利影响评估、标识检查）——开放。
7. A2A 智能体卡片——L1。
8. 其他协议适配器（例如 Personal Agent Protocol、ANP）——仅在有具体需求时开发。

## Hub 代理（执行点）

`openstatera-hub-proxy` 是受治理智能体唯一配置的 MCP 服务器。它自行启动真实的 MCP 服务器（stdio 子进程，由管理者在代理配置中列出），因此无需发现服务、不开放端口；只要智能体客户端中没有直接的服务器条目，就无法绕过治理。

- 仅提供清单中已登记的工具（`<server>__<tool>`）；与真实服务器的差异记录为漂移（drift）。
- 每次调用都经过 Hub 的决策规则。允许的调用只转发一次；排队或委托的调用在批准前**不执行**，批准后由智能体调用 `governance__execute`（一次性，批准有效期 24 小时）。
- 智能体一旦读取了不可信内容，其操作由管理者决定：[untrusted-content.cn.md](untrusted-content.cn.md)。
- 拒绝服务器发起的请求（sampling、roots）。
- 示例：`deploy/examples/hub-proxy.example.json`、`deploy/examples/agent-client.example.json`。
- 传输方式：stdio 和 Streamable HTTP（智能体使用令牌，上游服务器通过 URL 访问）。使用 stdio 时代理以配置文件确定智能体身份，请用操作系统权限保护该文件。
