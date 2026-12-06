# ============================================================
#  NEXUS – automatická inštalácia na novom Windows PC
#  Spustenie (PowerShell):
#    irm https://raw.githubusercontent.com/tobiaspavliga/forma-fitness/main/scripts/setup.ps1 | iex
#  1) nainštaluje Git, Node.js a VS Code (cez winget), ak chýbajú
#  2) stiahne projekt do Dokumenty\forma-fitness (alebo stiahne novinky, ak už existuje)
#  3) nainštaluje knižnice (npm install), otvorí VS Code a spustí appku v prehliadači
# ============================================================
$ErrorActionPreference = "Stop"
Write-Host "`n=== NEXUS – inštalácia ===`n" -ForegroundColor Cyan

# obnoví PATH, aby boli hneď vidieť práve nainštalované programy
function Update-Cesta { $env:Path = [Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [Environment]::GetEnvironmentVariable("Path","User") }

function Install-Ak-Chyba($prikaz, $id, $nazov) {
  if (Get-Command $prikaz -ErrorAction SilentlyContinue) { Write-Host "✓ $nazov už je nainštalovaný"; return }
  Write-Host "→ Inštalujem $nazov (ak sa objaví okno správcu, klikni Áno)..." -ForegroundColor Yellow
  winget install --id $id -e --silent --accept-package-agreements --accept-source-agreements | Out-Null
  Update-Cesta
}

Install-Ak-Chyba git  "Git.Git"                 "Git"
# npm.cmd namiesto npm – obíde zákaz spúšťania .ps1 skriptov (ExecutionPolicy)
Install-Ak-Chyba node "OpenJS.NodeJS.LTS"       "Node.js"
Install-Ak-Chyba code "Microsoft.VisualStudioCode" "VS Code"

# projekt do priečinka Dokumenty
$ciel = Join-Path ([Environment]::GetFolderPath("MyDocuments")) "forma-fitness"
if (Test-Path (Join-Path $ciel ".git")) {
  Write-Host "→ Projekt už existuje, sťahujem novinky..." -ForegroundColor Yellow
  git -C $ciel pull
} else {
  Write-Host "→ Sťahujem projekt do $ciel ..." -ForegroundColor Yellow
  git clone https://github.com/tobiaspavliga/forma-fitness.git $ciel
}
Set-Location $ciel

Write-Host "→ Inštalujem knižnice (npm install)..." -ForegroundColor Yellow
npm.cmd install --no-fund --no-audit

if (Get-Command code -ErrorAction SilentlyContinue) { code $ciel }

Write-Host "`n✓ Hotovo! Projekt je v: $ciel" -ForegroundColor Green
Write-Host "  Appka beží na http://localhost:3000/?app (zastavíš ju Ctrl+C)`n" -ForegroundColor Green
# prehliadač otvoríme o 3 s, keď už server beží
Start-Job { Start-Sleep 3; Start-Process "http://localhost:3000/?app" } | Out-Null
npm.cmd start
