param([string]$Root = (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)))

$ErrorActionPreference = 'Stop'
$gate = Join-Path $Root 'tools/check-clean-tree.ps1'
$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ('clean-tree-fixture-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force -Path $tmp | Out-Null

function Invoke-Git([string[]]$GitArgs) {
    & git -C $tmp @GitArgs
    if ($LASTEXITCODE -ne 0) { throw "git failed: $($GitArgs -join ' ')" }
}

function Assert-Gate([bool]$ExpectedClean, [string]$Case) {
    $output = & pwsh -NoProfile -File $gate -Root $tmp 2>&1 | Out-String
    $code = $LASTEXITCODE
    if ($ExpectedClean -and $code -ne 0) { throw "$Case should pass, exit=$code output=$output" }
    if (-not $ExpectedClean -and $code -eq 0) { throw "$Case should fail, output=$output" }
}

try {
    Invoke-Git @('init', '--quiet')
    Invoke-Git @('config', 'user.name', 'Fixture')
    Invoke-Git @('config', 'user.email', 'fixture@example.invalid')
    [System.IO.File]::WriteAllText((Join-Path $tmp 'tracked.txt'), 'baseline', [System.Text.Encoding]::ASCII)
    [System.IO.File]::WriteAllText((Join-Path $tmp '.gitignore'), "ignored/`r`n", [System.Text.Encoding]::ASCII)
    Invoke-Git @('add', '--all')
    Invoke-Git @('commit', '--quiet', '-m', 'fixture baseline')
    Assert-Gate $true 'clean tree'

    New-Item -ItemType Directory -Force -Path (Join-Path $tmp 'ignored') | Out-Null
    [System.IO.File]::WriteAllText((Join-Path $tmp 'ignored/item.txt'), 'ignored', [System.Text.Encoding]::ASCII)
    Assert-Gate $true 'ignored item'
    Remove-Item -LiteralPath (Join-Path $tmp 'ignored') -Recurse -Force

    $tracked = Join-Path $tmp 'tracked.txt'
    [System.IO.File]::WriteAllText($tracked, 'staged edit', [System.Text.Encoding]::ASCII)
    Invoke-Git @('add', '--', 'tracked.txt')
    Assert-Gate $false 'staged edit'
    Invoke-Git @('reset', '--hard', '--quiet', 'HEAD')
    Assert-Gate $true 'restored after staged edit'

    [System.IO.File]::WriteAllText($tracked, 'unstaged edit', [System.Text.Encoding]::ASCII)
    Assert-Gate $false 'unstaged edit'
    Invoke-Git @('checkout', '--', 'tracked.txt')
    Assert-Gate $true 'restored after unstaged edit'

    Remove-Item -LiteralPath $tracked
    Assert-Gate $false 'unstaged deletion'
    Invoke-Git @('checkout', '--', 'tracked.txt')
    Assert-Gate $true 'restored after unstaged deletion'

    Invoke-Git @('rm', '--quiet', '--', 'tracked.txt')
    Assert-Gate $false 'staged deletion'
    Invoke-Git @('reset', '--hard', '--quiet', 'HEAD')
    Assert-Gate $true 'restored after staged deletion'

    Invoke-Git @('mv', '--', 'tracked.txt', 'renamed.txt')
    Assert-Gate $false 'staged rename'
    Invoke-Git @('reset', '--hard', '--quiet', 'HEAD')
    Assert-Gate $true 'restored after staged rename'

    Move-Item -LiteralPath $tracked -Destination (Join-Path $tmp 'renamed.txt')
    Assert-Gate $false 'unstaged rename'
    Remove-Item -LiteralPath (Join-Path $tmp 'renamed.txt')
    Invoke-Git @('checkout', '--', 'tracked.txt')
    Assert-Gate $true 'restored after unstaged rename'

    [System.IO.File]::WriteAllText((Join-Path $tmp 'untracked.txt'), 'new', [System.Text.Encoding]::ASCII)
    Assert-Gate $false 'untracked item'
    Remove-Item -LiteralPath (Join-Path $tmp 'untracked.txt')
    Assert-Gate $true 'restored tree'

    $unicodeName = 'tracked space ' + [string][char]0x4E2D + [char]0x6587 + '.txt'
    [System.IO.File]::WriteAllText((Join-Path $tmp $unicodeName), 'unicode', [System.Text.Encoding]::UTF8)
    Assert-Gate $false 'untracked filename with spaces and Chinese'
    Remove-Item -LiteralPath (Join-Path $tmp $unicodeName)
    Assert-Gate $true 'restored after Unicode filename'

    Write-Output 'check-clean-tree tests: 18/18 passed'
} finally {
    $resolved = [System.IO.Path]::GetFullPath($tmp)
    $tempRoot = [System.IO.Path]::GetFullPath([System.IO.Path]::GetTempPath())
    if ($resolved.StartsWith($tempRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
        Remove-Item -LiteralPath $resolved -Recurse -Force -ErrorAction SilentlyContinue
    }
}
