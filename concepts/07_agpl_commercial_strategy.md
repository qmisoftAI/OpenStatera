# 07 – AGPL core and a commercial product

Question: are we limited if we start on an AGPL core (CISO Assistant) and later
extend it into a product we sell?  Short answer: selling is allowed; closing the
core is not. Plan the split now. Not legal advice.

## What AGPL-3.0 allows
- Selling: licences, hosting, support, consulting, implementation.
- Running it for clients (on-prem or hosted).

## What AGPL-3.0 requires
- Any modified version of the core that users reach over a network must offer
  them the complete source under AGPL (§13). Unmodified: point to upstream source.
- Derivative works of the core (code inside it, Django apps/modules importing it,
  patches) must be AGPL too – no closed fork.
- We do not own the core's copyright -> we cannot relicense it. intuitem can
  (CLA in the repo); a closed variant needs a commercial licence from intuitem.
- `enterprise/` directory = intuitem Commercial Software License -> never use or copy.
- Framework libraries (`backend/library`) are not explicitly carved out -> treat as AGPL;
  some frameworks need manual download because of their own licences.
- No use of the "CISO Assistant" name/brand for OpenStatera.

## Split that keeps us free
| Part | Relation to core | Licence choice |
|---|---|---|
| CISO Assistant core | upstream, unmodified where possible; fixes upstreamed | AGPL (theirs) |
| OpenStatera MCP gateway (Node/TS) | separate process, talks via REST API | ours: proprietary, Apache-2.0 or AGPL+commercial dual |
| OpenStatera Angular add-on UI | separate app via REST API | ours |
| Jurisdiction packs (CN, KR, VN, JP, SG, EN 18286 crosswalk) | data we author; delivered separately | ours: e.g. commercial subscription or CC BY-SA; if contributed upstream, CLA gives intuitem rights |
| Chen integration, reporting, document generators | separate services | ours |
| Services: hosting, setup, review, training | – | commercial |

