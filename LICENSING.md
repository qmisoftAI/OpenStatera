# Licensing

English | [中文](LICENSING.cn.md)

OpenStatera is a fully open project. Decision D-10.25 (December 2026): **open source with
Apache-2.0, contributions under the DCO, no enterprise edition and no commercial licence in this
repository.** Adoption comes first. Money is earned outside the project – with services and with
separate products of companies – never by restricting the software.

| Part | Path | Licence |
|---|---|---|
| Code (governance hub, MCP proxy, converter, adapters, pack manager, tools – everything) | `community/packages/`, `tools/`, root tooling | **Apache-2.0** (`LICENSE`) |
| Integration standard and documentation | `docs/`, `*.md` | **CC BY 4.0** |
| JSON schemas | `schemas/` | **Apache-2.0** |
| Open rule packs (EU AI Act basic pack, all Asian packs) | `community/packs/` | **CC BY-SA 4.0** |
| CISO Assistant by intuitem | not in this repository | AGPL-3.0 (intuitem); used unmodified as a separate program |

SPDX identifiers in file headers: code `Apache-2.0`, packs `CC-BY-SA-4.0`, spec `CC-BY-4.0`.

## Why Apache-2.0
- **Adoption:** companies, consultants and the Asian community can use Apache-2.0 without legal review;
  many avoid copyleft licences.
- **No lock-in:** every organisation may use, change and build OpenStatera into its own products.
- **Patent licence:** every contributor grants users a licence to their patents that the contribution
  touches; whoever sues claiming the project infringes a patent loses that licence (section 3).

**What we accept:** anyone, including large providers, may build closed versions and sell them as a service.
Our answer is not the licence but a protected name, the open standard as reference, and the pace and
expertise of the maintainers.

## Contributions
Contributions are accepted under the **Developer Certificate of Origin** (DCO): add a
`Signed-off-by: Name <email>` line to each commit (`git commit -s`). No CLA, no transfer of rights.
Contributions to code are licensed under Apache-2.0, contributions to packs under CC BY-SA 4.0
(inbound = outbound).

## Boundaries
1. OpenStatera talks to CISO Assistant only via its REST API or MCP. No CISO Assistant code is imported,
   copied or patched; its `enterprise/` directory is never used (`npm run check:boundaries`).
2. Packs are data, authored from official sources, distributed separately and imported through the
   CISO Assistant API.
3. Licensed standards (ISO, EN, GB/T): only identifiers and references, never their text.

## Commercial offers around the project
- **Services** (introduction, pilot, training, support) are offered by companies; every provider is welcome.
- **Separate commercial modules** for new domains (e.g. CRA or NIS2) may be offered by any company as
  its own product, outside this repository, talking to OpenStatera only through its open interfaces.
- Such offers never take a function away from the project, and they may not present themselves as
  "official OpenStatera" (see "Using the name" in the README).

## Commitments
1. The core stays open under Apache-2.0. A published version is never restricted afterwards.
2. No function moves from the project into a commercial module.
3. Decisions about the standard and the roadmap are made in public.
4. The name and the domain are to be handed over to a neutral steward (association or foundation) later.

Versions published before D-10.25 remain available under the licences they were published with.

This file explains the model; it is not legal advice. The binding text is `LICENSE`.
