#!/usr/bin/env bash
# Pull images once and push them to an own registry (run online, once).
# Usage: ./mirror-images.sh <own-registry-host:port> <version>
#   e.g. ./mirror-images.sh registry.local:5000 v4.4.0
# Mirrors exactly the images of CISO Assistant's docker-compose.yml (checked 2026-12-06).
# Only the AGPL community images are allowed – images directly under ghcr.io/intuitem/
# (outside ciso-assistant-community/) are under intuitem's commercial licence.
set -euo pipefail
REG="${1:?own registry, e.g. registry.local:5000}"; VER="${2:?CISO Assistant release, e.g. v4.4.0}"
IMAGES=(
  "ghcr.io/intuitem/ciso-assistant-community/backend:$VER"
  "ghcr.io/intuitem/ciso-assistant-community/frontend:$VER"
  "ghcr.io/intuitem/ciso-assistant-community/mcp:$VER"
  "docker.io/qdrant/qdrant:${QDRANT_VERSION:-v1.19.1}"
  "docker.io/library/caddy:${CADDY_VERSION:-2.11.4}"
)
for IMG in "${IMAGES[@]}"; do
  case "$IMG" in
    ghcr.io/intuitem/ciso-assistant-community/*) ;;
    ghcr.io/intuitem/*) echo "refused (commercial image): $IMG" >&2; exit 1 ;;
  esac
  TARGET="$REG/${IMG#*/}"      # keep the path, drop the source registry host
  docker pull "$IMG"
  docker tag  "$IMG" "$TARGET"
  docker push "$TARGET"
  echo "mirrored $IMG -> $TARGET"
done
