# Deployment (sovereign, offline)

English | [中文](README.cn.md)

1. Mirror the images into your own registry: `boarding/scripts/mirror-images.sh <registry> <version>`
   (CISO Assistant backend, frontend, mcp; Qdrant; Caddy – community images only).
2. Copy `.env.example` to `.env`, set `REGISTRY` and a pinned `L0_VERSION`.
3. Start L0 with the upstream compose file plus `compose.sovereign.yml`.
4. Run `boarding/scripts/offline-check.sh` – no container may reach the internet.
5. Build OpenStatera (`npm ci && npm run build`) from your npm mirror.
6. Agents connect via MCP (`docs/chen-mcp.md`); approvals with `openstatera-approve`.

API paths in `policy.example.json` and in the adapters follow the CISO Assistant REST API
and must be verified against your installed version.

## Isolated local prototype
For a first test on a workstation, add `compose.prototype.yml` as a third file: own compose project
`openstatera-proto`, own container names (`osp-…`), own data folder, non-standard ports on 127.0.0.1
only (UI 18443, registry 15000). Settings in `prototype.env`; steps in `boarding/06_local_prototype.md`,
helper `boarding/scripts/prototype.ps1`.
