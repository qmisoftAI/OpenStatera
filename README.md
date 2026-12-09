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
- a free **EU AI Act basic pack** (OSCAL),
- a **governance hub and MCP proxy**: AI inventory of agents and MCP servers, manager grants with
  expiry, human approvals, delegation, enforcement of every agent tool call, hash-chained audit log,
- *(Enterprise)* application and comfort on top: a **pack manager** for signed jurisdiction packs with
  offline licence keys, and later web console, multi-tenancy, installer and document generators.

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

## Layers and licences
| Layer | Path | Licence |
|---|---|---|
| L0 CISO Assistant | not in this repo | AGPL-3.0 (intuitem) |
| L1 Community | `community/packages/`, `tools/` | AGPL-3.0-only **or** commercial licence |
| Open content | `community/packs/` (all Asian packs) | CC BY-SA 4.0 |
| L2 Enterprise | `enterprise/` | Fair Core License 1.0 (Apache-2.0 after two years) |
| L2 Content | separate signed packs (maintained EU content) | Content subscription |
| Spec | `docs/oscal-profile.md`, `docs/ns/`, `schemas/` | CC BY 4.0 / Apache-2.0 (schemas) |

Details: [LICENSING.md](LICENSING.md) · contributions under the [CLA](CLA.md).

## Repository contents
```
OpenStatera/
├── LICENSE, LICENSING.md, NOTICE, CLA.md, CONTRIBUTING.md, SECURITY.md, AGENTS.md
├── community/                   L1 – AGPL-3.0 or commercial
│   ├── packages/oscal-profile   namespace definitions + validator
│   ├── packages/converter       OSCAL → CISO Assistant library YAML (CLI: openstatera-convert)
│   ├── packages/l0-adapter      REST client to CISO Assistant (https, host allowlist)
│   ├── packages/mcp-readonly    read-only MCP server (CLI: openstatera-mcp)
│   ├── packages/gateway         governance hub, MCP proxy, approvals, audit log (CLIs: openstatera-govern, openstatera-hub-proxy, …)
│   └── packs/                   free EU AI Act basic pack (OSCAL)
├── enterprise/                  L2 – Fair Core License (enterprise/LICENSE)
│   └── packages/pack-manager    signed packs, offline licence keys, import (CLI: openstatera-pack)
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
