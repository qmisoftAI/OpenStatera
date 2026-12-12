# OpenStatera

English | [中文](README.cn.md)

**Open Governance Architecture for AI – EU and Asia, on-premises, sovereign runtime, local AI only.**

MCP and A2A define *how* AI agents communicate. OpenStatera helps answer *whether they
may* – under the EU AI Act and Asian rules such as China's labelling requirements for
AI-generated content (GB 45438-2025) – and keeps an auditable record of every decision.

It builds on [CISO Assistant](https://github.com/intuitem/ciso-assistant-community)
(open-source GRC platform by intuitem, AGPL-3.0) as a **separate, unmodified** core and adds:

- an **AI-governance profile of OSCAL** (own namespace, no new base format),
- a **converter** OSCAL → CISO Assistant library format,
- a **read-only MCP server** so agents can query requirements by jurisdiction, role and obligation,
- an open **EU AI Act pack with the Digital Omnibus on AI** (55 requirements incl. high-risk, importer, distributor, deployer and GPAI duties, real-world testing and the new dates) – see [docs/pack-eu-ai-act.md](docs/pack-eu-ai-act.md) – plus a small basic pack as starter,
- an open **China labelling pack** (Measures for Labelling AI-Generated Content, GB 45438-2025), 25 requirements incl. the technical label formats per content type and the TC260 file-format guides, English and Chinese, draft – see [docs/pack-cn-labelling.md](docs/pack-cn-labelling.md),
- a **governance hub and MCP proxy**: AI inventory of agents and MCP servers, manager grants with
  expiry, human approvals, delegation, enforcement of every agent tool call, hash-chained audit log,
- a **pack manager** that verifies signed rule packs and imports them,
- an **evidence import** that brings results of any testing tool (first adapter: AI Verify Moonshot) into the inventory as OSCAL Assessment Results – see [docs/evidence-import.md](docs/evidence-import.md),
- an open **agent integration standard** (English and Chinese) with JSON schemas and a reference client.

Everything is open source under **Apache-2.0** – no enterprise edition, no paid core.

Status: **v0.1, early stage.** Not legal advice.

## Why this project exists
AI rules are multiplying faster than teams can follow them. The EU AI Act, China's labelling
rules, Korea's AI Basic Act, Vietnam's AI Law – each comes with its own texts, deadlines and
roles, and often the same obligation appears in several places with different wording.

Most governance tools keep this knowledge in closed formats, in the cloud, and for one region
at a time. Organisations that must work across Europe and Asia – or that cannot send their
data to a cloud service – are left with spreadsheets.

OpenStatera exists to change that:
- **one open format** for AI-governance requirements (built on OSCAL), so rules from different
  jurisdictions can be compared and connected,
- **open, community-reviewed content**, especially for Asian regulations, where reliable
  material in English is rare,
- **governance that runs where your data is** – on your own premises, with local AI,
- **a clear answer for AI agents** to the question "may I do this?", with every decision recorded.

## How you can help
- **Review legal wording** in Chinese, Korean or Vietnamese – reviewers are named in every pack.
- **Add or improve a pack** for a regulation you know – one requirement at a time is welcome.
- **Connect a tool** – e.g. a label checker or AI testing toolkit whose results can become evidence.
- **Share how you use it** – questions and use cases shape what we build next.

Contributions to packs need only a sign-off (`Signed-off-by:`); see `CONTRIBUTING.md`.

## Quick start
```bash
npm ci                       # from your own npm mirror, see .npmrc
npm test                     # builds and runs all tests
npm run check:headers && npm run check:boundaries
# query the free EU AI Act pack via MCP (stdio)
OPENSTATERA_CATALOG_DIR=community/packs node community/packages/mcp-readonly/dist/src/main.js
# convert a catalog for CISO Assistant
node community/packages/converter/dist/src/cli.js community/packs/eu-ai-act-basic.oscal.yaml eu-ai-act-basic.library.yaml eu-ai-act-basic
```

## Licences
| Part | Path | Licence |
|---|---|---|
| Code | `community/packages/`, `tools/` | Apache-2.0 |
| Open rule packs | `community/packs/` (EU basic pack, all Asian packs) | CC BY-SA 4.0 |
| Standard and docs | `docs/` | CC BY 4.0 |
| Schemas | `schemas/` | Apache-2.0 |
| CISO Assistant | not in this repo, separate program | AGPL-3.0 (intuitem) |

Details: [LICENSING.md](LICENSING.md) · contributions with a DCO sign-off (`git commit -s`), see [CONTRIBUTING.md](CONTRIBUTING.md).
Companies may offer services and separate commercial modules around OpenStatera; they never take a function away from the project.

## Repository contents
```
OpenStatera/
├── LICENSE, LICENSING.md, NOTICE, CONTRIBUTING.md, SECURITY.md, AGENTS.md
├── community/                   all code (Apache-2.0) and open packs (CC BY-SA 4.0)
│   ├── packages/oscal-profile   namespace definitions + validator
│   ├── packages/converter       OSCAL → CISO Assistant library YAML (CLI: openstatera-convert)
│   ├── packages/l0-adapter      REST client to CISO Assistant (https, host allowlist)
│   ├── packages/mcp-readonly    read-only MCP server (CLI: openstatera-mcp)
│   ├── packages/gateway         governance hub, MCP proxy, approvals, audit log (CLIs: openstatera-govern, openstatera-hub-proxy, …)
│   ├── packages/pack-manager    verifies signed packs, imports them (CLI: openstatera-pack)
│   ├── packages/evidence-import test results of any tool -> OSCAL Assessment Results (CLI: openstatera-evidence)
│   └── packs/                   open packs (OSCAL): EU AI Act (Omnibus), EU AI Act basic, China labelling (draft)
├── schemas/                     machine-readable namespace definitions
├── docs/                        architecture, OSCAL profile, namespace page, sovereignty, content workflow, MCP setup
├── deploy/                      sovereign compose overlay, env and policy examples
├── tools/                       licence header and boundary checks
├── boarding/                    hands-on test notes for the CISO Assistant core
└── concepts/                    public concept notes: regulation, sovereignty/Asia, standardisation
```

## Design rules
1. **Sovereign runtime:** no US cloud services, model APIs, telemetry or update checks at runtime ([docs/sovereignty.md](docs/sovereignty.md)).
2. **Multi-jurisdiction:** EU AI Act plus Asian packs as data on one control set.
3. **Agents propose, humans approve:** local AI only, human sign-off for compliance decisions. Agents connect through the hub proxy as defined in the [agent integration standard](docs/agent-integration.md).
4. **Clean room:** no code, templates or texts from other governance products; no licensed standard texts.

## Concept notes
`concepts/` holds the public concept notes (regulation and certification, sovereignty and
Asian requirements, standardisation path). Commercial planning is kept outside this repository.

## Using the name
"Open" stands for open architecture, "Statera" is Latin for balance or scale.

You are welcome to use the name OpenStatera to talk about the project, write about it,
teach it, and say that your work is "for OpenStatera" or "compatible with OpenStatera".
Packs and tools built on it are very welcome.

If you publish a modified version of the code or of a pack, please give it a different
name and mention what you changed – so users can always tell versions apart.
