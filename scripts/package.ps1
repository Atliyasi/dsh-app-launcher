# Deepseek Harness App Launcher - release packager
# Builds a clean distributable zip from the repository, excluding anything that
# is machine-specific or not meant for users (git metadata, the local
# config.json, scratch artifacts).
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File .\scripts\package.ps1
#   powershell -ExecutionPolicy Bypass -File .\scripts\package.ps1 -Version 1.2.0
param(
    # Version string embedded in the artifact filename. Defaults to the latest
    # git tag, or 0.0.0 if there are no tags.
    [string]$Version = ''
)
$ErrorActionPreference = 'Stop'

$projectRoot = if ($MyInvocation.PSScriptRoot) { (Split-Path -Parent $MyInvocation.PSScriptRoot) } else { Split-Path -Parent (Split-Path -Parent $script:MyInvocation.MyCommand.Path) }
Set-Location $projectRoot

# --- Determine version -----------------------------------------------------
if (-not $Version) {
    $tag = git describe --tags --abbrev=0 2>$null
    $Version = if ($tag) { $tag.TrimStart('v') } else { '0.0.0' }
}
Write-Host "Packaging version $Version"

# --- Build a staging directory ---------------------------------------------
$staging = Join-Path $env:TEMP "dsh-app-launcher-$Version"
if (Test-Path $staging) { Remove-Item $staging -Recurse -Force }
$distDir = Join-Path $projectRoot 'dist'
$zipPath = Join-Path $distDir "dsh-app-launcher-$Version.zip"

# Files shipped as-is in the root of the zip.
$rootFiles = @(
    'README.md', 'LICENSE', 'install.ps1', 'uninstall.ps1',
    'launcher\dsh-app.ps1', 'launcher\dsh-app.vbs',
    'config\config.schema.json', 'config\config.example.json',
    'assets\README.md'
)
foreach ($f in $rootFiles) {
    if (-not (Test-Path $f)) { Write-Warning "Missing file, skipping: $f"; continue }
    $dest = Join-Path $staging $f
    New-Item -ItemType Directory -Path (Split-Path $dest) -Force | Out-Null
    Copy-Item $f $dest
}

# The shortcut icon ships only if present (binary, optional).
if (Test-Path 'assets\deepseek.ico') {
    Copy-Item 'assets\deepseek.ico' (Join-Path $staging 'assets\deepseek.ico')
} else {
    Write-Warning 'assets\deepseek.ico missing — users will fall back to the default shortcut icon.'
}

# --- Zip it -----------------------------------------------------------------
New-Item -ItemType Directory -Path $distDir -Force | Out-Null
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Compress-Archive -Path (Join-Path $staging '*') -DestinationPath $zipPath -CompressionLevel Optimal
Remove-Item $staging -Recurse -Force

Write-Host ''
Write-Host "Created: $zipPath"
Write-Host ''
Write-Host 'Suggested release checklist:'
Write-Host "  - Tag the release:  git tag v$Version; git push origin v$Version"
Write-Host "  - Upload $zipPath to the GitHub release."
Write-Host '  - On GitHub, add the topic "dsh-plugin" to this repository (repo settings > Topics) so it is discoverable in the DeepSeek Harness ecosystem.'
