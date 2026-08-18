# Deepseek Harness desktop shortcut installer
# Creates (or updates) a "Deepseek Harness" shortcut on the desktop that
# launches the app via launcher\dsh-app.vbs. Reads settings (shortcut name,
# icon path) from config\config.json.
$ErrorActionPreference = 'Stop'

# --- Locate project root and config --------------------------------------
$PSScriptRoot = if ($MyInvocation.PSScriptRoot) { $MyInvocation.PSScriptRoot } else { Split-Path -Parent $script:MyInvocation.MyCommand.Path }
$projectRoot  = $PSScriptRoot
$configPath   = Join-Path $projectRoot 'config\config.json'

if (-not (Test-Path $configPath)) {
    throw "config not found: $configPath"
}
$cfg = Get-Content $configPath -Raw | ConvertFrom-Json

# --- Resolve paths ---------------------------------------------------------
$desktop   = [Environment]::GetFolderPath('Desktop')
$shortcut  = Join-Path $desktop ($cfg.shortcut.name + '.lnk')
# The VBS launcher path lives in config (shortcut.targetVbs); fall back to the
# default so a config that omits it (e.g. written by the harness plugin)
# still targets the hidden VBS launcher instead of the project directory.
$targetVbs = if ($cfg.shortcut.targetVbs) { $cfg.shortcut.targetVbs } else { 'launcher\dsh-app.vbs' }
$vbs       = Join-Path $projectRoot $targetVbs
$icon      = Join-Path $projectRoot $cfg.shortcut.icon

if (-not (Test-Path $vbs)) {
    throw "VBS launcher not found: $vbs"
}

# --- Resolve the .ico -------------------------------------------------------
# If the configured icon is missing, fall back to a built-in icon so the
# shortcut still works; the config drives which .ico is used.
$iconLocation = "$env:windir\System32\wscript.exe,0"
if (Test-Path $icon) {
    $iconLocation = "$icon,0"
} else {
    Write-Warning "Configured icon not found: $icon`nFalling back to the default shortcut icon. Place an .ico there or edit config\config.json."
}

# --- Create / update the shortcut -----------------------------------------
$ws = New-Object -ComObject WScript.Shell
$lnk = $ws.CreateShortcut($shortcut)
$lnk.TargetPath        = "$env:windir\System32\wscript.exe"
$lnk.Arguments         = "`"$vbs`""
$lnk.WorkingDirectory  = $projectRoot
$lnk.Description       = $cfg.shortcut.name
$lnk.IconLocation      = $iconLocation
$lnk.Save()

Write-Host "Shortcut created/updated: $shortcut"
Write-Host "Target: wscript.exe `"$vbs`""
Write-Host "Icon:   $iconLocation"
