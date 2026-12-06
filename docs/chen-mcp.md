<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# Connecting Chen (or any MCP agent)

English | [中文](chen-mcp.cn.md)

## Read-only (L1, free)
```json
{ "mcpServers": { "openstatera": {
    "command": "node", "args": ["community/packages/mcp-readonly/dist/src/main.js"],
    "env": { "OPENSTATERA_CATALOG_DIR": "community/packs" } } } }
```
Tools: `list_catalogs`, `find_controls`, `get_control`.

## Gateway with approvals (L2)
```json
{ "mcpServers": { "openstatera-gateway": {
    "command": "node", "args": ["enterprise/packages/gateway/dist/src/main.js"],
    "env": { "OPENSTATERA_AGENT": "chen", "OPENSTATERA_POLICY_FILE": "deploy/policy.example.json",
             "OPENSTATERA_L0_URL": "https://ciso.local:8443", "OPENSTATERA_L0_TOKEN": "<PAT of user chen>",
             "OPENSTATERA_DATA_DIR": "./data" } } } }
```
Approve: `openstatera-approve list` · `openstatera-approve approve <id>` · `openstatera-approve verify-log`.

## Directly on L0
CISO Assistant ships its own MCP server – see `boarding/05_chen_direct_on_L0.md`.
