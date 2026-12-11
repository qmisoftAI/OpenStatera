# 03 – Can OpenStatera help establish a standard?

> **Update 2026-12-01 – reuse, don't invent.** Open formats already exist. OpenStatera
> does not create a new base format; it defines an **AI-governance profile** on top of them:
> | Need | Existing format to reuse |
> |---|---|
> | Control catalogues (laws, standards, packs) | **OSCAL Catalog / Profile** (XML/JSON/YAML) |
> | Crosswalks between frameworks | **OSCAL Mapping** model (released) – relationship types per NIST IR 8477 (STRM) |
> | Assessment, evidence, findings | **OSCAL Assessment Plan / Results / POA&M** |
> | AI system inventory / AI-BOM | **CycloneDX ML-BOM** (ECMA-424, Ecma International, Geneva) or SPDX 3.0 AI profile |
> | Import into the core | **CISO Assistant library YAML** (authoring in Excel, converted with its tools) |
> What is genuinely new (our contribution): AI-Act/Asia-specific fields and vocabulary
> (role, risk class per jurisdiction, labelling obligations, sign-off records for agent
> proposals) as an OSCAL extension + the converters CISO Assistant YAML ↔ OSCAL.
> OSCAL is a NIST (US government) specification – used as a file format only, no runtime
> dependency, so it does not break the sovereignty rule. Below, read "Open Governance
> Exchange Format" as "OpenStatera AI-governance profile of OSCAL".

Short answer: the **product** will not become a standard; an **open data format**
behind it can – if it is published openly, kept vendor-neutral and adopted by others.

## What could be standardised
**"Open Governance Exchange Format"** (working title) – a neutral, machine-readable
format for:
1. Jurisdiction packs: requirements with provenance (EU AI Act, CRA, CN, HK, KR, VN, JP, SG …)
2. Crosswalks: one common control set ↔ AI Act ↔ ISO 42001 ↔ EN 18286 ↔ GB/KR/VN rules
3. AI system inventory records (role, risk class per jurisdiction)
4. Evidence references and agent audit records (who/what proposed, who signed off)

We found no neutral format that covers EU **and** Asia together; existing formats are
vendor-specific (each GRC tool has its own) or focused on one region.

## Two paths
**A – De facto standard (realistic, start now)**
- Publish the format spec + JSON schema under an open licence (CC BY 4.0 / Apache-2.0),
  like the whole project (Apache-2.0 code, CC BY-SA 4.0 packs): *open spec, open code, open packs;
  companies earn with services and separate products, never by closing the core*.
- Make it compatible with CISO Assistant's library format → reach its user base;
  contribute converters upstream.
- Provide import/export to OSCAL (common GRC exchange format, NIST-published – a
  format, not a runtime dependency).
- Reference implementation = OpenStatera (Apache-2.0).
- Candidate adopters: the CISO Assistant community, consultants, Asian open-source
  communities, universities.
- Neutral home once there are 2–3 adopters: **Eclipse Foundation** (Brussels, EU) –
  working group or specification project. Fits the sovereignty rule.

**B – Formal standardisation (long-term, as contributor)**
- Join the national AI standards committee at **Austrian Standards** (mirror of
  CEN-CENELEC JTC 21 and ISO/IEC JTC 1/SC 42) as expert.
- Bring the crosswalk/exchange format as input; harmonised standards themselves are
  only written by CEN-CENELEC on Commission request – a company cannot "own" one.
- China (TC260) and Korea/Vietnam bodies: participation mostly via local partners.

## Conflicts to manage
| Conflict | Resolution |
|---|---|
| Standard needs openness vs. commercial offers | Everything in the project is open (Apache-2.0 / CC); commercial offers (services, separate modules) stay outside the project and use only open interfaces |
| Vendor neutrality vs. own product | Spec governance outside the company (foundation) once adopted; no product names in spec |
| Licensed standard texts (ISO, EN, GB/T) | Spec stores IDs and references only, never copyrighted text |
| Limited capacity | Path A first; Path B only as committee member, no editor role |

## First steps
1. Define the format while building the China labelling pack (first real use case).
2. Publish v0.1 spec + schema + one example pack (EU AI Act Art. 50 ↔ GB 45438 labelling).
3. Find 2 external adopters before calling it a standard.
4. Apply as expert at Austrian Standards AI committee.

## Extending OSCAL without conflicts (rules)
OSCAL is designed to be extended through `prop`, `part` and `link`, never by new fields.
1. Own namespace URI on every prop/part, e.g. `ns: https://openstatera.org/ns/oscal/1.0`
   (domain must be ours – register it). Core OSCAL props have no `ns`.
2. We define, version and publish all names/values in that namespace on a public
   namespace page (like FedRAMP and the Australian Essentials OSCAL namespace).
3. No new keys outside prop/part/link – otherwise the files fail the official schema.
4. Document `class`, `rel` and `type` values on the namespace page (they have no ns flag).
5. Validate twice: official OSCAL schema + our own constraint set for our names.

Example (catalog control from the China labelling pack):
```yaml
- id: cn-gb45438-explicit-label
  title: Explicit label on AI-generated content
  props:
    - name: jurisdiction
      ns: https://openstatera.org/ns/oscal/1.0
      value: CN
    - name: legal-role
      ns: https://openstatera.org/ns/oscal/1.0
      value: generation-service-provider
    - name: obligation-type
      ns: https://openstatera.org/ns/oscal/1.0
      value: labelling
    - name: in-force-from
      ns: https://openstatera.org/ns/oscal/1.0
      value: "2025-09-01"
  links:
    - href: "#eu-aia-art50"
      rel: related
  parts:
    - name: statement
      prose: "Providers add a visible label to AI-generated text, images, audio, video and virtual scenes."
```
Defined names and reserved names: see the namespace page `docs/ns/oscal/1.0.md`
and `schemas/openstatera-ns-1.0.json`.
