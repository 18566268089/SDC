# Offline M6 preview. Run from PowerShell, with -Smoke for a headless save/reload check.
param([switch]$Smoke)

$previousPath = $env:NODE_PATH
$runtimeModules = Join-Path $HOME '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    if (Test-Path -LiteralPath (Join-Path $runtimeModules 'playwright-core')) {
        $env:NODE_PATH = (@($previousPath, $runtimeModules) | Where-Object { $_ }) -join [IO.Path]::PathSeparator
    }
    $options = if ($Smoke) { @() } else { @('--play') }
    node scripts/check-m6-preview.mjs @options
    if ($LASTEXITCODE -ne 0) { throw "M6 preview exited with code $LASTEXITCODE" }
} finally {
    $env:NODE_PATH = $previousPath
    Pop-Location
}
