<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# OpenStatera AI-governance profile of OSCAL (v0.1, draft)

English | [中文](oscal-profile.cn.md)

OpenStatera does not define a new format. It uses OSCAL and extends it only through the
official mechanisms (`prop`, `part`, `link`) with its own namespace:

`https://openstatera.org/ns/oscal/1.0`

| Need | OSCAL model |
|---|---|
| Requirements of laws, standards, packs | Catalog / Profile |
| Crosswalks | Mapping (relationship types per NIST IR 8477) |
| Assessments, evidence, findings | Assessment Plan / Assessment Results / POA&M |
| AI inventory | CycloneDX ML-BOM or SPDX 3.0 AI profile |

## Rules
1. Only `prop`, `part`, `link` – no new keys (files must pass the official OSCAL schema).
2. Every OpenStatera prop carries `ns: https://openstatera.org/ns/oscal/1.0`.
3. Names and values are defined in `docs/ns/oscal/1.0.md` and in
   `schemas/openstatera-ns-1.0.json`; the validator in `@openstatera/oscal-profile` enforces them.
4. Validate twice: official OSCAL schema + OpenStatera profile.
5. Control ids: `<jurisdiction>-<source>-<short-name>` in lowercase.
6. Own wording based on official texts; licensed standards only by identifier.

## Example
```yaml
- id: cn-gb45438-explicit-label
  title: Explicit label on AI-generated content
  props:
    - { name: jurisdiction,    ns: https://openstatera.org/ns/oscal/1.0, value: CN }
    - { name: legal-role,      ns: https://openstatera.org/ns/oscal/1.0, value: generation-service-provider }
    - { name: obligation-type, ns: https://openstatera.org/ns/oscal/1.0, value: labelling }
    - { name: in-force-from,   ns: https://openstatera.org/ns/oscal/1.0, value: "2025-09-01" }
    - { name: source-ref,      ns: https://openstatera.org/ns/oscal/1.0, value: "CAC labelling measures; GB 45438-2025" }
  links:
    - { href: "#eu-aia-art50", rel: related }
  parts:
    - name: statement
      prose: "Providers add a visible label to AI-generated text, images, audio, video and virtual scenes."
```
