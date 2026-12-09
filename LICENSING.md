# Licensing

English | [中文](LICENSING.cn.md)

OpenStatera uses a layered licence model. It is decided **once, before the first public
release**, and will not be changed retroactively for versions already published
(see "Licence stability promise").

| Layer | Path | What | Licence |
|---|---|---|---|
| L0 | – (not in this repo) | CISO Assistant by intuitem, used unmodified | AGPL-3.0 (intuitem). Its `enterprise/` directory is commercial and never used. |
| L1 | `community/packages/`, `tools/`, root tooling | OpenStatera Community | **AGPL-3.0-only** (`LICENSE`) **or** the OpenStatera Commercial Licence (`licenses/COMMERCIAL.md`) |
| L2 | `enterprise/` | OpenStatera Enterprise code | **Fair Core License 1.0, ALv2 Future License** (`enterprise/LICENSE`) – each version becomes Apache-2.0 two years after release |
| Open content | `community/packs/` | Open jurisdiction packs – **all Asian packs** (CN, HK, KR, VN, JP, SG …) – with their translations and crosswalks | **CC BY-SA 4.0** (see file headers; the EU AI Act basic pack v0.1 is still AGPL-3.0 as published) |
| L2 content | separate private repository / signed packs | Maintained EU content (AI Act deep packs, CRA, EN 18286 / ISO 42001 crosswalks), translations, regulatory update feed | **OpenStatera Content Subscription Agreement** (`licenses/CONTENT-EULA.md`) |
| Spec + docs | `docs/`, `schemas/` | OSCAL profile, namespace definitions, documentation, JSON schema | **CC BY 4.0** (spec text) / Apache-2.0 (schemas) – see file headers |

SPDX identifiers used in file headers:
- L1: `SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial`
- L2: `SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2`
- Spec: `SPDX-License-Identifier: CC-BY-4.0` / `Apache-2.0`
- Open content: `SPDX-License-Identifier: CC-BY-SA-4.0`

## Where Community ends and Enterprise starts
**Community (L1) delivers the full function; Enterprise (L2) adds application and comfort.**
Everything an organisation needs to govern its AI is open and works on its own (CLI, MCP, files):
OSCAL profile and converter, CISO Assistant adapter, read-only MCP server, AI inventory, grants with
expiry, four-eyes, delegation, approvals, the enforcing MCP proxy, audit log and CycloneDX export.
Enterprise is what makes it convenient and scalable: web console and approval inbox, notifications,
dashboards and document/report generators, multi-tenancy, directory/SSO integration, sovereign
installer, pack manager with signed packs and licence keys – plus maintained content (L2 content).
A function never moves from Community to Enterprise (see the licence stability promise).

## Separation rules (keep L1/L2 outside L0's AGPL, keep L2 outside L1's AGPL)
1. L1 and L2 run as separate processes/containers and talk to L0 only via its REST API
   or MCP. No imports of L0 code, no plugins inside L0, no patched L0 files.
2. **`enterprise/` never imports code from `community/`.** L2 uses L1 only as separate
   processes (CLI, HTTP, MCP). Shared constants are duplicated or come from the spec.
3. Packs are data, authored by us from official sources, distributed separately and
   imported through the L0 API.
4. Licensed standards (ISO, EN, GB/T): only identifiers and references, never their text.

## Contributions
We accept outside contributions only under the Contributor Licence Agreement
(`CLA.md`). This keeps 100 % of the copyright with the licensor, which is required for
the dual licence of L1 and the FCL of L2.

Contributions to open content (`community/packs/`, CC BY-SA 4.0) need only a DCO
sign-off (`Signed-off-by:` line in the commit); no relicensing rights are required.

Open packs are published in this repository and can be imported into CISO Assistant as
library files. They are not contributed to other projects' repositories.

## Licence stability promise
Once a version is published under a licence, that version stays under that licence.
Future versions may only move to **more** permissive terms.

## Free licences
Public bodies, educational institutions and non-profit organisations can receive free
commercial and enterprise licences on request – see `licenses/FREE-LICENCE-POLICY.md`.

This file explains the model; it is not legal advice. The binding texts are the
licence files referenced above.
