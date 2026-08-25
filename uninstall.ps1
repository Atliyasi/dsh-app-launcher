# Deepseek Harness desktop shortcut uninstaller
# Removes what install.ps1 and the launcher created:
#   - the desktop shortcut
#   - the isolated browser profile directory created by launcher\dsh-app.ps1
#   - (optional) any dsh web server process the launcher started on the port
# Reads settings (shortcut name) from config\config.json.
param(
    # Also stop any process currently listening on the configured port.
    [switch]$StopServer
)
$ErrorActionPreference = 'Stop'

# --- Locate project root and config --------------------------------------
$PSScriptRoot = if ($MyInvocation.PSScriptRoot) { $MyInvocation.PSScriptRoot } else { Split-Path -Parent $script:MyInvocation.MyCommand.Path }
$projectRoot  = $PSScriptRoot
$configPath   = Join-Path $projectRoot 'config\config.json'
# Config written by the dsh-app-launcher harness plugin (wins over the local file).
$harnessConfigPath = Join-Path $env:USERPROFILE '.dsh\dsh-app-launcher\config.json'

function Resolve-ConfigPath {
    if (Test-Path $harnessConfigPath) { return $harnessConfigPath }
    if (Test-Path $configPath) { return $configPath }
    return $null
}

if (-not (Resolve-ConfigPath)) {
    throw "config not found: $configPath (and no harness-managed config at $harnessConfigPath)"
}
$cfg = Get-Content (Resolve-ConfigPath) -Raw | ConvertFrom-Json

# --- Resolve paths ---------------------------------------------------------
$desktop   = [Environment]::GetFolderPath('Desktop')
$shortcut  = Join-Path $desktop ($cfg.shortcut.name + '.lnk')
$profileDir = Join-Path $env:LOCALAPPDATA 'dsh-app-browser-profile'

Write-Host 'Deepseek Harness uninstaller'
Write-Host '---------------------------'

# --- Remove the desktop shortcut -------------------------------------------
if (Test-Path $shortcut) {
    Remove-Item $shortcut -Force
    Write-Host "Removed shortcut: $shortcut"
} else {
    Write-Host "Shortcut not found (skipping): $shortcut"
}

# --- Remove the isolated browser profile -----------------------------------
# The profile directory is exclusively owned by this app (launcher passes
# --user-data-dir=<profileDir>). A browser process using it locks files, so
# stop any process whose command line references this profile before deleting.
if (Test-Path $profileDir) {
    $profileEsc = [regex]::Escape($profileDir)
    Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" -ErrorAction SilentlyContinue |
        Where-Object { $_.CommandLine -match $profileEsc } |
        ForEach-Object {
            try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop; Write-Host "Stopped browser PID $($_.ProcessId)" }
            catch { Write-Warning "Could not stop PID $($_.ProcessId): $($_.Exception.Message)" }
        }
    Start-Sleep -Milliseconds 300
    try {
        Remove-Item $profileDir -Recurse -Force -ErrorAction Stop
        Write-Host "Removed browser profile: $profileDir"
    } catch {
        Write-Warning "Could not fully remove browser profile (files may be locked): $profileDir"
    }
} else {
    Write-Host "Browser profile not found (skipping): $profileDir"
}

# --- Optionally stop a server the launcher started --------------------------
# The launcher only stops a server it started itself. Uninstall can also stop
# anything currently listening on the configured port, since the app is being
# removed. This is skipped unless -StopServer is passed.
if ($StopServer.IsPresent -and $cfg.launcher.port) {
    $port = [int]$cfg.launcher.port
    $baseUrl = if ($cfg.launcher.url) { [string]$cfg.launcher.url } else { "http://127.0.0.1:$port" }
    $stopUrl = $baseUrl.TrimEnd('/') + '/dsh-app-launcher/stop'
    try {
        $connections = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction Stop
        foreach ($conn in $connections) {
            $pidToStop = $conn.OwningProcess
            # Prefer a graceful shutdown so plugins release their locks (e.g.
            # the task-board ledger). Any dsh web started by this launcher
            # exposes the /dsh-app-launcher/stop route.
            try {
                Invoke-RestMethod -Uri $stopUrl -Method Post -TimeoutSec 5 -ErrorAction Stop | Out-Null
                Write-Host "Requested graceful shutdown of $pidToStop on port $port"
            } catch {
                # Route unavailable or stopped already; fall through to force.
            }
            $deadline = [datetime]::Now.AddSeconds(10)
            $gone = $false
            while ([datetime]::Now -lt $deadline) {
                Start-Sleep -Milliseconds 200
                $still = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
                    Where-Object { $_.OwningProcess -eq $pidToStop }
                if (-not $still) { $gone = $true; break }
            }
            if (-not $gone) {
                try {
                    Stop-Process -Id $pidToStop -Force -ErrorAction Stop
                    Write-Host "Stopped process $pidToStop listening on port $port"
                } catch {
                    Write-Warning "Could not stop PID ${pidToStop}: $($_.Exception.Message)"
                }
            } else {
                Write-Host "Process $pidToStop exited gracefully."
            }
        }
    } catch {
        Write-Host "No listener found on port $port (nothing to stop)."
    }
}

Write-Host 'Uninstall complete.'
Write-Host ''
Write-Host 'The project files themselves were left in place. To remove them too,'
Write-Host "delete this folder: $projectRoot"