Rule of thumb: separate process + documented API = separate work (arm's length).
Same process, imports, plugins compiled/loaded into the core = derivative -> AGPL.
Gray zone: anything that depends on core internals -> avoid or have it reviewed.

## Keep the exit open
- All our code talks to the core only through an adapter (REST).
- If a buyer refuses AGPL, or we want a closed product later:
  (a) buy a commercial licence / become intuitem partner, or
  (b) swap the core behind the adapter.
- Own repo: accept outside contributions only with our own CLA, otherwise we
  lose the option of dual licensing our parts.

## Business models that fit
- Open core: AGPL core + paid packs/gateway/support.
- Managed/on-prem service for SMEs and consultants (KI-Beratung.st channel).
- Partnership with intuitem (ask about partner/reseller terms: contact@intuitem.com).

## Decided layer model (2026-12-01)
```
L2  OpenStatera Enterprise   – commercial licence, OUR code, separate services via API
L1  OpenStatera Community    – AGPL-3.0, OUR code, works on its own ("basically works")
L0  CISO Assistant           – AGPL-3.0, intuitem, upstream, unmodified
```
Hard conditions for L2 to stay outside AGPL:
1. Separate processes/containers, talking to L0/L1 only via documented REST/MCP APIs.
2. No imports of L0 internals, no plugins loaded into L0, no patched L0 files.
3. No code or concepts copied from intuitem's `enterprise/` directory.
4. We own 100% of L1 and L2 copyright (own CLA for outside contributions) – only
   then can L1 be AGPL and L2 commercial at the same time.
5. L1 must be genuinely usable – otherwise "open" is only marketing and the
   community/trust benefit is lost.

### What goes where
| L1 Community (AGPL, free) | L2 Enterprise (commercial) |
|---|---|
| EU AI Act pack (basic): inventory fields, classification questionnaire, core controls | Jurisdiction packs CN / KR / VN / JP / SG, bilingual, reviewed |
| REST adapter to L0 | Regulatory update subscription (Omnibus changes, new CAC measures, new GB standards) with change log |
| Read-only MCP server (query inventory/controls) | Agent gateway: write scopes, approval workflow, full audit trail (Chen and client agents) |
| Simple exports (CSV/Markdown) | Document generators: Annex IV, FRIA, Art. 50 notices, GB 45438 labelling check, Korean/Vietnamese notices |
| Docs, single-tenant | Crosswalk engine: one control set ↔ AI Act ↔ ISO 42001 ↔ EN 18286 ↔ CN/KR/VN |
| | Multi-tenant consultant console (many clients, one install) |
| | Sovereign deployment kit: air-gapped installer, registry mirror, EU/CN hosting variants |
| | Local-LLM assistance (classification drafts, gap analysis) on client hardware |
| | Support, SLA, onboarding, training |

### Value logic for buyers
Free layer proves the architecture and builds trust; paid layer saves the buyer
the expensive part: maintained legal content across jurisdictions, audit-ready
documents, agent governance and sovereign operation.

### Watch
- Feature overlap with intuitem Pro/Enterprise → position as complementary (AI
  governance + Asia), discuss partnership early.
- Any L2 feature that only works by changing L0 internals → contribute the hook
  upstream (AGPL) and keep the feature itself outside.

## Dual licensing in the higher layers (decision proposal 2026-12-01)
Lesson from VerifyWise: AGPL → BSL 1.1 → VCEL 1.0 within ~2 years cost trust.
→ Choose the licence model **once, before the first public release**, and publish
a licence policy that promises no retroactive changes.

| Layer | Licence | Why |
|---|---|---|
| L0 CISO Assistant | AGPL-3.0 (intuitem) | not ours – unchanged |
| L1 Community | **AGPL-3.0 + commercial licence (dual)** | real open source ("Open" in the name stays true); buyers who cannot accept AGPL buy the commercial exception |
| L2 Enterprise code | **Fair Core License (FCL-1.0, Apache-2.0 future licence)** – alternative: FSL-1.1 or proprietary | source readable (auditability, sovereignty argument), licence-key support for paid features, no competing use, each version becomes Apache-2.0 after 2 years |
| L2 content (jurisdiction packs, update feed) | commercial content subscription | value is the *maintained* legal content; old versions aging into open source does not hurt |

Free grants (like VCEL's public/education tier): FCL/FSL have no "additional use
grant" → publish a separate written policy: free commercial licences for public
bodies, education, nonprofits (and maybe micro-SMEs). Do not copy VerifyWise's VCEL text.

Preconditions:
- 100 % own copyright in L1/L2 → own CLA before any outside contribution.
- Never apply FCL/commercial terms to anything derived from L0 (that stays AGPL).
- Licence keys must work offline (sovereign/air-gapped installs) – no phone-home.

## How L2 content is isolated from AGPL (packs + regulatory feed)
Principle: AGPL covers the **program**. A pack is **data** the program reads – like a
document opened in an AGPL editor. The document is not a derivative of the editor;
it has its own copyright and its own licence.

```
Our content repo (private)        ── build ──► signed pack (.zip: YAML/JSON + manifest + signature)
                                                  │  own EU update server  OR  offline bundle (USB/file)
Customer site:  L2 Pack Manager (FCL, separate service)
                  ├─ checks licence key + signature offline
                  └─ imports pack via L0 REST API  ──►  CISO Assistant (AGPL, unmodified)
```

Rules that keep the separation clean
1. **Author it ourselves** from official sources. Never copy or extend intuitem's
   library files (those are inside the AGPL repo) – write new files.
2. **Separate distribution**: own repo, own download/feed, never shipped inside the
   L0 or L1 repository or image.
3. **Own format first**: keep packs in our open exchange format; a small converter
   (L1, AGPL) writes CISO Assistant's library format. The format spec is open;
   the content is ours.
4. **Import through the API** (or manual upload by the customer) – no code changes in L0.
5. **Content licence (EULA)**: internal use by the subscriber; no redistribution or
   resale; updates while subscribed; after expiry the last received version may be
   kept and used (fair + sovereignty argument).
6. **Signed packages + offline licence key** – no phone-home, works air-gapped.

What is actually ours (protectable)
- Statute texts themselves are generally not copyright-protected (EU legislation,
  Austrian/Chinese laws) – everyone may use them.
- Our value and copyright: structure into requirements, translations (CN/KR/VN ↔ EN/DE),
  interpretation notes, crosswalk mappings, evidence templates, change log.
- Licensed standards (ISO, EN, GB/T): IDs and references only, never their text.

Honest limit
Once imported, the content sits in the customer's database and is readable by them.
Protection is **contractual**, not technical. That is fine: the customer pays for
**current, maintained** content – a copy of last year's pack loses value as rules change.

Boundary with upstream
- Corrections to the EU AI Act library → upstream (free, AGPL/CLA) – builds reputation.
- Asia packs, translations, crosswalks, update feed → L2, paid.
