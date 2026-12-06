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
| 2026-12-06 | 1 – AI Act current | Gaps found | The bundled AI Act library predates the Digital Omnibus on AI (Reg. (EU) 2026/1744). OpenStatera content follows the amended text. |
| 2026-12-06 | 2 – offline, step 1 inventory | **Promising** (runtime test pending) | Images: `ghcr.io/intuitem/ciso-assistant-community/{backend,frontend,mcp}`, `qdrant/qdrant:v1.19.1`, `caddy:2.11.4`; upstream uses `pull_policy: always` and `DJANGO_DEBUG=True` → overridden in `deploy/compose.sovereign.yml`. No telemetry/update check found in code scan; external endpoints only for optional integrations (Microsoft/Google mail, AWS/Azure storage – off by default). AI: Ollama or OpenAI-compatible local endpoint configurable; embeddings baked into the image with `HF_HUB_OFFLINE=1`. Latest release v4.4.0. |
| | 2 – offline, steps 2–5 | open | Needs Docker (run on the workstation) |
| 2026-12-06 | Decision | Lean plan holds | Core platform confirmed so far; regulatory content is maintained in OpenStatera packs. Offline run (gate 2, steps 2–5) pending. |
