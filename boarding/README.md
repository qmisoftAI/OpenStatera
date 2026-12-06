# Boarding – first test of the CISO Assistant core

Goal: confirm that CISO Assistant (L0, intuitem, AGPL-3.0) can serve as the tested
core of OpenStatera before any own code is written.

Why this core: maintained by ~100 contributors and in real use. Our own work
shrinks to what makes OpenStatera different: open Asian packs, agent gateway,
document generators, sovereign setup.

## Two gates (both must pass)
1. **AI Act framework current?** → `02_ai_act_framework_check.md`
2. **Runs fully offline?** → `03_offline_test.md` + `scripts/`

If both pass: lean plan holds → start the China labelling pack
(GB 45438-2025) as first open community pack → `04_next_china_labelling_pack.md`.

## Files
| File | Content |
|---|---|
| `01_spike_plan.md` | Day plan, pass/fail criteria, result log |
| `02_ai_act_framework_check.md` | Checklist vs. AI Omnibus (Reg. (EU) 2026/1744) |
| `03_offline_test.md` | Registry mirror, network isolation, local model server |
| `04_next_china_labelling_pack.md` | First open community pack, scope and sources |
| `05_chen_direct_on_L0.md` | Attach Chen to CISO Assistant's own MCP server (read-only user) |
| `06_local_prototype.md` | First local prototype: pack → converter → CISO Assistant → MCP |
| `scripts/mirror-images.sh` | Pull images once, push to own registry |
| `scripts/offline-check.sh` | Start without internet and check basic functions |

Sources / repos: github.com/intuitem/ciso-assistant-community ·
intuitem.gitbook.io/ciso-assistant
