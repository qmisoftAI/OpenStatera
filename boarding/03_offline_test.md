# 03 – Gate 2: Does it run fully offline?

Rule: no US tools or cloud services as runtime dependency, no internet needed at runtime.

## Step 1 – Inventory (online, once)
- [ ] List all images in their docker-compose file(s)
- [ ] Search config/env for external URLs (update checks, telemetry, CDNs, fonts, mail, AI endpoints)
- [ ] Note which images come from Docker Hub / ghcr.io

## Step 2 – Mirror images (online, once)
- [ ] Run own registry (e.g. `registry:2` image, or Forgejo/Gitea package registry)
- [ ] `scripts/mirror-images.sh` – pull once, retag, push to own registry
- [ ] Change compose to use only own registry names

## Step 3 – Isolate network
- [ ] Docker network with `internal: true` (no route to the internet), or firewall rule blocking egress for the containers
- [ ] Disable telemetry/update settings found in step 1

## Step 4 – Local AI engine
- [ ] Point its AI settings to own model server (OpenAI-compatible local endpoint: llama.cpp server / LocalAI; Ollama only if Tier B accepted)
- [ ] Model: e.g. Qwen (local)
- [ ] Test one AI-assisted function

## Step 5 – Run `scripts/offline-check.sh`
- [ ] Containers start
- [ ] Web UI and API respond
- [ ] Login, library load, assessment, evidence upload work
- [ ] Logs show no successful outgoing connections

Pass = all boxes in step 5 ticked.
