# 01 – Regulation status and certification

## EU AI Act timeline (as of 2026-12-01)
- Digital Omnibus on AI: Regulation (EU) 2026/1744, published in the OJ on
  24 July 2026, in force since 27 July 2026.
- Prohibited practices: apply since 2 Feb 2025 (Omnibus added NCII and CSAM bans).
- GPAI obligations: since 2 Aug 2025.
- High-risk, stand-alone (Annex III, e.g. education, employment/HR):
  **2 Dec 2027**.
- High-risk, embedded in products (Annex I): **2 Aug 2028**.
- Systems for public authorities: compliance by 2 Aug 2030.
- Cyber Resilience Act (CRA): reporting of actively exploited vulnerabilities and
  severe incidents since 11 Sep 2026; all other obligations from 11 Dec 2027.
- Narrower "safety component" definition; new Art. 4a legal basis for special
  category data for bias detection; SME relief extended to small mid-caps.

## Does the platform need certification?
**No.** A compliance tool tracking controls and evidence is not a high-risk AI
system. Keep human sign-off so agent proposals stay advisory.
If shipped as software: **CRA** applies (self-assessment, SBOM, vulnerability
handling, later CE marking) – not a third-party certificate.

## Own AI systems
- Minimal / limited risk: no certification; Art. 50 transparency + documentation.
- High-risk Annex III: conformity assessment, EU declaration of conformity,
  CE marking, EU database registration. Mostly **internal control (Annex VI)**;
  notified body mainly for biometrics without harmonised standards and for
  Annex I products.

## Standards
- **EN 18286** (QMS for AI providers, incl. post-market monitoring): first AI Act
  harmonised standard, reference published without restriction → presumption
  of conformity for the QMS part.
- Risk management, logging, transparency, human oversight, accuracy,
  robustness, cybersecurity: no harmonised standard yet.
- **ISO 42001**: voluntary, no presumption of conformity under the AI Act;
  EN 18286 only maps clause structure to ISO 9001 / ISO 42001.

## Consequences for OpenStatera
- Load EN 18286 as framework next to ISO 42001 and the AI Act controls.
- Annex VI checklist that activates only for high-risk systems.
- Marketing: "supports AI Act compliance", never "certified" or "AI Act compliant".
