$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$tools = Join-Path $root '.tools'
$nodeRoot = Join-Path $tools 'node'
$portableNode = Join-Path $nodeRoot 'node.exe'
$portableNpm = Join-Path $nodeRoot 'npm.cmd'

if (-not (Test-Path -LiteralPath $portableNode)) {
    $systemNode = Get-Command node.exe -ErrorAction SilentlyContinue
    $systemNpm = Get-Command npm.cmd -ErrorAction SilentlyContinue
    $useSystem = $false
    if ($systemNode -and $systemNpm) {
        $version = & $systemNode.Source -p 'process.versions.node'
        $useSystem = ([version]$version -ge [version]'20.19.0')
    }
    if (-not $useSystem) {
        $arch = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString().ToLowerInvariant()
        if ($arch -notin @('x64', 'arm64')) { throw 'Only x64 and arm64 Windows are supported.' }
        New-Item -ItemType Directory -Force -Path $tools | Out-Null
        $base = 'https://nodejs.org/dist/latest-v24.x'
        $manifest = (Invoke-WebRequest -UseBasicParsing -Uri "$base/SHASUMS256.txt" -TimeoutSec 60).Content
        $pattern = "(?m)^([a-f0-9]{64})\s+(node-v24\.[0-9]+\.[0-9]+-win-$arch\.zip)\s*$"
        $match = [regex]::Match($manifest, $pattern)
        if (-not $match.Success) { throw 'Node.js archive was not found in the checksum list.' }
        $expected = $match.Groups[1].Value
        $archiveName = $match.Groups[2].Value
        $archive = Join-Path $tools $archiveName
        Invoke-WebRequest -UseBasicParsing -Uri "$base/$archiveName" -OutFile $archive -TimeoutSec 120
        if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) {
            throw 'Node.js archive checksum mismatch.'
        }
        Expand-Archive -LiteralPath $archive -DestinationPath $tools
        $extracted = Join-Path $tools ([IO.Path]::GetFileNameWithoutExtension($archiveName))
        Move-Item -LiteralPath $extracted -Destination $nodeRoot
        Remove-Item -LiteralPath $archive
    }
}

if (Test-Path -LiteralPath $portableNode) {
    $npm = $portableNpm
    $env:PATH = "$nodeRoot;$env:PATH"
} else {
    $npm = (Get-Command npm.cmd -ErrorAction Stop).Source
}
Push-Location $root
try {
    & $npm install --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
    & (Join-Path $PSScriptRoot 'blog.ps1') build
} finally {
    Pop-Location
}
