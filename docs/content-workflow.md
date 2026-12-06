<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# Content workflow (new jurisdiction packs)

English | [中文](content-workflow.cn.md)

1. Pick the official source; record provenance (`source-ref`, date, version).
2. Write controls as OSCAL catalog YAML with namespace props (see `oscal-profile.md`);
   bilingual prose, reviewed by a native speaker for CN/KR/VN legal wording.
3. Crosswalks (EU AI Act, ISO 42001 ids, EN 18286) as an OSCAL Mapping.
4. Validate: official OSCAL schema + `openstatera-convert` (runs the profile validator).
5. Convert: `openstatera-convert pack.oscal.yaml pack.library.yaml <library-id>`.
6. L2 only: sign the pack directory (`signPack`) in the private content repository and
   publish it through the update feed; customers import with `openstatera-pack import`.
7. New namespace names → `docs/ns/oscal/1.0.md` + `schemas/openstatera-ns-1.0.json` + validator.

Open content lives in `community/packs/` (CC BY-SA 4.0; all Asian packs). Paid EU content never enters this repository.
