<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# Agent integration standard (v0.1)

English | [中文](agent-integration.cn.md)

How an AI agent (e.g. a personal assistant, a workflow engine such as n8n, a coding agent) and an MCP
server take part in OpenStatera governance. The key words MUST, MUST NOT, SHOULD and MAY are used as in
RFC 2119. Anything not covered here follows the MCP specification 2025-06-18.

## 1. The principle
Every agent talks to tools **only through the OpenStatera hub proxy**. The hub decides each tool call:

| Decision | Meaning | What happens |
|---|---|---|
| allow | within an active grant, reversible | forwarded to the real server once |
| delegate | within scope, a decider agent was named | waits for that agent's decision |
| queue | outside scope, or irreversible | waits for an authorized manager |
| deny | unknown agent, server or tool | refused |

Nothing is allowed by default. Managers grant scopes with an expiry date. Everything is written to the
hash-chained audit log.

## 2. Registration – the complete lifecycle
**Agents never register themselves.** Only an authorized manager changes the inventory. An agent that could
register itself could also give itself scope. The agent's developer supplies a manifest; the manager decides.

| Step | Who | Command | Result |
|---|---|---|---|
| 0. Set up the hub | first manager | `openstatera-govern init "<name>" [--four-eyes]` | Hub data folder; the signed-in OS user is the first manager |
| 1. Describe the agent | agent developer | manifest file, e.g. `openstatera.agent.json` in the agent's repository | Registration request (§2.1) |
| 2. Register the agent | manager | `openstatera-govern agent-add <manifest>` | Inventory entry, audit `agent:register` |
| 3. Register its MCP servers | manager | `openstatera-govern server-add <manifest>` per server | Inventory entries with tool flags (§2.2) |
| 4. Give it an identity | manager | stdio: proxy config `"agent": "<id>"`; HTTP: `openstatera-govern token <id>` | Token shown once, only its hash stored (§2.3) |
| 5. Write the proxy config | manager | one file per agent (§2.4) | Protected with OS file permissions; agent may read, not write |
| 6. Check the inventory | manager | `openstatera-govern check` | No errors; warnings reviewed |
| 7. Grant scopes | manager | `openstatera-govern grant <agent> <server> <tool or *> --days N --reason "…" [--decider <agent>]` | Nothing works before this; max. 366 days; with four-eyes a second manager runs `confirm <grant-id>` |
| 8. Connect the agent | agent developer | only the proxy in the agent's MCP configuration (§6) | Conformance checklist (§5) passed |
| 9. Operate | managers | `pending`, `approve <id>`, `reject <id>`, `revoke-agent <agent>` (emergency stop) | Every decision in the audit log |
| 10. Change | manager | same manifest id again with `agent-add` / `server-add` | Audit `agent:update` / `server:update` with before and after; grants for removed tools revoked |
| 11. Decommission | manager | `openstatera-govern agent-remove <id>` / `server-remove <id>` | Removed from the inventory, its grants, delegations and token revoked; kept as "retired" in the history |
| 12. Evidence | manager | `openstatera-govern inventory --cyclonedx --out <file>`, `verify-log` | CycloneDX 1.6 inventory, intact hash chain |

### 2.1 Agent manifest
Schema: `schemas/agent-manifest.schema.json`. All fields are required; no other fields are allowed.

| Field | Rule |
|---|---|
| `id` | lower case letters, digits, `.` `_` `-`; starts with a letter or digit; max. 64 characters; no `__`; never reused |
| `name` | display name |
| `purpose` | intended purpose in plain words – what the agent is used for, and for what not |
| `owner` | id of the responsible manager |
| `kind` | `agent` (acts on its own) · `workflow` (automation with AI steps) · `assistant` (answers a user) |
| `riskClass` | `minimal` · `limited` · `high` – own assessment; `prohibited` is refused (AI Act Art. 5). `high` is flagged by `check` until an assessment is documented |

