$ErrorActionPreference = 'Stop'
$baseUrl = 'http://127.0.0.1:8787'

function Test-CityFixServer {
  try {
    $health = Invoke-RestMethod -Uri "$baseUrl/api/health" -TimeoutSec 1
    return [bool]$health.ok
  } catch {
    return $false
  }
}

if (-not (Test-CityFixServer)) {
  $node = Get-Command node -ErrorAction SilentlyContinue
  if (-not $node) { throw 'Install Node.js 24 or newer to run the CityFix database.' }
  $versionText = (& $node.Source --version).Trim()
  if ($versionText -notmatch '^v?(\d+)\.') { throw 'Could not read the Node.js version.' }
  if ([int]$Matches[1] -lt 24) { throw 'Install Node.js 24 or newer to run the CityFix database.' }
  Start-Process -FilePath $node.Source -ArgumentList 'server.cjs' -WorkingDirectory $PSScriptRoot -WindowStyle Hidden

  $ready = $false
  for ($attempt = 0; $attempt -lt 20; $attempt++) {
    Start-Sleep -Milliseconds 300
    if (Test-CityFixServer) { $ready = $true; break }
  }
  if (-not $ready) { throw 'CityFix did not start. Check that port 8787 is available.' }
}

Start-Process 'http://localhost:8787/'
