# 01 – Spike plan (1–2 days)

## Setup
- [ ] Clone ciso-assistant-community into a separate folder (not next to VerifyWise material in any agent context)
- [ ] Read its docker-compose / install docs; note every image and external URL
- [ ] Run once online (reference run), create admin user, load ISO 27001 + EU AI Act libraries

## Gate 1 – AI Act framework current
- [ ] Work through `02_ai_act_framework_check.md`
- Pass: all Omnibus items present, or gaps small enough to fix upstream in ≤ 2 days

## Gate 2 – fully offline
- [ ] Work through `03_offline_test.md`
- Pass: starts, login works, libraries load, assessment + evidence upload work,
  no outgoing connection attempts in the logs (or all blocked without errors),
  local AI engine answers via own model server

## Extra checks (record, not blocking)
- [ ] REST API: create a framework/library, read requirements, attach evidence
- [ ] Adding a custom library (YAML) – format and import path
- [ ] UI languages (German? Chinese?)
- [ ] Backup/restore of the database
- [ ] Resource usage on own hardware

## Result log
| Date | Gate | Result | Notes |
|---|---|---|---|
| | 1 – AI Act current | | |
| | 2 – offline | | |
| | Decision | | lean plan holds / adjust |
