<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# 接入 Chen（或任何 MCP 智能体）

[English](chen-mcp.md) | 中文

## 只读（L1，免费）
```json
{ "mcpServers": { "openstatera": {
    "command": "node", "args": ["community/packages/mcp-readonly/dist/src/main.js"],
    "env": { "OPENSTATERA_CATALOG_DIR": "community/packs" } } } }
```
工具：`list_catalogs`、`find_controls`、`get_control`。

## 带审批的网关（L2）
```json
{ "mcpServers": { "openstatera-gateway": {
    "command": "node", "args": ["enterprise/packages/gateway/dist/src/main.js"],
    "env": { "OPENSTATERA_AGENT": "chen", "OPENSTATERA_POLICY_FILE": "deploy/policy.example.json",
             "OPENSTATERA_L0_URL": "https://ciso.local:8443", "OPENSTATERA_L0_TOKEN": "<chen 用户的个人访问令牌>",
             "OPENSTATERA_DATA_DIR": "./data" } } } }
```
审批：`openstatera-approve list` · `openstatera-approve approve <id>` · `openstatera-approve verify-log`。

## 直接接入 L0
CISO Assistant 自带 MCP 服务器——见 `boarding/05_chen_direct_on_L0.md`。
