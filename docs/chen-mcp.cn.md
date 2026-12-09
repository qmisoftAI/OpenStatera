<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# 连接 Chen（或任何 MCP 智能体）

[English](chen-mcp.md) | 中文

所有智能体都通过 Hub 代理连接，具体见 **[智能体集成标准](agent-integration.cn.md)**（登记、身份、规则、一致性检查表）。

## 快速开始（HTTP）
1. 管理者：登记智能体及其服务器，编写代理配置，签发令牌，授予范围（标准 §2；示例见 `deploy/examples/`）。
2. 管理者：启动代理
   `OPENSTATERA_DATA_DIR=<Hub 数据> openstatera-hub-proxy <智能体>.proxy.json --http 18700`
3. 智能体：只有一个 MCP 条目，见 `deploy/examples/agent-client-http.example.json`，令牌来自环境变量。
4. 智能体开发者：把 `docs/AGENTS-integration-block.md` 加入智能体的 `AGENTS.md`；以
   `community/packages/gateway/examples/reference-agent.mjs` 为参考；通过检查表（标准 §5）。

用 stdio 代替 HTTP：`deploy/examples/agent-client.example.json`。

## 只读目录访问
`community/packages/mcp-readonly` 回答有关规则目录的问题（`list_catalogs`、`find_controls`、`get_control`）。
像其他服务器一样登记，并通过代理访问。

## CISO Assistant 自带的 MCP 服务器
见 `boarding/05_chen_direct_on_L0.md`——作为服务器登记并通过代理访问，而不是直连。
