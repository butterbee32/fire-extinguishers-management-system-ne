# PostgreSQL backup script (Windows PowerShell)
# Usage: .\database\backup.ps1

param(
    [string]$DatabaseUrl = $env:DATABASE_URL
)

if (-not $DatabaseUrl) {
    Write-Error "Set DATABASE_URL or pass -DatabaseUrl"
    exit 1
}

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outDir = Join-Path $PSScriptRoot "backups"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$outFile = Join-Path $outDir "fems_backup_$timestamp.sql"

# Requires pg_dump on PATH (or common PostgreSQL install on Windows)
$pgDump = Get-Command pg_dump -ErrorAction SilentlyContinue
if (-not $pgDump) {
  foreach ($ver in 17, 16, 15, 14) {
    $candidate = "C:\Program Files\PostgreSQL\$ver\bin\pg_dump.exe"
    if (Test-Path $candidate) { $pgDump = $candidate; break }
  }
}
if (-not $pgDump) {
  Write-Error "pg_dump not found. Add PostgreSQL bin to PATH or install PostgreSQL."
  exit 1
}
& $pgDump --dbname=$DatabaseUrl -f $outFile --no-owner --no-acl
Write-Host "Backup saved to $outFile"
