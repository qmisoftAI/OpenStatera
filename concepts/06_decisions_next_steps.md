# 06 – Decisions and next steps

## Decision log
| Date | Decision |
|---|---|
| 2026-12-01 | Product name **OpenStatera** (working name; trademark check pending) |
| 2026-12-01 | Lean architecture: Openlane as UI/system of record, AI Act controls as data, thin MCP gateway for Chen |
| 2026-12-01 | Clean-room: no VerifyWise code/content; integration only via documented API with commercial license |
| 2026-12-01 | No certification for now; trust approach = CRA basics + trust page + pen test later + own ISO 27001 controls in Openlane |
| 2026-12-01 | Sovereign runtime: no US tools/cloud services as runtime dependency → Openlane dropped, CISO Assistant (FR) preferred base; Ollama to be replaced or allowed only under Tier B |
| 2026-12-01 | Open for Asian/Chinese requirements: jurisdiction packs (CN, KR, VN, JP, SG) as data on one control set |
| 2026-12-01 | Layer model: L0 CISO Assistant (AGPL, upstream) · L1 OpenStatera Community (AGPL, own code) · L2 OpenStatera Enterprise (commercial, separate services via API) – see 09 |
| 2026-12-01 | Repository v0.1 created: L1 packages (oscal-profile, converter, l0-adapter, mcp-readonly, EU AI Act basic pack), L2 packages (pack-manager, gateway), docs, deploy overlay, licence files (AGPL / FCL / drafts for commercial licence, content EULA, CLA) |
| 2026-12-01 | AAIF fit: MCP implemented without SDK, A2A agent card planned, AGENTS.md added; protocols used as specifications only |
| 2026-12-01 | Documentation bilingual: Simplified Chinese translations as `*.cn.<ext>` next to each English file; English is the reference; licence texts (LICENSE, enterprise/LICENSE) stay English only |
| 2026-12-01 | Order: own use → one pilot client (KI-Beratung.st) → certification decision driven by that client |

## Next steps
1. [ ] Day-1 spike: self-host CISO Assistant (no US runtime deps, own registry mirror), check EU AI Act framework vs Omnibus 2026/1744, test adding a framework library and API access
1b. [ ] Decide Tier B policy (US-origin OSS like Angular/Node.js/Ollama allowed if vendored, no phone-home?)
1c. [ ] First Asian pack: China labelling measures + GB 45438-2025 (official text from openstd.samr.gov.cn)
2. [ ] Load ISO 27001 Annex A in Openlane; mark solo-N/A controls with justification
3. [ ] SBOM generation in build pipeline
4. [ ] Vulnerability-handling policy (1 page)
5. [ ] security.txt
6. [ ] Update/support policy
7. [ ] AI Act control catalogue from EUR-Lex (with provenance)
8. [ ] Crosswalk AI Act ↔ ISO 42001 IDs ↔ EN 18286 (buy EN 18286)
9. [ ] MCP gateway for Chen (scopes, audit log, approvals)
10. [ ] Inventory: register Chen, qmMessenger, ClaudeMCP
11. [ ] Trust page (only after 1–6 are real)
12. [ ] Pen test when first pilot client is close
13. [ ] Trademark check "OpenStatera" (EUIPO)
14. [x] Own licence: L1 AGPL-3.0 + commercial (dual); L2 Fair Core License (proposal, decide before first release); own CLA required
15. [ ] Write own CLA before accepting outside contributions
16. [ ] Contact intuitem about partnership / overlap with Pro

## Open questions
- Does CISO Assistant's AI Act library reflect the 2026 Omnibus? (spike)
- Tier B: are US-origin open-source components acceptable when self-hosted?
- Which own systems could become high-risk (client HR/education use cases)?
- Is VerifyWise needed at all, or is Openlane + OpenStatera enough?

## Sources
- Openlane: https://github.com/theopenlane/core
- VerifyWise license: https://github.com/verifywise-ai/verifywise (LICENSE.md, VCEL 1.0)
- VerifyWise ToS / about page: https://verifywise.ai
- AI Omnibus: Regulation (EU) 2026/1744 (OJ 24 July 2026)
- EN 18286 harmonised standard: Commission Implementing Decision (EU) 2026/2274
- AI Act standardisation: https://digital-strategy.ec.europa.eu/en/policies/ai-act-standardisation
- Cost figures: Drata, Scrut, Bright Defense, Secjur, Factorial (2026 articles)
