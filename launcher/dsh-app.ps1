# Deepseek Harness App Launcher
# Starts the dsh web server (hidden console), opens the UI in a frameless
# Edge/Chrome app window, and stops the server it started when that window
# closes. Reads every setting from config\config.json.
$ErrorActionPreference = 'Stop'

# --- Locate project root and config --------------------------------------
$PSScriptRoot = if ($MyInvocation.PSScriptRoot) { $MyInvocation.PSScriptRoot } else { Split-Path -Parent $script:MyInvocation.MyCommand.Path }
$projectRoot  = Split-Path -Parent $PSScriptRoot   # <project>/launcher -> <project>
$configPath   = Join-Path $projectRoot 'config\config.json'
# Config written by the dsh-app-launcher harness plugin (wins over the local file).
$harnessConfigPath = Join-Path $env:USERPROFILE '.dsh\dsh-app-launcher\config.json'

function Resolve-ConfigPath {
    if (Test-Path $harnessConfigPath) { return $harnessConfigPath }
    if (Test-Path $configPath) { return $configPath }
    return $null
}

function Load-Config {
    $path = Resolve-ConfigPath
    if (-not $path) {
        throw "config not found: $configPath (and no harness-managed config at $harnessConfigPath)"
    }
    $json = Get-Content $path -Raw | ConvertFrom-Json
    return $json
}

function Show-Message([string]$Text) {
    Add-Type -AssemblyName System.Windows.Forms
    [System.Windows.Forms.MessageBox]::Show($Text, 'Deepseek Harness') | Out-Null
}

# Ask the running dsh web to shut down gracefully (it disposes the whole
# plugin tree, releasing per-plugin locks like the task-board ledger), and only
# force-kill as a last resort if it does not exit within the grace period.
function Stop-OwnedServerGracefully {
    param(
        [System.Diagnostics.Process]$Proc,
        [string]$BaseUrl,
        [int]$GraceSeconds = 15
    )
    if (-not $Proc -or $Proc.HasExited) { return }

    $stopUrl = $BaseUrl.TrimEnd('/') + '/dsh-app-launcher/stop'
    try {
        # Best-effort; the server may already be gone or already shutting down.
        Invoke-RestMethod -Uri $stopUrl -Method Post -TimeoutSec 5 -ErrorAction Stop | Out-Null
    } catch {
        # If the graceful-stop route is unavailable (older build without it),
        # skip the wait and fall through to the force-kill fallback.
    }

    $deadline = [datetime]::Now.AddSeconds($GraceSeconds)
    while (-not $Proc.HasExited -and [datetime]::Now -lt $deadline) {
        Start-Sleep -Milliseconds 200
        $Proc.Refresh()
    }

    if (-not $Proc.HasExited) {
        try { $Proc.Kill() } catch {}
    }
}


# --- Read config ----------------------------------------------------------
try { $cfg = Load-Config } catch {
    Show-Message "Failed to load config:`n$($_.Exception.Message)`n$configPath"
    exit 1
}
$repo      = $cfg.launcher.repo
$url       = $cfg.launcher.url
$port      = [int]$cfg.launcher.port
$browser   = $cfg.launcher.browser   # auto | edge | chrome
$window    = $cfg.launcher.window    # maximized | normal
$bin       = Join-Path $repo 'apps\cli\src\bin.ts'
$node      = (Get-Command node -ErrorAction SilentlyContinue).Source

$edgePath  = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$chromePath = 'C:\Program Files\Google\Chrome\Application\chrome.exe'

# --- Validate prerequisites ----------------------------------------------
if (-not $node -or -not (Test-Path $bin)) {
    Show-Message "dsh repository or node not found.`nrepo=$repo`nnode=$node"
    exit 127
}
$candidates = switch ($browser) {
    'edge'   { @($edgePath) }
    'chrome' { @($chromePath) }
    default  { @($edgePath, $chromePath) }
}
$browserExe = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $browserExe) {
    Show-Message "No supported browser found. Configure one in config\config.json."
    exit 127
}

# --- Reuse or start the server --------------------------------------------
function Test-PortOpen([int]$P) {
    try {
        $c = [System.Net.Sockets.TcpClient]::new()
        $t = $c.ConnectAsync('127.0.0.1', $P)
        $open = $t.Wait(400)
        $c.Dispose()
        return $open
    } catch { return $false }
}

$ownsServer = $false
$server     = $null
$portOpen   = Test-PortOpen $port

if (-not $portOpen) {
    $psi = [System.Diagnostics.ProcessStartInfo]::new()
    $psi.FileName = $node
    $psi.Arguments = "--import tsx/esm `"$bin`" web"
    $psi.WorkingDirectory = $repo
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    try {
        $server = [System.Diagnostics.Process]::Start($psi)
        $ownsServer = $true
    } catch {
        Show-Message "Failed to start dsh web:`n$($_.Exception.Message)"
        exit 1
    }
    $deadline = [datetime]::Now.AddSeconds(60)
    while (-not $portOpen -and [datetime]::Now -lt $deadline) {
        Start-Sleep -Milliseconds 500
        $portOpen = Test-PortOpen $port
    }
    if (-not $portOpen) {
        try { if ($server -and -not $server.HasExited) { $server.Kill() } } catch {}
        Show-Message "dsh web did not start on port $port within 60s."
        exit 1
    }
}

# --- Open the frameless app window ----------------------------------------
# A dedicated --user-data-dir forces an isolated browser process so
# WaitForExit reflects this window closing (otherwise an already-running
# Chrome/Edge would host the window and the launched process would exit
# immediately, killing the server we own).
$profileDir = Join-Path $env:LOCALAPPDATA 'dsh-app-browser-profile'
$windowArg = if ($window -eq 'maximized') { '--start-maximized' } else { '--window-size=1280,800' }
$argsList = @(
    "--app=$url",
    "--user-data-dir=$profileDir",
    $windowArg,
    '--no-first-run',
    '--no-default-browser-check',
    '--new-window'
)
try {
    $browserProc = Start-Process -FilePath $browserExe -ArgumentList $argsList -PassThru
} catch {
    if ($ownsServer -and $server -and -not $server.HasExited) {
        Stop-OwnedServerGracefully -Proc $server -BaseUrl $url
    }
    Show-Message "Failed to open browser:`n$($_.Exception.Message)"
    exit 1
}

# --- Wait for the app window to close, then stop only what we started ----
$browserProc.WaitForExit()

if ($ownsServer -and $server -and -not $server.HasExited) {
    Stop-OwnedServerGracefully -Proc $server -BaseUrl $url
}
