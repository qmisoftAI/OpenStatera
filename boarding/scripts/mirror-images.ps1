# SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
# Pull images once and push them to an own registry (run online, once). Windows PowerShell 5.1.
# Usage: .\boarding\scripts\mirror-images.ps1 -Registry localhost:15000 -Version v4.4.0
# Same images as mirror-images.sh. Only the AGPL community images are allowed - images directly under
# ghcr.io/intuitem/ (outside ciso-assistant-community/) are under intuitem's commercial licence.
param(
  [Parameter(Mandatory = $true)][string]$Registry,
  [Parameter(Mandatory = $true)][string]$Version
)
$ErrorActionPreference = "Stop"
$qdrant = if ($env:QDRANT_VERSION) { $env:QDRANT_VERSION } else { "v1.19.1" }
$caddy  = if ($env:CADDY_VERSION)  { $env:CADDY_VERSION }  else { "2.11.4" }
$images = @(
  "ghcr.io/intuitem/ciso-assistant-community/backend:$Version",
  "ghcr.io/intuitem/ciso-assistant-community/frontend:$Version",
  "ghcr.io/intuitem/ciso-assistant-community/mcp:$Version",
  "docker.io/qdrant/qdrant:$qdrant",
  "docker.io/library/caddy:$caddy"
)
foreach ($img in $images) {
  if ($img -like "ghcr.io/intuitem/*" -and $img -notlike "ghcr.io/intuitem/ciso-assistant-community/*") {
    throw "refused (commercial image): $img"
  }
  $target = "$Registry/" + $img.Substring($img.IndexOf('/') + 1)   # keep the path, drop the source registry host
  docker pull $img;           if ($LASTEXITCODE -ne 0) { throw "pull failed: $img" }
  docker tag $img $target;    if ($LASTEXITCODE -ne 0) { throw "tag failed: $img" }
  docker push $target;        if ($LASTEXITCODE -ne 0) { throw "push failed: $target" }
  Write-Host "mirrored $img -> $target"
}
