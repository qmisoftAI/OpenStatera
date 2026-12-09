# Examples – local governance with the hub

| File | Use |
|---|---|
| `agent.example.json` | `openstatera-govern agent-add agent.example.json` – one governed agent (inventory entry) |
| `server.example.json` | `openstatera-govern server-add server.example.json` – one MCP server with its tools; `reversible: false` = always needs a manager |
| `hub-proxy.example.json` | Proxy config for one agent: which real MCP servers the proxy starts. Owned by the manager. |
| `agent-client.example.json` | The agent's MCP client afterwards (stdio): only the hub proxy, no direct server entries |
| `n8n/` | Separate n8n smoke-test workflow (harmless MCP tool) and its server manifest |
| `agent-client-http.example.json` | The same for HTTP: proxy URL and the agent token from the environment |

Allowed values: `kind` agent | workflow | assistant; `riskClass` minimal | limited | high (prohibited practices cannot be registered).
Ids: lower case, digits, `.`, `_`, `-`, no `__`.

The full rules: `docs/agent-integration.md` (registration lifecycle, identity, agent and server rules, conformance checklist). JSON schemas: `schemas/agent-manifest.schema.json`, `schemas/server-manifest.schema.json`, `schemas/proxy-config.schema.json`.

Typical order: `init` → `agent-add` / `server-add` → `check` → `grant` → `token <agent>` (HTTP) → configure the agent with the proxy → `pending` / `approve` → `inventory --cyclonedx`.
Tool names must match the real server; the proxy logs differences as `drift:*` in the audit log.
