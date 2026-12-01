#!/usr/bin/env bash
# Pull images once and push them to an own registry (run online, once).
# Usage: ./mirror-images.sh <own-registry-host:port> <image1> [image2 ...]
# Take the image list from CISO Assistant's docker-compose file (step 1).
set -euo pipefail
REG="${1:?own registry, e.g. registry.local:5000}"; shift
for IMG in "$@"; do
  NAME="${IMG##*/}"            # e.g. backend:latest
  docker pull "$IMG"
  docker tag  "$IMG" "$REG/ciso-assistant/$NAME"
  docker push "$REG/ciso-assistant/$NAME"
  echo "mirrored $IMG -> $REG/ciso-assistant/$NAME"
done
