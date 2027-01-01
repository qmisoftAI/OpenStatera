<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# Architecture

English | [中文](architecture.cn.md)

```
                 Agents (Chen, client agents, A2A peers)              Humans
                        │ MCP                                           │ UI / CLI
        ┌───────────────┴───────────────┐                               │
        ▼                               ▼                               │
 L1 openstatera-mcp (read-only)   L1 openstatera-hub-proxy ◄── openstatera-govern
 OSCAL catalogs, local files      inventory · grants · approvals · hash-chained audit log
        │                               │ REST (only after approval for writes)
        │                               ▼
        │                    L0 CISO Assistant (AGPL, intuitem, unmodified)
        │                               ▲ REST upload
 L1 openstatera-convert ── library YAML ┤
 (OSCAL → CISO library)                 │
                         L1 openstatera-pack (verify signature, import)
                                        ▲
                         signed content packs (separate distribution)
```

## Components
| Component | Layer | Package | Purpose |
|---|---|---|---|
| OSCAL profile | L1 | `@openstatera/oscal-profile` | Namespace names/values, structural + profile validation |
| Converter | L1 | `@openstatera/converter` | OSCAL catalog → CISO Assistant library YAML |
| L0 adapter | L1 | `@openstatera/l0-adapter` | REST client to CISO Assistant (host allowlist, https only) |
| Read-only MCP | L1 | `@openstatera/mcp-readonly` | Agents query requirements by jurisdiction/role/obligation |
| Community pack | L1 | `community/packs/` | EU AI Act basic obligations (free) |
| Pack manager | L1 | `@openstatera/pack-manager` | Verifies signed packs (optional licence key for subscription packs of providers), import |
| Evidence import | L1 | `@openstatera/evidence-import` | Test results of any tool -> OSCAL Assessment Results, recorded in the audit log |
| Governance hub + MCP proxy | L1 | `@openstatera/gateway` | AI inventory, grants, approvals, delegation, enforcement of agent tool calls, audit log |
| CISO Assistant | L0 | upstream | GRC core: frameworks, assessments, evidence, UI |

## Boundaries
- Separate processes only. OpenStatera never imports L0 code (`npm run check:boundaries`).
  Commercial modules of companies are separate programs that use only the open interfaces.
- Writes by agents always go through the hub's approvals (L1) – or are done by humans in L0's UI.
- No component calls the internet. L0 and all images come from your own registry.

## Agentic interoperability (AAIF protocols)
- **Integration standard**: registration, identity and rules for agents and MCP servers – [agent-integration.md](agent-integration.md).
- **MCP**: both servers implement MCP (JSON-RPC over stdio, protocol 2025-06-18), without SDK dependency.
- **A2A**: planned – an A2A agent card exposing `find_controls` / `get_control` so other agents
  can ask compliance questions agent-to-agent.
- **AGENTS.md**: repository rules for coding agents.
- **agentgateway**: complementary (traffic mediation); OpenStatera supplies rules and evidence.
Protocols are used as specifications – no runtime dependency on any foundation or vendor service.

## External agent protocols (protocol-neutral by design)
OpenStatera does not bind itself to one agent protocol. The gateway works with a neutral
event model; each protocol is connected through a small, separate adapter, added when there is
real demand. No protocol code is part of the core.

| Protocol | Purpose | Status in OpenStatera |
|---|---|---|
| MCP | Agent calls tools on a server | Implemented (read-only server, gateway) |
| A2A | Agent talks to agent | Planned (agent card, L1) |
| Personal Agent Protocol (Poppy) | A person's agent signs in and acts at a company; scopes, signed approvals | Considered – design-for, adapter on demand |
| ANP (Agent Network Protocol) | Open agent network, decentralised identity | Watched |

**Gateway as independent hub (default).** Every MCP server and every agent is registered at the
gateway; this registry is the AI inventory. Agents (e.g. a personal orchestrator agent, workflow
automation) connect through the gateway, never directly to each other's tools:
- authorized managers grant scopes per agent, server and tool, with an expiry date;
- within a granted scope an agent may act – and may decide on requests of other agents;
- outside its scope, or for irreversible actions, the request goes to the manager approval queue;
- unknown agents, servers or tools are denied;
- every grant, revocation and decision is written to the audit log;
- agents can read the inventory, but cannot change it.
The governed agents are never the enforcement point for themselves (separation of duties).

**Neutral gateway event model.** Every agent action the gateway sees carries:
- `reversible` – can the action be undone?
- `touches-personal-data` – does it read or change personal data?
- `approval-evidence` – who approved it, when, and how (human sign-off in the queue, or a
  signed approval delivered by an external protocol).

Policies decide on these fields, not on protocol details. Irreversible actions and actions on
personal data go to the approval queue by default. Approvals become audit evidence
(OSCAL Assessment Results, see the namespace names `agent-proposal-id` and the reserved
`approval-attestation`).

**Rules for adapters:** separate process, published specification only, open licence compatible
compatible with Apache-2.0, no runtime call to any vendor or foundation service, removable without changing the core.

## Roadmap
1. Boarding spike: L0 offline + AI Act library vs. Omnibus (`boarding/`).
2. China labelling pack (GB 45438-2025) – first open Asian pack, v0.1 of the namespace.
3. Evidence import interface – **v0.1 available** (`openstatera-evidence`, docs/evidence-import.md): test results of
   any testing tool become OSCAL Assessment Results for a system in the inventory; one adapter file per tool, first adapter
   AI Verify Moonshot; neutral format `openstatera-evidence/v1` for all other tools.
4. Singapore pack (IMDA agentic AI framework, MAS AI risk management guidelines), mapped to the EU and China packs.
5. OSCAL Mapping export (crosswalks) and official-schema validation in CI.
6. Document generators (Annex IV, FRIA, labelling checks) – open.
7. A2A agent card – L1.
8. Further protocol adapters (e.g. Personal Agent Protocol, ANP) – only on concrete demand.

## Hub proxy (enforcement point)

`openstatera-hub-proxy` is the only MCP server a governed agent is configured with. It starts the real MCP servers itself (stdio subprocesses, listed by the manager in a proxy config), so there is no discovery, no open port and nothing for the agent to bypass as long as its client has no direct server entries.

- Offers `<server>__<tool>` only for tools registered in the inventory; differences to the real server are logged as drift.
- Every call goes through the hub's decision rule. Allowed calls are forwarded once; queued or delegated calls are **not executed** until approved, then the agent runs `governance__execute` (one shot, approval valid 24 h).
- Once an agent has read untrusted content, a manager decides its actions: [untrusted-content.md](untrusted-content.md).
- Server-initiated requests (sampling, roots) are refused.
- Examples: `deploy/examples/hub-proxy.example.json`, `deploy/examples/agent-client.example.json`.
- Transports: stdio and Streamable HTTP (agents with tokens, upstream servers by URL). With stdio the proxy takes the agent identity from its config file, so protect that file with OS permissions.
