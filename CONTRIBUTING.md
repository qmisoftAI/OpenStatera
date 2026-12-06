# Contributing

English | [中文](CONTRIBUTING.cn.md)

1. Read `LICENSING.md`. Code contributions require the CLA (`CLA.md`); contributions to open
   content (`community/packs/`, CC BY-SA 4.0) need only a DCO sign-off (`Signed-off-by:`).
2. Keep the separation rules: no L0 code, `enterprise/` never imports `community/`.
3. Clean-room: no code, UI, templates or texts from other governance products; no copyrighted standard texts.
4. Sovereignty: no new runtime dependency on US cloud services, telemetry or
   update checks (see `docs/sovereignty.md`). New npm dependencies need a short
   justification in the pull request (origin, licence, network behaviour).
5. New content follows `docs/content-workflow.md` and the OSCAL profile rules.
6. Every source file starts with the SPDX header of its layer.
7. `npm test` must pass.
8. Documentation is bilingual: every change to an English `*.md` file also updates its Chinese translation `*.cn.md` (Simplified Chinese). English is the reference version. Exception: working notes in `concepts/` and `boarding/` are English only.
