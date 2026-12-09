<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# Pattern: n8n approval executor

How an n8n workflow that acts as a governed agent meets rule A8 of the
[agent integration standard](agent-integration.md) reliably: approved requests are executed **exactly once**,
by a small deterministic workflow – not by an AI agent that might retry, forget or improvise.

## The problem
An n8n AI Agent node calling tools through the hub proxy gets `NOT EXECUTED` for calls outside its scope or
for irreversible actions. The AI agent itself will not keep the request id, wait for the decision and execute
once later. Leaving that to the model is unreliable.

## The pattern: two workflows

```
Workflow 1 – "Agent" (AI)                       Workflow 2 – "Approval executor" (no AI)
┌───────────────────────────┐                    ┌──────────────────────────────────────────┐
│ Trigger                   │                    │ Schedule Trigger: every 1 minute          │
│ AI Agent                  │                    │ MCP Client: governance__my_requests       │
│  └ MCP Client Tool ──────►│ hub proxy :18701   │ Filter: status = approved, agent = n8n    │
│     (all tools)           │  allow → executed  │ Loop over items                           │
│                           │  queue → NOT EXEC. │  MCP Client: governance__execute {id}     │
│ IF result "NOT EXECUTED"  │                    │  IF ok → continue the business step       │
│  → notify the approver    │                    │  else  → notify the owner                 │
└───────────────────────────┘                    └──────────────────────────────────────────┘
          approver: manager (openstatera-govern approve <id>) or decider agent (e.g. Chen)
```

### Workflow 1 – the agent
- AI Agent node with an **MCP Client Tool** node: Server Transport **HTTP Streamable**, URL
  `http://127.0.0.1:18701/mcp`, authentication **Bearer** with the n8n agent token from n8n's credential store
  (with Header auth the value must be `Bearer <token>`). Tools to include: **All** – the proxy already limits
  them to registered and granted tools.
- Give the agent grants only for reversible tools it may use on its own; everything else is queued.
- When a tool result starts with `NOT EXECUTED`, notify the approver through a channel outside the governed
  tools (e.g. an n8n e-mail node to the manager) with the request id from the result. Do not call the tool again.

### Workflow 2 – the approval executor
1. **Schedule Trigger** every minute (rule A8.3: at most one check per minute).
2. **MCP Client** node (not the Tool variant), operation *Execute Tool*, same URL and credential, tool
   `governance__my_requests`.
3. **Filter**: `status = approved` and `agent = n8n` (requests that this agent asked for and that were approved).
4. **Loop** over the items: **MCP Client** → `governance__execute` with `{ "id": "{{ $json.id }}" }`.
5. **IF** the result is not an error → hand the result to the business step (e.g. a sub-workflow).
   Otherwise notify the owner. A refused second execution is expected and needs no retry (rule A9).
6. Workflow setting: no retries on the execute node – the hub guarantees exactly-once, retries add nothing.

## Why this is safe
- The hub executes each approval once and only within 24 hours; a duplicate run of the executor cannot
  execute twice.
- The executor contains no AI: it only carries out what a person (or the delegated decider within its own
  scope) approved.
- Every step – the queued call, the approval, the execution – is in the hash-chained audit log.

## Test it
`deploy/examples/n8n/openstatera-smoke-test.workflow.json` provides a harmless MCP tool. Point workflow 1 at it,
let a call be queued, approve it with `openstatera-govern approve <id>`, and watch workflow 2 execute it once.
