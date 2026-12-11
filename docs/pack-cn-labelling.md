# China labelling pack – crosswalk and evidence checklist

English | [中文](pack-cn-labelling.cn.md)

Pack: `community/packs/cn-gb45438-labelling.oscal.yaml` (v0.1, draft, CC BY-SA 4.0).
Sources: Measures for Labelling AI-Generated and Synthetic Content (in force 1 September 2025) and the
mandatory national standard GB 45438-2025, referenced by identifier only. Not legal advice.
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

## Crosswalk to the EU AI Act (Article 50)
Relationship types follow NIST IR 8477: *intersects* means the obligations overlap but neither fully covers the other.

| China control | EU AI Act | Relationship | Note |
|---|---|---|---|
| `cn-lbl-implicit` | Art. 50(2) machine-readable marking (`eu-aia-art50-marking`) | intersects | Both require machine-readable marking; China fixes metadata fields, the EU requires effective, interoperable and robust solutions |
| `cn-lbl-explicit` | Art. 50(2) and 50(4) disclosure | intersects | China requires visible labels for defined cases; the EU requires deployers to disclose deep fakes and certain published texts |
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
