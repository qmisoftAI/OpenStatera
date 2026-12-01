# 02 – Licensing and clean-room rules

## Openlane
- Repository `theopenlane/core`: **Apache-2.0**. The SaaS/cloud service has
  separate commercial terms. The license does not cover Openlane logos or
  trademarks.
- Consequences: self-host, keep LICENSE/NOTICE files, do not use the Openlane
  brand for OpenStatera, mark own modifications.
- Tech: Go, GraphQL (gqlgen), SSO and 2FA, API tokens (see developer docs).
  No MCP support mentioned; OSCAL support only on the roadmap; container images
  on GHCR, Helm charts not yet published.

## VerifyWise – license changed
- Earlier releases: Business Source License 1.1 (BSL). They keep their original
  license; check the Additional Use Grant of a specific release before pinning it.
- **New releases: VerifyWise Community & Evaluation License (VCEL) 1.0**
  (Oct 2026). Source-available, not OSI open source. No automatic conversion
  to an open-source license.
- Free: individuals (personal/noncommercial), eligible schools, public bodies,
  nonprofits/independent research.
- Commercial organisations: **60-day evaluation**, once per major version;
  internal business use counts as commercial use, even self-hosted with no revenue.
  -> Using VerifyWise inside your own company beyond 60 days needs a commercial license.
- Forbidden: operating a competing commercial product or platform **using the
  Software or its Derivative Works** (5.i); hosting/resale/white-label of
  derivatives (5, 6, 7.3).
- Allowed: independent software that talks to VerifyWise through a documented
  interface is not a derivative work for that reason alone (2.13); truthful
  compatibility statements (10).
- VerifyWise holds a SOC 2 Type I attestation; no evidence found of ISO 27001 /
  ISO 42001 certification of the company (trust page not reachable – ask them).

## Clean-room rules for OpenStatera
1. No VerifyWise code, forks, UI layouts, templates, question sets or texts.
2. Keep `../VerifyWise/` and `../VerifyWise.7z` out of every coding agent's
   context and RAG index while working on OpenStatera.
3. Write the AI Act control catalogue from the regulation text on EUR-Lex
   (Regulation (EU) 2024/1689 as amended by Regulation (EU) 2026/1744).
4. Record provenance per control (source article, author, date).
5. Integrate VerifyWise, if ever, only via its documented API and with a
   commercial license.

## Standards texts
- ISO 42001 / ISO 27001 control **IDs** may be referenced; full control text is
  licensed by ISO.
- EN 18286 text must be purchased (Austrian Standards).

## Own license for OpenStatera
Apache-2.0 fits cleanly with Openlane; AGPL if the core should be protected.
Decide before first public release.

Not legal advice – have VCEL §§2.13, 5 and 7.3 checked before commercial launch.

## VerifyWise licence history (checked 2026-12-01)
| Period | Repo | Licence | Evidence |
|---|---|---|---|
| 2024 – ~2025 | github.com/bluewave-labs/verifywise | **AGPL-3.0** (OSI open source) | README of that time ("Open source with a permissive license (AGPLv3)"); directory listings |
| by June 2026 | github.com/verifywise-ai/verifywise | **BSL 1.1**, dual licensing for enterprises | own snapshot `../VerifyWise/*.pdf` (GitHub page, June 2026) |
| from Oct 2026 | same | **VCEL 1.0** for new releases, no conversion to open source | LICENSE.md |
Exact switch dates/tags not verified (GitHub history not reachable) – check `git log -- LICENSE.md` if needed.

Consequences:
- Releases published under AGPL stay AGPL forever – a fork of the last AGPL tag
  would be legal, but: old code, AGPL obligations, no brand, no upstream. Not our path.
- BSL releases: restrictions per their Additional Use Grant until each release's
  Change Date; check LICENSE of the exact release before any use.
- Two relicensings in ~2 years = vendor risk. Same risk exists in principle for
  CISO Assistant (intuitem holds a CLA) -> already released AGPL versions stay
  AGPL; our adapter keeps the core replaceable.
- Local archive `../VerifyWise.7z` contains only notes, screenshots and a PDF of
  the GitHub page – no source code. Do not use the screenshots as UI reference.
