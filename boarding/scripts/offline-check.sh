#!/usr/bin/env bash
# Basic offline checks. Adjust URLs/ports to the CISO Assistant compose setup.
# Usage: ./offline-check.sh <frontend-url> <api-url>
# Only containers of one compose project are checked (default: openstatera-proto, set OSP_PROJECT).
set -uo pipefail
FE="${1:-https://localhost:18443}"; API="${2:-https://localhost:18443/api/}"
PROJECT="${OSP_PROJECT:-openstatera-proto}"; SCOPE="label=com.docker.compose.project=$PROJECT"
ok(){ echo "PASS  $*"; }; ko(){ echo "FAIL  $*"; FAILS=$((FAILS+1)); }; FAILS=0

# 1. no internet from inside the backend container (expect failure = good)
BACK=$(docker ps --filter "$SCOPE" --format '{{.Names}}' | grep -i backend | head -1)
if [ -n "$BACK" ]; then
  # the backend image has python3 but not necessarily curl
  if docker exec "$BACK" python3 -c "import urllib.request; urllib.request.urlopen('https://example.com', timeout=5)" >/dev/null 2>&1; then
    ko "backend container can reach the internet"
  else ok "backend container has no internet route"; fi
else ko "no backend container found"; fi

# 2. UI and API respond
curl -sk -m 10 -o /dev/null -w '%{http_code}' "$FE"  | grep -qE '^(200|301|302)$' && ok "frontend responds" || ko "frontend"
curl -sk -m 10 -o /dev/null -w '%{http_code}' "$API" | grep -qE '^(200|401|403)$' && ok "API responds"      || ko "API"

# 3. images only from own registry
docker ps --filter "$SCOPE" --format '{{.Image}}' | grep -vE '^(registry\.local|localhost)' && ko "containers use foreign registries (see above)" || ok "all images from own registry"

# 4. scan logs for outgoing connection attempts
docker ps --filter "$SCOPE" --format '{{.Names}}' | while read -r C; do
  docker logs "$C" 2>&1 | grep -iE 'https?://[a-z0-9.-]+\.(com|io|net|org)' | grep -viE 'localhost|registry\.local' | head -3 | sed "s/^/INFO  $C: /"
done
echo "Manual: login, load library, run assessment, upload evidence, test AI function."
echo "Automated failures: $FAILS"; exit $FAILS