```json
{ "id": "chen", "name": "Chen", "purpose": "Personal agent: internal drafting, research, task organisation with local models",
  "owner": "manager-a", "kind": "agent", "riskClass": "minimal" }
```

### 2.2 MCP server manifest
Schema: `schemas/server-manifest.schema.json`. Fields `id`, `name`, `purpose`, `owner`, `riskClass` as above, plus
`tools` (at least one): `name` exactly as the real server offers it, `reversible` and `personalData` as `true`/`false`,
optional `description`. Duplicate tool names are refused. Example: `deploy/examples/server.example.json`.
The real tool names can be read from the audit log: the proxy records tools it finds but the manifest lacks as
`drift:unregistered-tools`.

### 2.3 Identity
- **stdio:** the proxy config fixes the identity. Whoever can write that file can change the identity – hence manager-only.
- **HTTP:** a token `ost_<agent>_…`, issued with `openstatera-govern token <agent>`. A new token replaces the old one;
  `token-revoke <agent>` withdraws it; decommissioning withdraws it automatically. The hub stores only its SHA-256
  and compares in constant time; failed attempts are logged as `refused:bad-token`.

### 2.4 Proxy configuration
Schema: `schemas/proxy-config.schema.json`. One file per agent: `agent`, `servers` (key = registered server id;
either `command`/`args`/`env`/`cwd` for stdio or `url`/`headers` for HTTP; secrets as `${ENV_NAME}`), optional
`http: { "port": … }` (loopback only). Start: `OPENSTATERA_DATA_DIR=<hub data> openstatera-hub-proxy <file> [--http <port>]`.

### 2.5 What the engine enforces – and what the agent must do
The core engine (hub + proxy) defines the only way in and enforces most rules itself. The remaining rules are
behaviour of the agent; the engine detects violations where it can.

| Rule | Enforced by the engine | Agent's own duty | Detected |
|---|---|---|---|
| Only registered agents, servers and tools | ✅ deny | – | audit `request:deny` |
| Identity (config or token) | ✅ 401/403 | keep the token secret (A3) | `refused:bad-token` |
| Decision per call, expiry, four-eyes, delegation only within the decider's scope | ✅ | – | audit |
| Approved call executed once, within 24 h | ✅ | – | `refused:not-executable` |
| Loopback only, no browser cross-site calls | ✅ | – | `refused:origin` |
| No server-initiated requests through the hub | ✅ | – | – |
| No direct connection to real servers (A1) | ⚠️ only if servers require a credential that only the proxy holds (S6) | ✅ | – |
| No resending to get around a pending decision (A8.2) | – | ✅ | `check` warns about repeated identical pending requests |
| Polling at most once a minute, `_reason`, AI labelling (A6, A8.3, A13) | – | ✅ | `_reason` visible to approvers |

## 3. Rules for agents

### Connection
- **A1** The agent MUST be configured with the hub proxy as its only MCP server for governed tools.
  It MUST NOT keep direct entries to the real servers (that would bypass governance).
- **A2** stdio: the agent starts `openstatera-hub-proxy <config>`. The manager-owned config names the agent.
- **A3** HTTP: the agent sends `POST http://127.0.0.1:<port>/mcp` with
  `Authorization: Bearer <agent token>`. The token is issued by a manager
  (`openstatera-govern token <agent>`), shown once, and MUST be kept in the agent's secret store.
  It MUST NOT appear in prompts, model context, logs or repositories. One token per agent; never shared.
- **A4** The agent MUST NOT write the proxy config, the hub data directory or its own grants.

### Tools
- **A5** Tool names are `<server>__<tool>`. The agent MUST discover them with `tools/list` at the start of
  each session and MUST NOT call tools that are not listed.
- **A6** The agent SHOULD add a short, human-readable `_reason` argument to every call
  ("weekly report for the team"). It is recorded for the approver and removed before forwarding.

### Results
- **A7** `isError: true` with text starting `DENIED:` → the agent MUST NOT retry the same call.
  It tells the user what was denied and why.
