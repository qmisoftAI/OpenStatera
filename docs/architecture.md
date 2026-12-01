# Architecture

English | [中文](architecture.cn.md)

```
                 Agents (Chen, client agents, A2A peers)              Humans
                        │ MCP                                           │ UI / CLI
        ┌───────────────┴───────────────┐                               │
        ▼                               ▼                               │
 L1 openstatera-mcp (read-only)   L2 openstatera-gateway  ◄── openstatera-approve
 OSCAL catalogs, local files      policy · approval queue · hash-chained audit log
        │                               │ REST (only after approval for writes)
        │                               ▼
        │                    L0 CISO Assistant (AGPL, intuitem, unmodified)
        │                               ▲ REST upload
 L1 openstatera-convert ── library YAML ┤
 (OSCAL → CISO library)                 │
                         L2 openstatera-pack (verify signature + offline licence, import)
                                        ▲
                         signed content packs (L2 content, separate distribution)
```

## Components
| Component | Layer | Package | Purpose |
|---|---|---|---|
| OSCAL profile | L1 | `@openstatera/oscal-profile` | Namespace names/values, structural + profile validation |
| Converter | L1 | `@openstatera/converter` | OSCAL catalog → CISO Assistant library YAML |
| L0 adapter | L1 | `@openstatera/l0-adapter` | REST client to CISO Assistant (host allowlist, https only) |
| Read-only MCP | L1 | `@openstatera/mcp-readonly` | Agents query requirements by jurisdiction/role/obligation |
| Community pack | L1 | `community/packs/` | EU AI Act basic obligations (free) |
| Pack manager | L2 | `@openstatera-enterprise/pack-manager` | Signed packs, offline licence keys, import |
| Agent gateway | L2 | `@openstatera-enterprise/gateway` | Per-agent policy, approval queue, audit evidence |
| CISO Assistant | L0 | upstream | GRC core: frameworks, assessments, evidence, UI |

## Boundaries
- Separate processes only. L1/L2 never import L0 code; L2 never imports L1 code
  (`npm run check:boundaries`).
- Writes by agents always go through the approval queue (L2) – or are done by humans in L0's UI.
- No component calls the internet. L0 and all images come from your own registry.

## Agentic interoperability (AAIF protocols)
- **MCP**: both servers implement MCP (JSON-RPC over stdio, protocol 2025-06-18), without SDK dependency.
- **A2A**: planned – an A2A agent card exposing `find_controls` / `get_control` so other agents
  can ask compliance questions agent-to-agent.
- **AGENTS.md**: repository rules for coding agents.
- **agentgateway**: complementary (traffic mediation); OpenStatera supplies rules and evidence.
Protocols are used as specifications – no runtime dependency on any foundation or vendor service.

## Roadmap
1. Boarding spike: L0 offline + AI Act library vs. Omnibus (`boarding/`).
2. China labelling pack (GB 45438-2025) – first L2 content, v0.1 of the namespace.
3. OSCAL Mapping export (crosswalks) and official-schema validation in CI.
4. Document generators (Annex IV, FRIA, labelling checks) – L2.
5. A2A agent card – L1.
