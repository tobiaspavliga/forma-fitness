# Nastavenie API kluca pre AI fotku jedla - zapise ho do suboru .env v koreni projektu.
# Kluc sa pri vkladani nezobrazuje (hviezdicky) a subor .env sa na GitHub nenahrava (.gitignore).
# Spustenie:  powershell -ExecutionPolicy Bypass -File .\scripts\nastav-kluc.ps1                (Gemini, zadarmo)
#             powershell -ExecutionPolicy Bypass -File .\scripts\nastav-kluc.ps1 ANTHROPIC_API_KEY  (Claude)
# (texty su bez diakritiky, aby ich Windows PowerShell 5.1 precital spravne)
param([string]$Nazov = "GEMINI_API_KEY")
$root = Split-Path -Parent $PSScriptRoot
$subor = Join-Path $root ".env"
# pytame sa, kym nepride nieco, co vyzera ako kluc (prazdny Enter alebo zly text = znova)
while ($true) {
  $s = Read-Host "Vloz $Nazov (Ctrl+V) a stlac Enter" -AsSecureString
  $k = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)).Trim().Trim('"')
  if ($k.Length -ge 20 -and $k -notmatch '\s' -and ($Nazov -ne "ANTHROPIC_API_KEY" -or $k.StartsWith("sk-ant-"))) { break }
  Write-Host "Toto nevyzera ako API kluc - vloz ho znova (alebo Ctrl+C = koniec)." -ForegroundColor Yellow
}
# ostatne kluce v .env nechame, tento riadok nahradime novym
$riadky = @("# FORMA - tajne kluce (nenahravat na GitHub)")
if (Test-Path $subor) { $riadky += @(Get-Content $subor | Where-Object { $_ -match '^\s*[A-Z_]+\s*=' -and $_ -notmatch "^\s*$Nazov\s*=" }) }
$riadky += "$Nazov=$k"
Set-Content -Path $subor -Value $riadky -Encoding ascii
Write-Host "Ulozene do .env ($Nazov, dlzka $($k.Length)). Napis Claudovi, ze je hotovo." -ForegroundColor Green
