# Licensing

English | [中文](LICENSING.cn.md)

OpenStatera uses a layered licence model. It is decided **once, before the first public
release**, and will not be changed retroactively for versions already published
(see "Licence stability promise").

| Layer | Path | What | Licence |
|---|---|---|---|
| L0 | – (not in this repo) | CISO Assistant by intuitem, used unmodified | AGPL-3.0 (intuitem). Its `enterprise/` directory is commercial and never used. |
| L1 | `community/`, `schemas/`, root tooling | OpenStatera Community | **AGPL-3.0-only** (`LICENSE`) **or** the OpenStatera Commercial Licence (`licenses/COMMERCIAL.md`) |
| L2 | `enterprise/` | OpenStatera Enterprise code | **Fair Core License 1.0, ALv2 Future License** (`enterprise/LICENSE`) – each version becomes Apache-2.0 two years after release |
| L2 content | separate private repository / signed packs | Jurisdiction packs, translations, crosswalks, regulatory update feed | **OpenStatera Content Subscription Agreement** (`licenses/CONTENT-EULA.md`) |
| Spec | `docs/ns/`, `docs/oscal-profile.md`, `schemas/` | OSCAL profile, namespace definitions, JSON schema | **CC BY 4.0** (spec text) / Apache-2.0 (schemas) – see file headers |

SPDX identifiers used in file headers:
- L1: `SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial`
- L2: `SPDX-License-Identifier: LicenseRef-FCL-1.0-ALv2`
- Spec: `SPDX-License-Identifier: CC-BY-4.0` / `Apache-2.0`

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

## Licence stability promise
Once a version is published under a licence, that version stays under that licence.
Future versions may only move to **more** permissive terms.

## Free licences
Public bodies, educational institutions and non-profit organisations can receive free
commercial and enterprise licences on request – see `licenses/FREE-LICENCE-POLICY.md`.

This file explains the model; it is not legal advice. The binding texts are the
licence files referenced above.
