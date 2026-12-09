# SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-OpenStatera-Commercial
# Basic offline checks for the isolated prototype (Windows PowerShell 5.1). Same checks as offline-check.sh.
# Usage: .\boarding\scripts\offline-check.ps1 [-Url https://localhost:18443] [-Project openstatera-proto]
param([string]$Url = "https://localhost:18443", [string]$Project = "openstatera-proto")
$fails = 0
function Pass($m) { Write-Host "PASS  $m" }
function Fail($m) { Write-Host "FAIL  $m"; $script:fails++ }
$scope = "label=com.docker.compose.project=$Project"

# 1. no internet from inside the backend container (failure = good)
$back = docker ps --filter $scope --format "{{.Names}}" | Where-Object { $_ -match "backend" } | Select-Object -First 1
if ($back) {
  docker exec $back python3 -c "import urllib.request; urllib.request.urlopen('https://example.com', timeout=5)" 2>$null | Out-Null
  if ($LASTEXITCODE -eq 0) { Fail "backend container can reach the internet" } else { Pass "backend container has no internet route" }
} else { Fail "no backend container found" }

# 2. UI and API respond (self-signed certificate accepted for this local check only)
function Status($u) {
  try {
    if ($PSVersionTable.PSVersion.Major -ge 6) { return (Invoke-WebRequest -Uri $u -SkipCertificateCheck -UseBasicParsing -TimeoutSec 10 -MaximumRedirection 0 -ErrorAction Stop).StatusCode }
    [System.Net.ServicePointManager]::ServerCertificateValidationCallback = { $true }
    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12
    return (Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 10 -MaximumRedirection 0 -ErrorAction Stop).StatusCode
  } catch { if ($_.Exception.Response) { return [int]$_.Exception.Response.StatusCode } else { return 0 } }
  finally { if ($PSVersionTable.PSVersion.Major -lt 6) { [System.Net.ServicePointManager]::ServerCertificateValidationCallback = $null } }
}
if (@(200, 301, 302) -contains (Status $Url)) { Pass "frontend responds" } else { Fail "frontend" }
if (@(200, 401, 403) -contains (Status "$Url/api/")) { Pass "API responds" } else { Fail "API" }

# 3. images only from own registry
$foreign = docker ps --filter $scope --format "{{.Image}}" | Where-Object { $_ -notmatch "^(registry\.local|localhost)" }
if ($foreign) { $foreign | ForEach-Object { Write-Host "      $_" }; Fail "containers use foreign registries" } else { Pass "all images from own registry" }

# 4. scan logs for outgoing connection attempts (information only)
docker ps --filter $scope --format "{{.Names}}" | ForEach-Object {
  $c = $_
  docker logs $c 2>&1 | Select-String -Pattern "https?://[a-z0-9.-]+\.(com|io|net|org)" |
    Where-Object { $_ -notmatch "localhost|registry\.local" } | Select-Object -First 3 | ForEach-Object { Write-Host "INFO  ${c}: $_" }
}
Write-Host "Manual: login, load library, run assessment, upload evidence, test AI function."
Write-Host "Automated failures: $fails"
exit $fails
