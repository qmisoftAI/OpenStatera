# OpenStatera

English | [中文](README.cn.md)

**Control what your AI agents are allowed to do.**

OpenStatera checks every MCP tool call sent through its gateway, asks a human when needed and
logs each decision. It includes the EU AI Act and China's AI-labelling rules as open data, and
runs on your own premises.

[![test](https://github.com/qmisoftAI/OpenStatera/actions/workflows/test.yml/badge.svg)](https://github.com/qmisoftAI/OpenStatera/actions/workflows/test.yml)
[![OpenStatera MCP server](https://glama.ai/mcp/servers/qmisoftAI/OpenStatera/badges/score.svg)](https://glama.ai/mcp/servers/qmisoftAI/OpenStatera)

![Terminal demo: an agent's tool calls are held for a human, allowed or denied, and a manipulated log is detected](docs/assets/demo.gif)

## Try it
You need Node.js 22 or newer. The demo uses a simulated agent and nothing leaves your machine.

```bash
npx openstatera demo                # watch calls being allowed, held for a human or denied
npx openstatera rules labelling     # search the rules; add EU or CN to narrow it down
```

**Protect the AI app you already use** (Claude Desktop, Claude Code, Cursor, VS Code, Windsurf):

```bash
npx openstatera protect             # run it yourself in a terminal, it asks for a new approval passcode
```

Read-only tools keep running. Anything else waits for your click on a local approval page.
Undo it with `npx openstatera unprotect`. [How it works and what it cannot stop](docs/protect.md)

**See it in a real task:** in the [product post example](examples/product-post/), an agent writes for the EU and China, adds the
AI notice, and publishes only what you approve.

Let your own agent look up the rules, in any MCP client:

```json
{ "mcpServers": { "openstatera": { "command": "npx", "args": ["-y", "openstatera", "mcp"] } } }
```

Then ask it: *"Which labelling duties apply to AI-generated images in the EU and in China?"*

To set up the gateway by hand or for agents of your own, follow the [agent integration standard](docs/agent-integration.md).

## What you get
- **A gateway for agents**: permissions with an expiry date, human approval for anything that
  cannot be undone, an emergency stop and a hash-chained audit log.
- **[Protection against hidden instructions](docs/untrusted-content.md)**: after an agent reads a web page or a mail from outside, a human decides its actions. You declare which tools this covers.
- **[EU AI Act rules](docs/pack-eu-ai-act.md)**: 55 requirements with sources and the new dates from the Digital Omnibus on AI.
- **[China labelling rules](docs/pack-cn-labelling.md)**: 25 requirements (GB 45438-2025), in English and Chinese, linked to the EU rules.
- **[Test evidence](docs/evidence-import.md)**: import results from testing tools such as AI Verify Moonshot.
- **Open formats**: rules are [OSCAL](docs/oscal-profile.md) and convert to
  [CISO Assistant](https://github.com/intuitem/ciso-assistant-community), which stays a separate, unmodified program. Ready-made libraries are in [`community/ciso-assistant`](community/ciso-assistant/).

Everything is open source under **Apache-2.0** (rule packs: CC BY-SA 4.0) – no enterprise edition, no paid core.

Status: **early preview**, see the [changelog](CHANGELOG.md). Legal review of the packs is pending. Not legal advice.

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

## Work on the code
```bash
npm ci                       # from your own npm mirror, see .npmrc
npm test                     # builds and runs all tests
npm run demo                 # the demo from your working copy
npm run check:headers && npm run check:boundaries
# convert a catalog for CISO Assistant
node community/packages/converter/dist/src/cli.js community/packs/eu-ai-act.oscal.yaml eu-ai-act.library.yaml eu-ai-act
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
│   ├── packages/cli             the `openstatera` command: demo, rules, mcp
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
