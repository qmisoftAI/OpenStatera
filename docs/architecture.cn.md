# 架构

[English](architecture.md) | 中文

```
            智能体（Chen、客户智能体、A2A 对端）                    人工
                        │ MCP                                           │ 界面 / 命令行
        ┌───────────────┴───────────────┐                               │
        ▼                               ▼                               │
 L1 openstatera-mcp（只读）       L2 openstatera-gateway  ◄── openstatera-approve
 OSCAL 目录，本地文件             策略 · 审批队列 · 哈希链审计日志
        │                               │ REST（写操作仅在批准后执行）
        │                               ▼
        │                    L0 CISO Assistant（AGPL，intuitem，未修改）
        │                               ▲ REST 上传
 L1 openstatera-convert ── 库 YAML ─────┤
 （OSCAL → CISO 库）                    │
                         L2 openstatera-pack（校验签名 + 离线许可证，导入）
                                        ▲
                         签名内容包（L2 内容，单独分发）
```

## 组件
| 组件 | 层 | 包 | 用途 |
|---|---|---|---|
| OSCAL 扩展 | L1 | `@openstatera/oscal-profile` | 命名空间名称/取值，结构校验 + 扩展校验 |
| 转换器 | L1 | `@openstatera/converter` | OSCAL 目录 → CISO Assistant 库 YAML |
| L0 适配器 | L1 | `@openstatera/l0-adapter` | CISO Assistant 的 REST 客户端（主机白名单，仅 https） |
| 只读 MCP | L1 | `@openstatera/mcp-readonly` | 智能体按法域/角色/义务查询要求 |
| 社区内容包 | L1 | `community/packs/` | 欧盟《人工智能法》基础义务（免费） |
| 内容包管理器 | L2 | `@openstatera-enterprise/pack-manager` | 签名内容包、离线许可证密钥、导入 |
| 智能体网关 | L2 | `@openstatera-enterprise/gateway` | 按智能体的策略、审批队列、审计证据 |
| CISO Assistant | L0 | 上游项目 | GRC 核心：框架、评估、证据、界面 |

## 边界
- 只使用独立进程。L1/L2 绝不导入 L0 代码；L2 绝不导入 L1 代码（`npm run check:boundaries`）。
- 智能体的写操作一律经过审批队列（L2）——或由人工在 L0 界面中完成。
- 任何组件都不访问互联网。L0 及所有镜像均来自自建镜像仓库。

## 智能体互操作（AAIF 协议）
- **MCP**：两个服务器都实现了 MCP（基于 stdio 的 JSON-RPC，协议版本 2025-06-18），不依赖 SDK。
- **A2A**：计划中——提供一个 A2A 智能体卡片，开放 `find_controls` / `get_control`，使其他智能体能以智能体对智能体的方式提出合规问题。
- **AGENTS.md**：面向编程智能体的仓库规则。
- **agentgateway**：互为补充（流量调度）；OpenStatera 提供规则和证据。
协议仅作为规范使用——运行时不依赖任何基金会或厂商的服务。

## 路线图
1. 上手测试：L0 离线运行 + 对照 Omnibus 检查《人工智能法》库（`boarding/`）。
2. 中国标识内容包（GB 45438-2025）——第一个 L2 内容，同时是命名空间 v0.1。
3. 导出 OSCAL Mapping（对照映射），在 CI 中按官方模式校验。
4. 文档生成器（附件 IV、基本权利影响评估、标识检查）——L2。
5. A2A 智能体卡片——L1。
