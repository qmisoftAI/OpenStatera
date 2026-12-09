<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# Connecting Chen (or any MCP agent)

English | [中文](chen-mcp.cn.md)

Every agent connects through the hub proxy, as defined in the
**[agent integration standard](agent-integration.md)** (registration, identity, rules, conformance checklist).

## Quick start (HTTP)
1. Manager: register the agent and its servers, write its proxy config, issue a token, grant scopes
   (standard §2; examples in `deploy/examples/`).
2. Manager: start the proxy
   `OPENSTATERA_DATA_DIR=<hub data> openstatera-hub-proxy <agent>.proxy.json --http 18700`
3. Agent: one MCP entry, `deploy/examples/agent-client-http.example.json`, token from the environment.
4. Agent developer: add `docs/AGENTS-integration-block.md` to the agent's `AGENTS.md`; use
   `community/packages/gateway/examples/reference-agent.mjs` as reference; pass the checklist (standard §5).

stdio instead of HTTP: `deploy/examples/agent-client.example.json`.

## Read-only catalogue access
`community/packages/mcp-readonly` answers questions about the rule catalogues (`list_catalogs`, `find_controls`,
`get_control`). Register it as an MCP server like any other and reach it through the proxy.

## CISO Assistant's own MCP server
See `boarding/05_chen_direct_on_L0.md` – registered as a server and reached through the proxy, not directly.
