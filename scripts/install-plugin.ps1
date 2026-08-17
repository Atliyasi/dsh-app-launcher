# Builds and installs the dsh-app-launcher harness plugin.
#
# The plugin lives at this repository's ROOT (package.json + dsh metadata +
# prebuilt lib/). For DEVELOPMENT rebuilds it is built INSIDE the
# deepseek-harness checkout (which reuses the workspace toolchain and the
# unpublished clientBundle preset), then installed into the web profile.
# For a plain install of the prebuilt package, just run:
#   dsh plugin --profile web add <this-repo-root>
# Run this from your normal terminal (the DSH sandbox cannot write outside
# your project directory).
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File .\scripts\install-plugin.ps1
#   powershell -ExecutionPolicy Bypass -File .\scripts\install-plugin.ps1 -Harness E:\path\to\deepseek-harness
param(
    # Absolute path to the deepseek-harness checkout.
    [string]$Harness = 'E:\DeepSeekHarness\deepseek-harness',
    # Whether to copy the plugin source into the harness workspace (default true).
    [switch]$SkipCopy
)
$ErrorActionPreference = 'Stop'
# Script lives in <project>\scripts, so the project root is one level up.
$scriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
$projectRoot = Split-Path -Parent $scriptDir
$srcDir = $projectRoot   # the plugin IS the repo root now
$destDir = Join-Path $Harness 'packages\extensions\dsh-app-launcher'

if (-not (Test-Path (Join-Path $Harness 'pnpm-workspace.yaml'))) {
    throw "Not a harness checkout: $Harness"
}
if (-not (Test-Path (Join-Path $srcDir 'package.json'))) {
    throw "plugin source not found: $srcDir"
}

# --- Copy the plugin into the harness workspace -----------------------------
if (-not $SkipCopy) {
    if (Test-Path $destDir) {
        Write-Host "Removing previous copy: $destDir"
        Remove-Item $destDir -Recurse -Force
    }
    New-Item -ItemType Directory -Path $destDir -Force | Out-Null
    Write-Host "Copying plugin -> $destDir"
    # Copy only plugin source/build items — never launcher/config/assets,
    # node_modules, or the built lib (the harness build regenerates it).
    $items = @('package.json', 'tsconfig.json', 'tsdown.config.ts', 'cordis.patch.yml', 'README.md', 'src')
    foreach ($item in $items) {
        $srcItem = Join-Path $srcDir $item
        if (-not (Test-Path $srcItem)) { Write-Warning "Missing plugin item, skipping: $item"; continue }
        Copy-Item $srcItem (Join-Path $destDir $item) -Recurse
    }
}

# --- Register in the workspace and install deps -----------------------------
Push-Location $Harness
try {
    Write-Host 'pnpm install ...'
    pnpm install
    if ($LASTEXITCODE -ne 0) { throw "pnpm install failed (exit $LASTEXITCODE)" }

    Write-Host 'Build plugin (tsc + tsdown) ...'
    pnpm --filter '@deepseek-ai/dsh-app-launcher' exec tsc -b
    if ($LASTEXITCODE -ne 0) { throw "tsc build failed (exit $LASTEXITCODE)" }
    pnpm --filter '@deepseek-ai/dsh-app-launcher' bundle
    if ($LASTEXITCODE -ne 0) { throw "tsdown bundle failed (exit $LASTEXITCODE)" }
}
finally {
    Pop-Location
}

# --- Install into the web profile --------------------------------------------
Write-Host 'Install into the web profile ...'
$env:npm_config_pm_on_fail = 'ignore'            # corepack may pick a different pnpm minor
$env:npm_config_minimum_release_age = '0'        # bypass supply-chain release-age on this add
Push-Location $Harness
try {
    node --import tsx/esm "apps\cli\src\bin.ts" plugin --profile web add ./packages/extensions/dsh-app-launcher
    if ($LASTEXITCODE -ne 0) { throw "dsh plugin add failed (exit $LASTEXITCODE)" }
}
finally {
    Pop-Location
    Remove-Item Env:\npm_config_pm_on_fail -ErrorAction SilentlyContinue
    Remove-Item Env:\npm_config_minimum_release_age -ErrorAction SilentlyContinue
}

Write-Host ''
Write-Host 'Installed. Start/restart `dsh web`, then open Settings > 桌面启动器 and'
Write-Host 'configure it. Saved values are written to'
Write-Host "$env:USERPROFILE\.dsh\dsh-app-launcher\config.json, which launcher\dsh-app.ps1 now reads."
