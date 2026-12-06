# 06 – First local prototype

Goal: one workstation runs the whole chain offline –
**OSCAL pack → converter → CISO Assistant (L0) → MCP query** – with the free EU AI Act basic pack.

Prerequisite: gate 2 run (`03_offline_test.md`) – CISO Assistant is up at `https://localhost:8443`
with `deploy/compose.sovereign.yml`.

## 1. Build OpenStatera
```bash
cd OpenStatera.github
npm ci            # from your npm mirror (see .npmrc) – once online is fine for the prototype
npm test          # 23 tests must pass
```

## 2. Service user and token in CISO Assistant
1. Create a user `openstatera` with the rights to add and load libraries (root folder).
2. Create a personal access token for it in its user settings.
3. Trust Caddy's local certificate (self-signed, `tls internal`):
   `NODE_EXTRA_CA_CERTS=<ciso-assistant>/db/caddy/pki/authorities/local/root.crt`

## 3. Convert and install the pack
```bash
export OPENSTATERA_L0_URL=https://localhost:8443
export OPENSTATERA_L0_TOKEN=<token>
export NODE_EXTRA_CA_CERTS=<ciso-assistant>/db/caddy/pki/authorities/local/root.crt

node community/packages/converter/dist/src/cli.js \
  community/packs/eu-ai-act-basic.oscal.yaml eu-ai-act-basic.library.yaml eu-ai-act-basic
node community/packages/l0-adapter/dist/src/cli.js install eu-ai-act-basic.library.yaml
node community/packages/l0-adapter/dist/src/cli.js frameworks   # the pack must be listed
```
PowerShell: set variables with `$env:OPENSTATERA_L0_URL = "https://localhost:8443"` etc.

## 4. Use it in CISO Assistant
- The framework "EU AI Act basic" appears next to the built-in libraries.
- Start a compliance assessment on it; role, risk class and application date of each requirement
  are shown in the requirement's annotation.

## 5. Query it as an agent (MCP, read-only)
```bash
OPENSTATERA_CATALOG_DIR=community/packs node community/packages/mcp-readonly/dist/src/main.js
```
Connect an MCP client (e.g. a local agent) – see `docs/chen-mcp.md`. Ask for requirements by
jurisdiction, role or obligation type.

## Pass criteria
| Check | Result |
|---|---|
| `npm test` green | |
| Pack installed via API (`install`) without errors | |
| Framework listed (`frameworks`) and visible in the UI | |
| Assessment on the pack can be created, evidence attached | |
| MCP server answers a query for jurisdiction EU | |
| Still no outgoing connections (`scripts/offline-check.sh`) | |

## Notes
- API paths used: `POST /api/stored-libraries/upload/`, `POST /api/stored-libraries/{urn}/import/`,
  `GET /api/frameworks/` (CISO Assistant v4.4.0).
- Paid packs are installed the same way after signature check (`openstatera-pack import`).
