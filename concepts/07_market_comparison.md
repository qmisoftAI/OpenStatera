# 07 – Market comparison: comparable governance tools (as of 2026-12-01)

Sources: vendor pages, Gartner MQ coverage (via vendor/analyst blogs), G2/Capterra,
europeanpurpose.com, GitHub. Prices are list/start prices where published; most
vendors quote on request.

## Market structure
- Gartner published its first Magic Quadrant for AI Governance Platforms on
  16 June 2026 (13 vendors). Leaders: IBM watsonx.governance, ServiceNow AI
  Control Tower, Truyo. Visionaries: Credo AI, OneTrust, Monitaur, Airia.
  Challenger: Holistic AI. Modulos: Honorable Mention.
- Two layers: (1) policy / risk / compliance record (inventory, classification,
  controls, evidence) and (2) runtime enforcement (gateways, guardrails, shadow-AI
  discovery). OpenStatera is layer 1.

## A. Enterprise suites (US/UK, SaaS, quote-based)
| Tool | Strength | Notes for OpenStatera |
|---|---|---|
| Credo AI | Broad: EU AI Act, NIST AI RMF, ISO 42001, SOC 2; inventory, workflows, audit docs | Benchmark for features; US vendor |
| IBM watsonx.governance | Gartner Leader; lifecycle + model monitoring | Only one with published price: Risk & Compliance Basic from $3,500/month |
| ServiceNow AI Control Tower | Gartner Leader; part of ServiceNow GRC | Only for ServiceNow customers |
| OneTrust AI Governance | Extension of privacy/GRC suite | Big-enterprise pricing |
| Holistic AI (UK) | Grew from bias/algorithm audits; EU AI Act + ISO 42001 workflows | Strong on testing/audits |
| Monitaur, Trustible, ModelOp, Truyo, Airia | Niche/regulated industries, model ops, runtime | Not direct competitors for SMEs |

## B. EU-native specialists (closest commercial competitors)
| Tool | Country | Strength | Deployment / price |
|---|---|---|---|
| **Modulos** | CH | AI Act + ISO 42001 + NIS2/DORA in one control set, EN 18286 mapped, risk in € , first platform with ISO 42001 certification | SaaS; private cloud / on-prem / air-gapped on request; from CHF 15,000 |
| **Saidot** | FI | Knowledge graph: 260+ risks, 620+ controls, 110+ policies inherited by systems; EU AI Act classifier; REST API, webhooks, **MCP servers** | SaaS (Azure Marketplace), custom pricing |
| **trail** | DE | AI governance / AI Act documentation for mid-size firms | SaaS, quote-based |
| Deeploy | NL | Registry + EU AI Act/ISO 42001/NIST/AIUC-1 controls + monitoring, explainability | SaaS or self-hosted incl. air-gapped |
| Naaia (FR), 2021.AI GRACE (DK, published prices, on-prem), Enzai (UK, MCP server), Validaitor, Calvin Risk | – | various | – |

## C. Open source / source-available (closest to OpenStatera's model)
| Tool | License | AI Act content | Notes |
|---|---|---|---|
| **CISO Assistant** (intuitem, FR) | Community: **AGPL-3.0**; enterprise dir commercial | EU AI Act framework, ISO 42001 outline, NIST AI RMF, CRA, NIS2, ISO 27001, 150–200+ frameworks with auto-mapping | API-first, local AI engine, self-hosted; ~4.5k GitHub stars. **Strong alternative base to Openlane** |
| Openlane | Apache-2.0 | ISO 42001 listed; no AI Act framework | Permissive; GraphQL; young |
| VerifyWise | VCEL 1.0 (source-available) | EU AI Act, ISO 42001, NIST AI RMF, 20+ | Not usable as base for a competing product |
| Eramba, Comp AI, Unicis CE | various | general GRC | not AI-Act specific |

## Positioning of OpenStatera
Gap in the market: **open, on-prem, local-AI-only, agent-native (MCP) AI Act
governance for SMEs and consultants**.
- Enterprise suites: too expensive / US cloud.
- EU specialists: SaaS-first, quote-based (Modulos from CHF 15k); on-prem only on request.
- Saidot and Enzai already offer MCP servers → MCP is becoming standard, not a USP on its own.
- USP combination: open architecture + on-prem + local models + human sign-off + EN 18286/ISO 42001/AI Act crosswalk + consultant delivery (KI-Beratung.st).

## Consequence: re-check the base platform
Before the Openlane spike, compare **CISO Assistant vs Openlane** for one day:
| Criterion | Openlane | CISO Assistant |
|---|---|---|
| License | Apache-2.0 (permissive) | AGPL-3.0 (modifications served over network must be published) |
| AI Act framework included | no | yes (verify depth vs. Omnibus 2026/1744) |
| ISO 42001 | listed | outline |
| CRA / NIS2 frameworks | partly | yes |
| API | GraphQL | REST, API-first |
| Local AI | no | local AI engine |
| Maturity | young | larger community |
AGPL fits an "open governance architecture" if OpenStatera itself is published
open source; Apache keeps more freedom for closed add-ons. Decide in the spike.
