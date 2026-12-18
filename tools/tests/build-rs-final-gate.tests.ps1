param([string]$Root = (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)))

$ErrorActionPreference = 'Stop'
$tempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ('build-rs-final-gate-' + [guid]::NewGuid().ToString('N'))
$fakeBin = Join-Path $tempRoot 'fake-bin'
$marker = Join-Path $tempRoot 'markers.txt'
$savedPath = $env:PATH
$savedTarget = $env:CARGO_TARGET_DIR
$savedMarker = $env:PROXYDECK_GATE_MARKER

function Invoke-Git([string]$Repo, [string[]]$GitArgs) {
    & git -C $Repo @GitArgs | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "git failed: $($GitArgs -join ' ')" }
}

function New-FixtureRepo([string]$Repo) {
    New-Item -ItemType Directory -Force -Path (Join-Path $Repo 'tools/tests') | Out-Null
    $files = @(
        'build-rs.ps1',
        'tools/check-clean-tree.ps1',
        'tools/check-changelog.cjs',
        'tools/verify-agent-text.cjs',
        'tools/tests/check-clean-tree.tests.ps1',
        'tools/tests/verify-agent-text.test.cjs'
    )
    foreach ($relative in $files) {
        $destination = Join-Path $Repo $relative
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $destination) | Out-Null
        [System.IO.File]::Copy((Join-Path $Root $relative), $destination)
    }
    Invoke-Git $Repo @('init', '--quiet')
    Invoke-Git $Repo @('config', 'core.autocrlf', 'false')
    Invoke-Git $Repo @('config', 'user.name', 'Fixture')
    Invoke-Git $Repo @('config', 'user.email', 'fixture@example.invalid')
    [System.IO.File]::WriteAllText((Join-Path $Repo 'tracked.txt'), 'baseline', [System.Text.Encoding]::ASCII)
    Invoke-Git $Repo @('add', '--all')
    Invoke-Git $Repo @('commit', '--quiet', '-m', 'gate fixture')
}

function Invoke-GateOnly([string]$Repo) {
    Remove-Item -LiteralPath $marker -Force -ErrorAction SilentlyContinue
    $env:PROXYDECK_GATE_MARKER = $marker
    $env:CARGO_TARGET_DIR = Join-Path $tempRoot 'unused-target'
    $output = & pwsh -NoProfile -File (Join-Path $Repo 'build-rs.ps1') -TestReleaseGates 2>&1 | Out-String
    return [pscustomobject]@{ ExitCode = $LASTEXITCODE; Output = $output }
}

try {
    New-Item -ItemType Directory -Force -Path $tempRoot, $fakeBin | Out-Null
    [System.IO.File]::WriteAllText((Join-Path $fakeBin 'node.cmd'), "@echo off`r`necho node %*>>`"%PROXYDECK_GATE_MARKER%`"`r`nexit /b 0`r`n", [System.Text.Encoding]::ASCII)
    [System.IO.File]::WriteAllText((Join-Path $fakeBin 'cargo.cmd'), "@echo off`r`necho cargo %*>>`"%PROXYDECK_GATE_MARKER%`"`r`nexit /b 0`r`n", [System.Text.Encoding]::ASCII)
    $env:PATH = $fakeBin + ';' + $savedPath

    $dirtyRepo = Join-Path $tempRoot 'dirty'
    New-FixtureRepo $dirtyRepo
    [System.IO.File]::WriteAllText((Join-Path $dirtyRepo 'untracked.txt'), 'dirty', [System.Text.Encoding]::ASCII)
    $dirty = Invoke-GateOnly $dirtyRepo
    if ($dirty.ExitCode -ne 1) { throw "dirty tree must be rejected with exit 1; got $($dirty.ExitCode): $($dirty.Output)" }
    if ($dirty.Output -notmatch 'DIRTY: git status reports working-tree changes') { throw "dirty refusal did not come from clean-tree gate: $($dirty.Output)" }
    if (Test-Path -LiteralPath $marker) { throw 'dirty tree reached a fake test/build/copy/cleanup marker' }
    if ($dirty.Output -match 'cargo test|\[1/5\]|\[5/5\]|\[clean\]') { throw "dirty tree reached a test/build/copy/cleanup output marker: $($dirty.Output)" }

    $cleanRepo = Join-Path $tempRoot 'clean'
    New-FixtureRepo $cleanRepo
    $clean = Invoke-GateOnly $cleanRepo
    if ($clean.ExitCode -ne 0) { throw "clean tree failed release gates with exit $($clean.ExitCode): $($clean.Output)" }
    if (-not (Test-Path -LiteralPath $marker)) { throw 'clean tree did not reach the fake release-test marker' }
    $markers = [System.IO.File]::ReadAllText($marker)
    if ($markers -notmatch 'cargo test -p rs-gui --locked --test release_sync --test ui_html') {
        throw "clean tree did not reach existing release tests: $markers"
    }
    if ($markers -match 'cargo build|cargo clean') { throw "gate-only fixture invoked build/cleanup: $markers" }
    if ($clean.Output -match '\[1/5\]|\[5/5\]|\[clean\]') { throw "gate-only fixture reached build/copy/cleanup: $($clean.Output)" }

    Write-Output 'build-rs final gate tests: dirty=refused before markers; clean=release tests reached; no build/copy/cleanup'
} finally {
    $env:PATH = $savedPath
    if ($null -eq $savedTarget) { Remove-Item Env:\CARGO_TARGET_DIR -ErrorAction SilentlyContinue } else { $env:CARGO_TARGET_DIR = $savedTarget }
    if ($null -eq $savedMarker) { Remove-Item Env:\PROXYDECK_GATE_MARKER -ErrorAction SilentlyContinue } else { $env:PROXYDECK_GATE_MARKER = $savedMarker }
    $resolved = [System.IO.Path]::GetFullPath($tempRoot)
    $systemTemp = [System.IO.Path]::GetFullPath([System.IO.Path]::GetTempPath())
    if ($resolved.StartsWith($systemTemp, [System.StringComparison]::OrdinalIgnoreCase)) {
        Remove-Item -LiteralPath $resolved -Recurse -Force -ErrorAction SilentlyContinue
    }
}
