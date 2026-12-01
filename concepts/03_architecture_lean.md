# 03 – Architecture (lean version)

> **Update 2026-12-01:** under the no-US-runtime rule the GRC core changes from Openlane to **CISO Assistant** (France, AGPL-3.0, REST API). Read "Openlane" below as "GRC core". See `08_sovereignty_and_asia.md`.

```
 Chen ──MCP (scoped token / later OAuth 2.1)──► OpenStatera MCP gateway
                                                  │  audit log, approvals
                                                  ▼
                                   Openlane (self-hosted, GraphQL)
                         controls · evidence · risks · policies · tasks · questionnaires
                                                  ▲
                    OpenStatera content: AI Act controls (data), classification questionnaire,
                    crosswalk AI Act ↔ ISO 42001 ↔ EN 18286
 (optional, licensed)  VerifyWise via documented API only
```

## Components
1. **Openlane** – the only UI and system of record. No own UI in phase 1.
2. **AI Act framework as data** – controls written clean-room from EUR-Lex,
   imported into Openlane, mapped to ISO 42001 (IDs) and EN 18286.
3. **Classification questionnaire** in Openlane:
   - Art. 5 prohibited practices (incl. new Omnibus bans: non-consensual intimate
     imagery, CSAM)
   - Art. 6 + Annex I / Annex III (high-risk)
   - Art. 50 transparency
   - GPAI
   - role per system: provider / deployer / importer / distributor
4. **AI system inventory** – Chen, qmMessenger, ClaudeMCP, client systems.
   Register Chen itself (dogfooding).
5. **MCP gateway** (Node/TypeScript)
   - Chen scopes: `inventory:read`, `classification:propose`, `evidence:attach`
   - Openlane token held only by the gateway; no token passthrough to Chen
   - Chen proposes, a human signs off (classification, FRIA, incident reports)
   - every call logged and written to Openlane as evidence
   - start with a scoped API token; OAuth 2.1 + PKCE once others use it
6. **Local LLMs** (Ollama) for drafting – output is advisory only.

## Phases
| Phase | Content | Effort (solo) |
|---|---|---|
| 0 | Day-1 spike: Openlane API can create frameworks/controls/questionnaires? | 1 day |
| 1 | Self-host Openlane, load ISO 27001 Annex A, own controls | 2–3 days |
| 2 | AI Act controls as data + crosswalk + questionnaire | 1–2 weeks (content!) |
| 3 | Thin MCP server for Chen, audit log, approvals | 3–5 days |
| later | Annex IV generator, FRIA, incident workflow, own UI, VerifyWise connector | only if a high-risk system or a paying client needs it |

If the spike fails: small own module for AI Act controls (+1–2 weeks).

## Full version (only for a sellable product)
Own AI Act core with inventory, classification wizard, obligations engine
(role × risk class → articles → controls, dates stored as data), document
generators (Annex IV, FRIA Art. 27, logging Art. 12, post-market monitoring,
serious-incident clock Art. 73). Estimated ~12 weeks.

## Risks
- Openlane is young (no Helm charts yet) → keep everything behind an adapter.
- AI Act dates may change again → store dates as data, not code.
- Legal content quality is the bottleneck → human review of every control.

## Relation to existing work in this folder
`../AI compliance checker/` (ai-act-copilot v2–v5, Ollama RAG) and
`../Tools/AI_Governance_Requirements_Package_v1.0` contain earlier own work
(requirements, matrices, templates). Reuse own material; check that nothing in it
was derived from VerifyWise before importing it.
