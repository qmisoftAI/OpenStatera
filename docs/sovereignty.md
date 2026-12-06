<!-- SPDX-License-Identifier: CC-BY-4.0 -->
# Sovereignty rule – no US runtime dependencies

English | [中文](sovereignty.cn.md)

**Tier A – forbidden at runtime:** US cloud/SaaS/model APIs, telemetry, update checks,
registries pulled at runtime (Docker Hub, npm, GitHub), US CDNs/fonts/analytics,
components owned by US companies that can change their terms.

**Tier B – open decision:** US-origin open-source code (Node.js, TypeScript compiler at
build time, Angular, Ollama). Proposed: allowed only if self-hosted, mirrored, without
network calls to the originator, and replaceable.

**Specifications are not dependencies:** OSCAL (NIST), MCP and A2A (AAIF / Linux
Foundation) are used as formats/protocols only.

## What this repository does
- Runtime dependencies: Node.js built-ins and `yaml` (ISC licence, maintained in Finland).
- MCP implemented without SDK. No HTTP calls except to the configured L0 host (allowlist).
- `.npmrc` prepared for an own registry mirror; `deploy/` uses an own container registry
  and an internal Docker network without internet route.
- Local models only (llama.cpp server / LocalAI behind an OpenAI-compatible local endpoint).
