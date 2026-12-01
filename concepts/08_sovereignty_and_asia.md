# 06 – Sovereignty rule and Asian / Chinese requirements

Date: 2026-12-01 · Status: decided requirement, policy details to confirm

## Requirement 1 – No US runtime dependencies
OpenStatera must run without any US-related tool or cloud service as a runtime dependency.

### Proposed policy (two tiers)
**Tier A – forbidden at runtime (hard rule)**
- US cloud services, SaaS APIs, US-hosted AI models/APIs
- telemetry, update checks, licence servers or "phone-home" to US vendors
- pulling images/packages from US registries at runtime (Docker Hub, npm, GitHub)
- CDNs, fonts, analytics, captcha, maps from US providers
- components owned by a US company where that company can change licence/terms
  (e.g. Openlane: small US company; VerifyWise: UK/CA, licence already changed)

**Tier B – allowed only under conditions (to confirm)**
US-origin *open-source code* that is part of the software stack itself
(e.g. Node.js, Angular, PostgreSQL drivers):
- OSI licence, fully self-hosted, vendored/mirrored into own registry
- no network calls to the originator, telemetry disabled
- replaceable (documented exit path)
- prefer EU/Asian/foundation-governed alternatives when equal

> Open question: is Tier B acceptable, or must US-origin OSS (Angular, Node.js)
> also be excluded? A strict "zero US-origin code" rule is close to impossible
> for any web stack (Linux, browsers, compilers contain US contributions).

### Consequences for the stack
| Layer | Before | Under the rule |
|---|---|---|
| GRC core | Openlane (US company) | **CISO Assistant** (intuitem, France, AGPL-3.0) – already has EU AI Act, ISO 42001 outline, NIST AI RMF, CRA, NIS2 |
| LLM runtime | Ollama (US company, MIT) | llama.cpp server or LocalAI behind an OpenAI-compatible local endpoint; pinned, vendored builds; Ollama only if Tier B accepted |
| Models | Qwen (CN) | Qwen / DeepSeek (CN), Mistral (FR) – choose per client; no US model APIs |
| Registry / CI | GitHub, Docker Hub, npm | self-hosted Forgejo/Gitea (or Codeberg, DE), own container + npm mirror |
| Hosting | – | EU hoster (e.g. Hetzner DE, OVH FR, Infomaniak CH) or client on-prem |
| Email / notifications | – | own SMTP or EU provider |
| Frontend extras | – | no Google Fonts/CDN/analytics; self-host assets |
| Agent access | Chen via MCP | unchanged (local) |

## Requirement 2 – Open for Asian / Chinese standards
Design: **jurisdiction packs as data** (framework libraries), all mapped to one
common control set, so evidence is collected once and reused per jurisdiction.
CISO Assistant already uses framework libraries – new packs can be added and
contributed upstream.

### Pack backlog (status 2026-12)
**China (no single AI law yet; layered: laws → CAC measures → TC260/GB standards)**
- Cybersecurity Law amendment with AI provision – in force 1 Jan 2026
- Interim Measures for Generative AI Services – since 15 Aug 2023
- AI-generated content labelling measures + mandatory standard **GB 45438-2025** – since 1 Sep 2025
- **GB/T 45654-2025** basic security requirements for generative AI services
- **GB/T 45674-2025** generative AI data-annotation security
- Algorithm recommendation rules, deep synthesis rules, algorithm filing (CAC)
- Anthropomorphic (human-like) AI interactive services measures – from 15 Jul 2026
- TC260 AI Safety Governance Framework (v2.0 Sep 2025; v3 released 2026 – check)
- PIPL, Data Security Law, Network Data Security Management Regulation
- Comprehensive AI law on the 2026 legislative plans – watch

**South Korea** – AI Basic Act + Enforcement Decree, in force 22 Jan 2026
(penalties postponed one year); high-impact AI, generative AI labelling, Korean-language notices.

**Vietnam** – AI Law No. 134/2025/QH15, effective 1 Mar 2026; three risk tiers;
foreign high-risk providers need a local contact; conformity certification for some systems.

**Japan** – AI Promotion Act (voluntary, principles-based).
**Singapore** – Model AI Governance Framework incl. Agentic AI framework (IMDA, voluntary).
**Others to watch** – Taiwan, India, Australia (voluntary approaches).

### Source rules for packs
- Use official texts only (EUR-Lex; CAC; openstd.samr.gov.cn for GB standards;
  Korean MSIT; Vietnamese official gazette); record provenance per control.
- Mandatory GB standards (GB xxxx) are freely readable on openstd.samr.gov.cn;
  GB/T full texts may need purchase – check per standard.
- Bilingual control text (original language + English/German), never machine
  translation alone for legal wording – review by a native-speaking partner.

### Product positioning
"Open Governance Architecture for AI – EU **and** Asia": one control set,
multiple jurisdiction packs, sovereign runtime (no US dependencies), local models.
Unique vs. Modulos/Saidot/Credo (EU- or US-centred, SaaS).
