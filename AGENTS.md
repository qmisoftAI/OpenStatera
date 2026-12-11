# AGENTS.md – instructions for coding agents

English | [中文](AGENTS.cn.md)

Project: OpenStatera – Open Governance Architecture for AI (EU AI Act + Asian requirements).
Read `LICENSING.md`, `docs/architecture.md` and `docs/sovereignty.md` before changing code.

## Hard rules
1. **Licence**: all code is Apache-2.0, open packs CC BY-SA 4.0 (`LICENSING.md`). There is no enterprise
   code in this repository; commercial modules of companies live elsewhere and use only the open interfaces.
2. **CISO Assistant (L0)** is a separate program: talk to it only via REST API or MCP.
   Never copy, import or patch its code; never use its `enterprise/` directory.
3. **Clean room**: never use VerifyWise code, UI, templates or texts. Do not read the
   sibling folders `../VerifyWise` or `../VerifyWise.7z`.
4. **Sovereignty**: no US cloud services, model APIs, telemetry, update checks or CDNs at
   runtime. New npm dependencies need a justification (origin, licence, network behaviour).
5. **Headers**: every source file starts with its SPDX header – `Apache-2.0` for code, `CC-BY-SA-4.0` for packs (`npm run check:headers`).
6. **Content**: OSCAL catalogs with our namespace `https://openstatera.org/ns/oscal/1.0`;
   extend only via props/parts/links; new names go to `docs/ns/oscal/1.0.md` first.
   Own wording from official sources; never copy licensed standard texts (ISO, EN, GB/T).
7. Agents propose, humans approve: no feature may let an agent change governance data
   without the approval queue.

## Commands
- `npm install` (from your registry mirror) · `npm test` · `npm run check:headers` · `npm run check:boundaries`

## Style
TypeScript (ESM, Node ≥ 22, strict). Small dependency-free modules. Tests with `node:test`.