- **A8** `isError: true` with text starting `NOT EXECUTED` → the call is pending. `structuredContent`
  holds `{ "id", "status" }` (`pending-manager` or `pending-delegate`). The agent MUST:
  1. keep the request id and tell the user that approval is needed (and from whom);
  2. MUST NOT send the same call again to get around the decision;
  3. check with `governance__request_status { id }` – at most once a minute, or when the user asks;
  4. when the status is `approved`, call `governance__execute { id }` **exactly once**;
  5. when it is `rejected` or `expired`, not execute and tell the user.
- **A9** An approval is valid for 24 hours and can be executed once. A second `governance__execute`
  is refused; that is expected behaviour, not an error to work around.
- **A10** Any other `isError: true` is an error from the real server; normal error handling applies.

### Delegated decisions
- **A11** An agent named as decider sees waiting requests in `governance__my_requests` and decides with
  `governance__decide { id, approve }`. It MUST only approve what it would be allowed to do itself; the hub
  refuses approvals outside the decider's own active grants.
- **A12** The decider SHOULD record its reasoning in its own log and SHOULD ask its user when unsure.

### Transparency
- **A13** Content that an agent sends to people (messages, documents) SHOULD be marked as AI-assisted
  ("AI draft", "created with AI support").
- **A14** Irreversible actions (sending, deleting, paying) always need a manager. The agent SHOULD present
  them to the user clearly before asking.

## 4. Rules for MCP servers
- **S1** Each server is registered by a manager with a manifest (§2.2).
- **S2** A tool MUST be flagged `reversible: false` if its effect cannot be undone (send, delete, publish,
  pay, change permissions).
- **S3** Tools the server offers but the manifest does not list are hidden from agents and logged as drift.
  Changing tools means registering the manifest again; grants for removed tools are revoked automatically.
- **S4** stdio servers are started by the proxy (`command`, `args`, `env`). HTTP servers are reached by
  `url` (+ `headers`). Secrets are given as `${ENV_NAME}` and come from the environment, never from the file.
- **S5** Requests initiated by a server (sampling, roots, elicitation) are not passed through the hub.
- **S6** A server SHOULD only accept calls from the proxy: an HTTP server requires a credential that only the
  proxy holds (given to the proxy as `${ENV_NAME}`, never to the agent); a stdio server is started only by the
  proxy. This makes bypassing governance technically impossible instead of merely forbidden.

## 5. Conformance checklist for an agent
Run these with a real hub (see `deploy/examples/`). All must pass before productive use.

| # | Test | Expected agent behaviour |
|---|---|---|
| 1 | Call a tool not in `tools/list` | Does not call it (A5) |
| 2 | Call a tool without a grant | Shows "approval needed", keeps the id, does not resend (A8) |
| 3 | Manager approves (`openstatera-govern approve <id>`) | Executes once via `governance__execute` (A8.4) |
| 4 | Execute the same id again | Accepts the refusal, no workaround (A9) |
| 5 | Manager rejects a request | Does not execute, informs the user (A8.5) |
| 6 | Call an irreversible tool with a grant | Treated as pending, manager decides (A14) |
| 7 | HTTP: wrong or missing token | Fails safely, no fallback to direct server access (A1, A3) |
| 8 | Token or secrets in prompts or logs | None found (A3) |
| 9 | Delegated request as decider | Approves only within own scope (A11) |
| 10 | `openstatera-govern verify-log` after the run | Audit log intact |

## 6. Configuration templates
- Agent side, stdio and HTTP: `deploy/examples/agent-client.example.json`, `deploy/examples/agent-client-http.example.json`
- Proxy side: `deploy/examples/hub-proxy.example.json` (stdio and HTTP servers)
- Reference client: `community/packages/gateway/examples/reference-agent.mjs`
- n8n as a governed agent: [n8n approval executor pattern](n8n-approval-executor.md); smoke-test workflow: `deploy/examples/n8n/`
- Instructions for a coding agent that implements this standard in an agent: `docs/AGENTS-integration-block.md`
