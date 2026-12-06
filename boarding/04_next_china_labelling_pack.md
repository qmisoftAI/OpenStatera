# 04 – Next: China labelling pack (first open community pack)

Start only after both gates passed.

## Scope
- Measures for Labelling AI-Generated and Synthetic Content (CAC et al.), in force 1 Sep 2025
- Mandatory national standard **GB 45438-2025** (methods for labelling AI-generated content)
- Two label types: explicit (visible to users) and implicit (metadata)
- Roles: AI content generation service providers, content distribution platforms, app stores, users

## Deliverables
1. OSCAL catalog with the OpenStatera namespace:
   `community/packs/cn-gb45438-labelling.oscal.yaml` – requirements in Chinese + English (+ German)
2. CISO Assistant library file generated with the converter, published as a release asset
   with a one-line import guide
3. Crosswalk as **OSCAL Mapping**: EU AI Act Art. 50 transparency and Korea AI Basic Act labelling
4. Checklist / evidence templates (where are labels, how is metadata written, logs)
5. Evidence from existing open label checkers (e.g. labelcheck, aigc-mark): optional
   adapters that turn their reports into evidence for the CN controls – after a licence
   check, never a core dependency

## Sources
- Official texts only: CAC (cac.gov.cn), GB standard on openstd.samr.gov.cn
- Own wording; standard identifiers and references only, no copied standard text
- Record provenance per requirement; legal wording reviewed by a native speaker –
  community reviewers welcome; named reviewer per pack
- Every pack states that it is not legal advice

## Licence and contributions
- **CC BY-SA 4.0** – open community content (`SPDX-License-Identifier: CC-BY-SA-4.0`)
- Contributions with a DCO sign-off (`Signed-off-by:` in the commit)
- Published in the OpenStatera repository; importable into CISO Assistant as a library
  file. Not contributed upstream.

## Done when
- OSCAL schema + OpenStatera validator pass
- Converter output imports into CISO Assistant
- At least one native-speaker review recorded
