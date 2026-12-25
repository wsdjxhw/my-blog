param([ValidateSet('dev', 'build', 'version', 'check')][string]$Command = 'dev')
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$node = Join-Path $root '.tools/node/node.exe'
if (-not (Test-Path -LiteralPath $node)) {
    $node = (Get-Command node.exe -ErrorAction Stop).Source
}
$hexo = Join-Path $root 'node_modules/hexo/bin/hexo'
if (-not (Test-Path -LiteralPath $hexo)) { throw 'Run tools/setup.ps1 first.' }
$action = @{ dev = 'server'; build = 'generate'; version = 'version'; check = 'generate' }[$Command]
Push-Location $root
try {
    if ($Command -eq 'dev') {
        & $node (Join-Path $PSScriptRoot 'dev.mjs')
    } elseif ($Command -eq 'check') {
        & $node $hexo $action --force
    } else {
        & $node $hexo $action
    }
    if ($LASTEXITCODE -ne 0) { throw "Hexo $action failed." }
    if ($Command -eq 'check') {
        & $node (Join-Path $PSScriptRoot 'verify.mjs')
        if ($LASTEXITCODE -ne 0) { throw 'Static output checks failed.' }
    }
} finally {
    Pop-Location
}
