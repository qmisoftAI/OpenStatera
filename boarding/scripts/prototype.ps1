# SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
# Isolated local prototype (Windows PowerShell). Usage from the repository root:
#   .\boarding\scripts\prototype.ps1 registry|start|admin|status|logs|stop|reset
# Settings: deploy\prototype.env (copy of deploy\prototype.env.example).
# Upstream compose file: set $env:OSP_L0_DIR to your CISO Assistant v4.4.0 checkout.
param([Parameter(Mandatory = $true)][ValidateSet("registry", "start", "admin", "status", "logs", "stop", "reset")][string]$Cmd)
$ErrorActionPreference = "Stop"
$Repo    = (Resolve-Path "$PSScriptRoot\..\..").Path
$EnvFile = Join-Path $Repo "deploy\prototype.env"
$L0Dir   = if ($env:OSP_L0_DIR) { $env:OSP_L0_DIR } else { "G:\AI\L0\ciso-assistant" }
$Project = "openstatera-proto"
if (-not (Test-Path $EnvFile)) { throw "Missing $EnvFile - copy deploy\prototype.env.example first." }
$cfg = @{}; Get-Content $EnvFile | Where-Object { $_ -match '^\s*[A-Z_]+=' } | ForEach-Object { $k, $v = $_ -split '=', 2; $cfg[$k.Trim()] = $v.Trim() }
$Compose = @("compose", "-p", $Project, "--env-file", $EnvFile,
  "-f", (Join-Path $L0Dir "docker-compose.yml"),
  "-f", (Join-Path $Repo "deploy\compose.sovereign.yml"),
  "-f", (Join-Path $Repo "deploy\compose.prototype.yml"))
switch ($Cmd) {
  "registry" {   # own registry on a non-standard port, 127.0.0.1 only, own storage folder
    $port = ($cfg["REGISTRY"] -split ':')[1]
    $store = Join-Path (Split-Path $cfg["OSP_DATA_DIR"]) "openstatera-proto-registry"
    docker run -d --name osp-registry --restart unless-stopped -p "127.0.0.1:${port}:5000" -v "${store}:/var/lib/registry" registry:2
  }
  "start"  { New-Item -ItemType Directory -Force -Path (Join-Path $cfg["OSP_DATA_DIR"] "db"), (Join-Path $cfg["OSP_DATA_DIR"] "qdrant") | Out-Null
             docker @Compose up -d; docker @Compose ps }
  "admin"  { docker @Compose exec backend python manage.py createsuperuser }
  "status" { docker @Compose ps }
  "logs"   { docker @Compose logs --tail 100 backend }
  "stop"   { docker @Compose down }
  "reset"  { docker @Compose down; Write-Host "Data stays in $($cfg['OSP_DATA_DIR']) - delete that folder for a clean start." }
}
