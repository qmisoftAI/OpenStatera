# Contributing

English | [中文](CONTRIBUTING.cn.md)

1. Read `LICENSING.md`. Contributions are accepted under the **Developer Certificate of Origin**:
   sign off every commit (`git commit -s` adds `Signed-off-by: Name <email>`). Code is contributed
   under Apache-2.0, packs under CC BY-SA 4.0. No CLA.
2. Keep the boundaries: no CISO Assistant code; talk to it only via REST API or MCP (`npm run check:boundaries`).
3. Clean-room: no code, UI, templates or texts from other governance products; no copyrighted standard texts.
4. Sovereignty: no new runtime dependency on US cloud services, telemetry or
   update checks (see `docs/sovereignty.md`). New npm dependencies need a short
   justification in the pull request (origin, licence, network behaviour).
5. New content follows `docs/content-workflow.md` and the OSCAL profile rules.
6. Every source file starts with its SPDX header (`npm run check:headers`).
7. `npm test` must pass.
8. Documentation is bilingual: every change to an English `*.md` file also updates its Chinese translation `*.cn.md` (Simplified Chinese). English is the reference version. Exception: working notes in `concepts/` and `boarding/` are English only.
9. Changes to the agent integration standard (`docs/agent-integration.md`) are proposed and discussed as public issues first.
