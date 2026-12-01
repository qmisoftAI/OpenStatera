# 05 – Chen attached directly to L0 (CISO Assistant)

Answer: **yes** – CISO Assistant ships its own MCP server (code in the
ciso-assistant-community repo, setup guide: intuitem.gitbook.io/ciso-assistant/integration/mcp-setup-guide).

## How
1. Create a **dedicated user "chen"** in CISO Assistant with a restricted role
   (start read-only / auditor-like; never admin).
2. Log in as "chen" → Settings → Personal Access Tokens → create token (e.g. 90 days).
3. Clone the repo, run the MCP server **locally as a subprocess of Chen (stdio)**;
   pass the CISO Assistant URL + token as environment variables.
4. Register it in Chen's MCP client config.
5. Test: list frameworks, read requirements, read risk register.

## Rules
- Use **intuitem's own MCP server** only. Do not use third-party wrappers with
  US model defaults or telemetry options (e.g. OpenAI agent mode, OpenTelemetry export).
- Token stored in Chen's local secret store, never in prompts/logs; rotate regularly.
- Permissions come from the "chen" user's role – that is the only scope control
  on L0. Keep it minimal.
- Human sign-off stays manual: Chen proposes in chat, you change status in the UI.
- L0's own audit log records actions under user "chen" – check it is enabled.

## Limits of L0-only (why L2 gateway exists later)
| Need | L0 only | With L2 gateway |
|---|---|---|
| Read inventory, controls, risks | yes | yes |
| Fine-grained scopes per tool | role-based only | per tool / per action |
| Agent writes with approval queue | no (direct writes or none) | yes |
| Several agents / clients / tenants | one token per user | central policy |
| Evidence of every agent call as compliance proof | app log only | full call log as evidence |
| China/Asia packs, generators | no | yes |

## Recommendation
Phase 1 (own use, test): Chen → L0 MCP, read-only user. Zero own code.
Add the L2 gateway when client data, agent write access or multiple agents come in.
