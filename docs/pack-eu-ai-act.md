# EU AI Act pack (with the Digital Omnibus on AI)

English | [中文](pack-eu-ai-act.cn.md)

Pack: `community/packs/eu-ai-act.oscal.yaml` (v0.2.0, CC BY-SA 4.0). Own wording based on Regulation (EU)
2024/1689 as amended by Regulation (EU) 2026/1744 (Digital Omnibus on AI, OJ L 24.7.2026, in force
27 July 2026). 55 requirements, each with its source article, roles, risk class and application date.
Status: source review against EUR-Lex done on 11 December 2026 (see below); legal review by a qualified
person pending. Not legal advice; verify against the consolidated text on EUR-Lex.

The small `eu-ai-act-basic.oscal.yaml` stays as a quick starter; this pack is the complete one.

## Contents
| Group | Requirements |
|---|---|
| Chapter I – general provisions | AI literacy (Art. 4, as replaced), special categories of data for bias detection (new Art. 4a) |
| Chapter II – prohibited practices | Art. 5(1)(a)–(h), including the new bans on non-consensual intimate imagery and child sexual abuse material |
| Chapter III – classification | Safety component test (Art. 3(14), 6(1a)–(1c)), Annex III and Annex I classification |
| Chapter III – requirements | Risk management, data governance, technical documentation, logs, transparency, human oversight, accuracy, robustness and cybersecurity (Art. 9–15) |
| Chapter III – providers | Overview of provider obligations (Art. 16), quality management (Art. 17), documentation keeping (Art. 18), logs (Art. 19), corrective actions (Art. 20), cooperation with authorities (Art. 21), authorised representative (Art. 22), conformity assessment, declaration and CE marking, registration (Art. 43, 47–49) |
| Chapter III – importers and distributors | Art. 23, Art. 24 |
| Chapter III – value chain and deployers | Becoming a provider (Art. 25), deployer obligations (Art. 26), fundamental rights impact assessment (Art. 27) |
| Chapter IV – transparency | Art. 50(1)–(4) |
| Chapter V – general-purpose AI models | Systemic-risk classification and notification (Art. 51–52), Art. 53, authorised representative (Art. 54), Art. 55, codes of practice (Art. 56) |
| Chapter VI – testing in real-world conditions | Art. 60 (extended to Annex I Section A by the Omnibus), new Art. 60a (Annex I Section B), informed consent (Art. 61) |
| Chapter IX – post-market and remedies | Post-market monitoring (Art. 72), serious incidents (Art. 73), right to explanation (Art. 86) |
| Transitional provisions | Art. 111(2) and (4) |

## Key dates after the Omnibus
| Date | What applies |
|---|---|
| 2 February 2025 | Chapters I and II (literacy, prohibited practices) |
| 2 August 2025 | General-purpose AI models (Chapter V); older models by 2 August 2027 |
| 27 July 2026 | Omnibus in force: new Art. 4a, safety component definition, Art. 102–110 |
| 2 August 2026 | Transparency obligations (Art. 50) |
| 2 December 2026 | New bans in Art. 5(1)(ba) and (bb); Art. 50(2) for generative systems placed on the market before 2 August 2026 |
| 2 December 2027 | High-risk obligations for Annex III systems (Chapter III Sections 1–3) |
| 2 August 2028 | High-risk obligations for Annex I product systems |
| 2 August 2030 | Legacy high-risk systems used by public authorities |

Conformity assessment, declaration, CE marking and registration (Chapter III Section 5, Art. 40–49) and
post-market monitoring and incident reporting (Chapter IX) were not moved by the Omnibus. They apply
formally from 2 August 2026, but only to systems classified as high-risk – and the classification rules
apply from 2 December 2027 (Annex III) and 2 August 2028 (Annex I). The pack shows these effective dates.

## Relief for SMEs and small mid-caps (SMCs)
Simplified technical documentation (Art. 11(1)), proportionate quality management (Art. 17(2), Art. 63),
penalties that take economic viability into account (Art. 99). These are noted in the guidance of the
affected requirements.

## Crosswalks
Art. 50(2) and 50(4) relate to the China labelling pack, see [pack-cn-labelling.md](pack-cn-labelling.md).
Test results for Art. 15 and other requirements can be imported as evidence, see [evidence-import.md](evidence-import.md).

## Source review (11 December 2026)
Checked against Regulation (EU) 2026/1744 on EUR-Lex (OJ L, 24.7.2026). This is a technical source
review, not a legal opinion.

| Checked | Result |
|---|---|
| Application dates (Art. 113 as amended by point 40) | Chapters I–II from 2 February 2025; Art. 5(1)(ba), (bb), (1a), (1b) from 2 December 2026; Chapter III Sections 1–3 from 2 December 2027 (Annex III) and 2 August 2028 (Annex I); Art. 102–110 from 27 July 2026 – all controls consistent |
| Art. 10 (point 9) | Para. 1 replaced (training, validation and testing data sets meet Art. 10(2)–(4) and Art. 4a(1)); para. 5 deleted; para. 6 replaced (without training, criteria apply only to testing data sets) – statement updated |
| Point numbers of the Omnibus | Corrected: Art. 10 = point 9, Art. 11 = 10, Art. 17 = 11, Art. 25 = 12, Art. 27 = 13 |
| Art. 5(1a) and (1b) | Scope of the new bans added to the guidance (intended purpose or foreseeable outcome without safeguards; definition of manipulation) |
| Art. 50(2), Art. 111(4) | Roles corrected: providers of AI systems (incl. general-purpose AI systems), not providers of GPAI models |
| Not amended by the Omnibus | Art. 16, 18–24, 49, 51–55, 61, 73, 86 – used as in Regulation (EU) 2024/1689 |
| Amended and added in v0.2.0 | Art. 56(6) (point 21), Art. 60 (point 24), new Art. 60a (point 25), Annex I: Machinery Regulation moved to Section B (point 41), Art. 2(13) (point 3) noted in the Annex I classification |

## Checklist for the legal review
Reviewers are welcome – please open an issue or write to contact@openstatera.org.
1. Effective dates of Section 5 (Art. 43–49) and Chapter IX (Art. 72–73): is "formally 2 August 2026,
   effective with classification" the right reading, also for the transitional rules in Art. 111?
2. Art. 25: roles and the exemption for free and open-source tools in Art. 25(4) as amended.
3. Art. 26 and Art. 27: completeness for public bodies (Gemeinden), including registration of use (Art. 49(3)).
4. Art. 4a(1)(a)–(f): conditions summarised correctly; relation to GDPR Art. 9.
5. Art. 73 deadlines (15 / 10 / 2 days) and the order of notification for deployers.
6. Wording of all statements: no requirement narrower or broader than the regulation.
7. Art. 60 (extended to Annex I Section A) and new Art. 60a: application date and relation to national frameworks.

Each reviewed requirement gets a note in the pack's change log with reviewer and date.

