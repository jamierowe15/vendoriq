# SPDX-License-Identifier: MIT
# AI Suite configuration: shared internal key, AI service URL, Legal portal sign-in settings.
# Safe to run again: it never overwrites a key that is already set.
param([string]$Repo = (Resolve-Path "$PSScriptRoot\..\..").Path)
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)   # no BOM (dotenv would misread the first key)

function Get-EnvValue([string]$File, [string]$Key) {
  if (Test-Path $File) {
    foreach ($line in [IO.File]::ReadAllLines($File)) {
      if ($line -match "^\s*$Key\s*=\s*(.*)$") { return $Matches[1].Trim() }
    }
  }
  return ''
}

function Set-EnvValue([string]$File, [string]$Key, [string]$Value) {
  $lines = New-Object System.Collections.Generic.List[string]
  if (Test-Path $File) { $lines.AddRange([string[]][IO.File]::ReadAllLines($File)) }
  $found = $false
  for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match "^\s*$Key\s*=") { $lines[$i] = "$Key=$Value"; $found = $true }
  }
  if (-not $found) { $lines.Add("$Key=$Value") }
  [IO.File]::WriteAllLines($File, $lines, $utf8)
}

$serverEnv = Join-Path $Repo 'server\.env'
$aiEnv     = Join-Path $Repo 'ai-service\.env'
$clientEnv = Join-Path $Repo 'client\.env.local'
$portalCfg = Join-Path $Repo 'legal-portal\public\config.json'

if (-not (Test-Path $serverEnv)) {
  Copy-Item (Join-Path $Repo 'server\.env.example') $serverEnv
  Write-Host '  Created server\.env from the example (fill in your DB and Entra ID values before running the API).'
}

$key = Get-EnvValue $serverEnv 'AI_SERVICE_KEY'
if (-not $key) {
  $bytes = New-Object byte[] 32
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  $key = -join ($bytes | ForEach-Object { $_.ToString('x2') })
  Set-EnvValue $serverEnv 'AI_SERVICE_KEY' $key
  Write-Host '  Generated a new AI_SERVICE_KEY in server\.env'
}
if (-not (Get-EnvValue $serverEnv 'AI_SERVICE_URL')) { Set-EnvValue $serverEnv 'AI_SERVICE_URL' 'http://127.0.0.1:8001' }
Set-EnvValue $aiEnv 'AI_SERVICE_KEY' $key
Write-Host '  ai-service\.env uses the same AI_SERVICE_KEY'

$cfg = [ordered]@{
  tenantId    = (Get-EnvValue $clientEnv 'VITE_TENANT_ID')
  spaClientId = (Get-EnvValue $clientEnv 'VITE_SPA_CLIENT_ID')
  apiClientId = (Get-EnvValue $clientEnv 'VITE_API_CLIENT_ID')
  apiUrl      = ''
}
[IO.File]::WriteAllText($portalCfg, ($cfg | ConvertTo-Json), $utf8)
if ($cfg.tenantId) { Write-Host '  legal-portal\public\config.json written from client\.env.local' }
else { Write-Host '  client\.env.local has no Entra IDs yet: the Legal portal will offer demo mode only' }

if ((Test-Path $clientEnv) -and -not (Get-EnvValue $clientEnv 'VITE_LEGAL_PORTAL_URL')) {
  Set-EnvValue $clientEnv 'VITE_LEGAL_PORTAL_URL' 'http://localhost:4200/legal/'
}
