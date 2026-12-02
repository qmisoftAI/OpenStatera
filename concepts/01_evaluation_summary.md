# 01 – Evaluation summary

**Date** 2026-12-01 · **Status** Concept · **Author** DI(FH) Herbert Schrank

## OpenStatera strategy for ISO/IEC 42001

Use OpenStatera’s existing CISO Assistant integration to pilot ISO/IEC 42001:2023 assessments. The OSCAL converter and REST adapter give OpenStatera a way to connect individual requirements to assessments, controls, and evidence. Starting with that integration lets the project evaluate whether its governance layer supports the full assessment workflow before investing in additional integrations. [OpenStatera architecture](https://github.com/qmisoftAI/OpenStatera/blob/main/docs/architecture.md)

Verify the framework’s Annex A coverage, then take one control through the Statement of Applicability (SoA) workflow. Record the applicability decision and rationale, capture implementation status, link supporting evidence, and export the record for review. Use the pilot to determine whether OpenStatera needs a separate reporting step to produce a reviewable SoA.

## Product goals

- Build an EU AI Act compliance platform that connects regulatory requirements to the controls and evidence maintained in a GRC system. Treat the EU AI Act and ISO/IEC 42001 as separate sources of requirements that can share controls where appropriate.
- Enable Chen, the project owner’s implementation of a personal agent, to query requirements securely through MCP. Use the existing read-only MCP interface for lookup and require human approval for agent-initiated writes if the enterprise gateway is deployed. [OpenStatera architecture](https://github.com/qmisoftAI/OpenStatera/blob/main/docs/architecture.md)
- Run inference locally through Ollama. Keep prompts, documents, and evidence within the deployment boundary and prevent transmission to external AI services, including US cloud AI providers.
- Keep the implementation consistent with VerifyWise’s license. Review license obligations before reusing any VerifyWise code or content.

## ISO/IEC 42001 backend comparison


| Area | CISO Assistant | Openlane |
|---|---|---|
| Framework content | Version 3.7.10 added an ISO/IEC 42001:2023 outline, including the annex. Frameworks are distributed as importable YAML libraries. [Maintainer confirmation](https://github.com/intuitem/ciso-assistant-community/issues/2224) | Lists ISO/IEC 42001:2023 in its catalog and supports mapping organizational controls to the standard. Exact clause and Annex A coverage remains unverified. [Framework page](https://www.theopenlane.io/product/frameworks/iso-42001/) |
| Assessment workflow | Creates one assessment record per requirement, with status, score, applied controls, and evidence. [Audit workflow](https://github.com/intuitem/ciso-assistant-community/blob/main/product-docs/concepts/audits.md) | Organizes work around compliance programs, control owners, policies, and evidence. Teams can reuse controls and evidence across frameworks. [Programs](https://docs.theopenlane.io/docs/platform/compliance-management/programs/overview) |
| Statement of Applicability (SoA) | The documented built-in SoA report covers ISO/IEC 27001. A dedicated ISO/IEC 42001 export remains unverified. [ISO-specific features](https://github.com/intuitem/ciso-assistant-community/blob/main/product-docs/features/framework-specific/iso.md) | A dedicated ISO/IEC 42001 SoA export remains unverified. [Framework page](https://www.theopenlane.io/product/frameworks/iso-42001/) |
| OpenStatera integration | Existing YAML converter and REST adapter. [Architecture](https://github.com/qmisoftAI/OpenStatera/blob/main/docs/architecture.md) | Requires a GraphQL connector and a mapping from OSCAL requirements to Openlane records. [GraphQL API](https://docs.theopenlane.io/docs/api/graph-api) |

## Openlane integration and cost

CISO Assistant is OpenStatera’s existing GRC backend and the target for the ISO/IEC 42001 pilot. Openlane is an optional future integration that requires a new connector. Deployments governed by OpenStatera’s sovereign runtime policy would use self-hosted Openlane. Cloud pricing is included for comparison. [Sovereignty policy](https://github.com/qmisoftAI/OpenStatera/blob/main/docs/sovereignty.md)

For an organization already using Openlane, the proposed connector would map OpenStatera’s OSCAL requirement IDs to Openlane control IDs and retrieve control status and linked evidence through GraphQL. An offline deployment would require a self-hosted Openlane instance. [Openlane GraphQL API](https://docs.theopenlane.io/docs/api/graph-api)

| Deployment | Cost and scope |
|---|---|
| Self-hosted | The core and console code are Apache-2.0. Budget for infrastructure and maintenance. Openlane offers free community support and paid vendor support for self-hosted deployments. [Core](https://github.com/theopenlane/core) · [Console](https://github.com/theopenlane/openlane-ui) · [Support](https://www.theopenlane.io/company/support) |
| Openlane Cloud | The published Compliance module price is $450 per month after a 30-day trial, with unlimited users and frameworks. Confirm pricing before procurement. [Pricing](https://www.theopenlane.io/pricing/) |

## Validation before adoption

1. Verify which clauses and Annex A controls are available in the framework for the target deployment.
2. Pilot one Annex A control. Record the applicability decision and rationale, capture implementation status, and link supporting evidence.
3. Export the pilot record in a format the auditor can review. Determine whether producing the full SoA requires a separate reporting step.
4. Revisit the Openlane option if reusing existing controls and evidence would justify building and maintaining the connector.

## Openlane repositories

| Repository | Purpose |
|---|---|
| [core](https://github.com/theopenlane/core) | Go backend, GraphQL API, workflows, and CLI source. |
| [openlane-ui](https://github.com/theopenlane/openlane-ui) | Next.js and TypeScript console and generated GraphQL client functions. The project identifies proprietary branding and assets separately. |
| [openlane-docs](https://github.com/theopenlane/openlane-docs) | Product and developer documentation. |
| [courier](https://github.com/theopenlane/courier) | Exports Openlane records to manifests and applies changes back. |
| [setup-openlane](https://github.com/theopenlane/setup-openlane) | GitHub Action for installing and configuring the Openlane CLI. |

## Responsibility boundary for future use cases

CISO Assistant is the system of record for compliance assessments and evidence. OpenStatera owns the AI-specific regulatory content and the rules for how agents access and act on it. The converter and REST adapter connect the two. [OpenStatera architecture](https://github.com/qmisoftAI/OpenStatera/blob/main/docs/architecture.md)

| Use case | CISO Assistant already provides | OpenStatera owns or needs to build |
|---|---|---|
| Assessments and remediation | Scoped audits, requirement-level assessments, applied controls, evidence, and findings. [Audits](https://github.com/intuitem/ciso-assistant-community/blob/main/product-docs/concepts/audits.md) · [Evidence](https://github.com/intuitem/ciso-assistant-community/blob/main/product-docs/concepts/evidence.md) | Maintain AI-specific obligation data in versioned OSCAL packs and map it to backend records. Build or validate applicability logic that accounts for jurisdiction, actor role, and system use. |
| Agent access and approval | The backend holds the assessment, control, and evidence records accessed through the adapter. | Expose requirement lookup to Chen through the existing read-only MCP interface. For agent-initiated writes, use the enterprise gateway’s policy checks, human approval queue, and audit log. |
| Future regulatory changes and deliverables | Importable framework libraries and reusable controls and evidence. [Libraries](https://github.com/intuitem/ciso-assistant-community/blob/main/product-docs/configuration/libraries/README.md) | Maintain jurisdiction-specific packs and traceable crosswalks. Develop AI-specific outputs such as Annex IV technical documentation and fundamental rights impact assessment drafts. Validate whether ISO/IEC 42001 SoA reporting needs a separate export. |

**Handoff example.** OpenStatera identifies an obligation for review and records the basis for its applicability. A human confirms the decision. CISO Assistant holds the resulting assessment, linked control, and supporting evidence. If Chen proposes a change, OpenStatera’s enterprise gateway handles the approval decision before the adapter writes to CISO Assistant. [OpenStatera architecture](https://github.com/qmisoftAI/OpenStatera/blob/main/docs/architecture.md)

## Final statement — readiness for future changes

ISO/IEC 42001:2023 is the current published edition as of 2 December 2026 and provides a baseline for OpenStatera’s AI management system assessments. OpenStatera’s proposed design can accommodate future changes by storing ISO/IEC 42001 and EU AI Act obligations as separately versioned OSCAL content. Keep the framework content and control mappings separate from application logic, and use the CISO Assistant adapter to connect requirements to assessments and evidence. [ISO catalogue](https://www.iso.org/standard/42001) · [OpenStatera architecture](https://github.com/qmisoftAI/OpenStatera/blob/main/docs/architecture.md)

When a standard or regulation changes, load the new version alongside the previous one. Pin each assessment to the framework version it used, and preserve the rationale for mappings to shared controls. This lets OpenStatera update either framework independently while retaining the evidence and decisions behind earlier assessments.

### How to demonstrate the design holds up

1. Record an Annex A applicability decision and its rationale, implementation status, and supporting evidence against the current framework version.
2. Load a test revision that changes a mapped requirement. Verify that the previous assessment still resolves to its original requirement, rationale, and evidence, and that a new assessment uses the revised version.
3. Export both assessment records for review, then update the EU AI Act content independently and confirm that the ISO assessment records remain intact.

Passing this test would demonstrate that OpenStatera can absorb a framework change without losing audit traceability. This is a validation criterion for the proposed design. The test has yet to be run.
