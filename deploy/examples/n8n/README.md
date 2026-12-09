# n8n examples

| File | Use |
|---|---|
| `openstatera-smoke-test.workflow.json` | Separate n8n workflow: an MCP Server Trigger with one harmless tool `openstatera_smoke_echo` (echo + timestamp, no side effects). Target of the smoke test. |
| `n8n-smoke-mcp.server.json` | Server manifest for it: `openstatera-govern server-add n8n-smoke-mcp.server.json` (set `owner` to your manager id). |

## Set up the smoke-test workflow
1. n8n (version with Streamable HTTP, 1.99 or later): Workflows → Import from File → `openstatera-smoke-test.workflow.json`.
2. In the node "OpenStatera smoke MCP": create a **Bearer Auth** credential with a long random token.
3. Activate the workflow. Production URL: `http://127.0.0.1:5678/mcp/openstatera-smoke`.
4. Proxy config of the agent: add
   `"n8n-smoke-mcp": { "url": "http://127.0.0.1:5678/mcp/openstatera-smoke", "headers": { "Authorization": "Bearer ${N8N_SMOKE_TOKEN}" } }`
   and set `N8N_SMOKE_TOKEN` only in the proxy's environment (rule S6).
5. Register the server, grant nothing yet – the smoke test checks that the call is queued first.

If your n8n version names the tool differently, the proxy writes the real name to the audit log as
`drift:unregistered-tools`; adjust the manifest.
