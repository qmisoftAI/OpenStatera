# China labelling pack – crosswalk and evidence checklist

English | [中文](pack-cn-labelling.cn.md)

Pack: `community/packs/cn-gb45438-labelling.oscal.yaml` (v0.3, draft, CC BY-SA 4.0).
Sources: Measures for Labelling AI-Generated and Synthetic Content (in force 1 September 2025) and the
mandatory national standard GB 45438-2025, whose technical requirements are described in our own words (no standard text reproduced). Not legal advice.
Status: native-speaker legal review pending – reviewers welcome (open an issue).

## Controls
| Control | Role | What it requires |
|---|---|---|
| `cn-lbl-scope-check` | all | Decide whether the measures apply and which roles you hold |
| `cn-lbl-explicit` | generation service provider | Visible labels per content type; kept on download and export |
| `cn-lbl-implicit` | generation service provider | Metadata label: AI-generated, provider name or code, content ID |
| `cn-lbl-user-agreement` | generation service provider | Labelling explained in the user agreement |
| `cn-lbl-unlabelled-request` | generation service provider | Unlabelled output only under agreed terms; logs for at least 6 months |
| `cn-lbl-filing` | provider, platform | Labelling material in algorithm filing and security assessment |
| `cn-lbl-platform-verify` | content platform | Check metadata; notices for confirmed, declared and suspected AI content |
| `cn-lbl-app-review` | app distribution platform | Check labelling material when listing apps |
| `cn-lbl-user-declare` | user | Declare AI content when publishing |
| `cn-lbl-no-tampering` | everyone | No removal, falsification or concealment of labels |

## Technical requirements of GB 45438-2025 (since v0.2)
Nested under the duties above, in our own words; metadata field names are used for interoperability only.

| Control | Parent | What it requires |
|---|---|---|
| `cn-lbl-explicit-text` | explicit | Text notice with an AI element and a generation element, or an "AI" superscript; beginning, end or suitable middle position |
| `cn-lbl-explicit-image` | explicit | Text notice at an edge or corner; text height at least 5 % of the shortest side |
| `cn-lbl-explicit-audio` | explicit | Spoken notice or the rhythm short-long-short-short (Morse "AI"); per interaction round for assistants |
| `cn-lbl-explicit-video` | explicit | Text notice on the opening frame, edge or corner, at least 5 % text height, at least 2 seconds |
| `cn-lbl-explicit-scene` | explicit | Text notice on the opening view of a virtual scene, edge or corner, at least 5 % text height |
| `cn-lbl-explicit-interface` | explicit | Continuous text notice in interaction interfaces (near the content, top, bottom or background) |
| `cn-lbl-implicit-metadata` | implicit | One metadata label in an "AIGC" field with Label (1 / 2 / 3), ContentProducer, ProduceID, ContentPropagator, PropagateID; reserved integrity fields |
| `cn-lbl-implicit-watermark` | implicit | Watermarks inside the content are permitted, not required |
| `cn-lbl-platform-metadata` | platform-verify | Read the label before publishing, show the notice that matches its value, fill the dissemination fields, keep one label |

The mapping of the platform notices to the Label values is part of the legal review.

## TC260 practice guides (since v0.3)
In August 2025 TC260 published six practice guides that support GB 45438-2025: metadata labels for text, image,
audio and video files, protection of the metadata label, and a detection framework. They are non-binding guidance;
following them makes labels readable by other tools and platforms.

| Control | Parent | What it requires |
|---|---|---|
| `cn-lbl-implicit-format-image` | implicit | XMP namespace `http://www.tc260.org.cn/ns/AIGC/1.0/` (prefix TC260) with an AIGC element; JPEG/JPG, PNG, TIFF, WebP, HEIF/HEIC, GIF |
| `cn-lbl-implicit-format-video` | implicit | MP4/MOV: key AIGC in `moov.udta.meta`; MKV/WebM: SimpleTag AIGC; AVI: AIGC sub-chunk in LIST/INFO; FLV: AIGC in onMetaData; other formats: XMP fallback (guide TC260-PG-20257A) |
| `cn-lbl-implicit-format-audio` | implicit | Format-specific scheme from the audio guide, label readable with all five elements |
| `cn-lbl-implicit-format-text` | implicit | Format-specific scheme from the text guide for text delivered as files |
| `cn-lbl-implicit-protection` | implicit | Integrity data (hash or signature) in ReservedCode1 / ReservedCode2 as in the security protection guide |
| `cn-lbl-platform-detection` | platform-verify | Detect traces of AI generation in unlabelled, undeclared content along the detection framework; notice for suspected content |

There is no separate TC260 guide on service provider codes; use your registered name or a stable code you document.

## Crosswalk to the EU AI Act (Article 50)
Relationship types follow NIST IR 8477: *intersects* means the obligations overlap but neither fully covers the other.

| China control | EU AI Act | Relationship | Note |
|---|---|---|---|
| `cn-lbl-implicit` | Art. 50(2) machine-readable marking (`eu-aia-art50-2`) | intersects | Both require machine-readable marking; China fixes metadata fields, the EU requires effective, interoperable and robust solutions |
| `cn-lbl-explicit` | Art. 50(4) disclosure (`eu-aia-art50-4`) | intersects | China requires visible labels for defined cases; the EU requires deployers to disclose deep fakes and certain published texts |
| `cn-lbl-platform-verify` | – | no EU counterpart | Platform duties to verify and notify have no direct equivalent in Art. 50 |
| `cn-lbl-no-tampering` | Art. 50 (marking must stay effective) | intersects | The EU has no explicit tampering ban for third parties |

A formal OSCAL Mapping file follows with the mapping export on the roadmap; until then the catalog carries `rel: related` links.

## Evidence checklist
- Scope decision with roles, content types and channels, signed off
- Screenshots of explicit labels per content type and channel (web, app, API, export)
- Sample files with metadata dumps showing the implicit label fields
- Test record that labels survive your own export and conversion paths
- User agreement section on labelling
- Log extract for unlabelled-content requests and retention setting (≥ 6 months)
- Filing and assessment documents containing the labelling material
- For platforms: detection logic, the three notice variants, the declaration function
- Inventory of internal tools that could strip metadata, with the mitigation

In OpenStatera, agent tool calls that publish content or request unlabelled output can be routed through
the approval queue, so each decision is logged as evidence.
