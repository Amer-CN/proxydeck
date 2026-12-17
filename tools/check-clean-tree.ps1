param([Parameter(Mandatory = $true)][string]$Root)

$ErrorActionPreference = 'Stop'

try {
    if (-not (Test-Path -LiteralPath $Root -PathType Container)) {
        throw "Root is not a directory: $Root"
    }
    $repo = (Resolve-Path -LiteralPath $Root).Path
    $status = & git -C $repo status --porcelain=v1 -z --untracked-files=normal 2>&1
    $gitExitCode = $LASTEXITCODE
    if ($gitExitCode -ne 0) {
        throw "git status failed with exit code $gitExitCode"
    }
    $statusText = [string]::Join('', [string[]]@($status))
    if ($statusText.Length -ne 0) {
        Write-Output 'DIRTY: git status reports working-tree changes'
        exit 1
    }
    Write-Output 'CLEAN: git status is empty'
    exit 0
} catch {
    [System.Console]::Error.WriteLine("check-clean-tree: $($_.Exception.Message)")
    exit 1
}
