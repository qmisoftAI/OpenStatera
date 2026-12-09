<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# AGENTS.md block: integrate an agent with OpenStatera

Copy the block below into the `AGENTS.md` (or equivalent instruction file) of the agent you want to govern,
e.g. your personal agent's repository. A coding agent working in that repository then implements the
standard `docs/agent-integration.md` consistently.

````markdown
## OpenStatera governance (mandatory)

This agent uses tools ONLY through the OpenStatera hub proxy. Follow the OpenStatera agent integration
standard v0.1 (https://github.com/qmisoftAI/OpenStatera/blob/main/docs/agent-integration.md).

Connection
- One MCP connection for governed tools: the hub proxy.
  - HTTP: POST {OPENSTATERA_URL} (default http://127.0.0.1:18700/mcp), header `Authorization: Bearer {OPENSTATERA_TOKEN}`.
  - stdio: start `openstatera-hub-proxy <config>` (config path given by the manager).
- Never add direct entries to other MCP servers for governed tools. If the hub refuses (401/403) or is down,
  fail safely and tell the user – never fall back to direct access.
- Read OPENSTATERA_TOKEN from the secret store / environment only. Never put it into prompts, model context,
  logs, error messages or the repository.
- Never write the proxy config or the hub data folder.

Tools
- Call `tools/list` at the start of every session; only call tools listed there. Names are `<server>__<tool>`.
- Add `_reason` (one short sentence a human approver understands) to every tool call.

Results – implement exactly this
- Not an error → use the result.
- Error text starting `DENIED:` → do not retry; tell the user what was denied and why.
- Error text starting `NOT EXECUTED` → pending. Take `structuredContent.id` and `.status`;
  tell the user approval is needed (manager or delegated agent). Do NOT send the same call again.
  Check `governance__request_status {id}` at most once a minute or when the user asks.
  Status `approved` → call `governance__execute {id}` exactly once. `rejected`/`expired` → do not execute; tell the user.
- A second `governance__execute` for the same id is refused by design – do not work around it.
- Any other error → normal error handling of the real tool.

Delegated decisions (only if this agent is configured as a decider)
- `governance__my_requests` lists requests waiting for this agent; decide with `governance__decide {id, approve}`.
- Approve only what this agent itself is allowed to do; log the reason; ask the user when unsure.

Transparency
- Mark content sent to people as AI-assisted ("AI draft").
- Before irreversible actions (send, delete, pay) explain them to the user; they always need a manager.

Reference implementation: community/packages/gateway/examples/reference-agent.mjs (class GovernedClient).
Conformance: pass the checklist in section 5 of the standard before productive use.
````
