param(
    [switch]$NoPush
)
$ErrorActionPreference = 'Stop'

$RepoRoot = Split-Path -Parent $PSScriptRoot
$LogFile = Join-Path $env:TEMP 'clubnika-yandex-stats.log'
$StatsRel = 'public/data/yandex-stats.json'

function Write-Log([string]$Message) {
    $line = "[{0}] {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Message
    Add-Content -LiteralPath $LogFile -Value $line -Encoding UTF8
    Write-Host $line
}

Push-Location -LiteralPath $RepoRoot
try {
    Write-Log 'Fetching Yandex Music monthly listeners...'
    $nodeOut = & node scripts/fetch-yandex-listeners.mjs 2>&1
    if ($nodeOut) { Write-Log ($nodeOut -join ' | ') }
    if ($LASTEXITCODE -ne 0) {
        Write-Log "Node script exited with code $LASTEXITCODE"
        exit $LASTEXITCODE
    }

    $changed = & git status --porcelain -- $StatsRel
    if (-not $changed) {
        Write-Log 'No changes in yandex-stats.json.'
        exit 0
    }

    if ($NoPush) {
        Write-Log 'Updated locally (-NoPush).'
        exit 0
    }

    & git add -- $StatsRel
    & git commit -m 'chore: update Yandex Music monthly listeners' -- $StatsRel
    if ($LASTEXITCODE -ne 0) {
        Write-Log 'git commit failed.'
        exit $LASTEXITCODE
    }

    & git pull --rebase --autostash
    if ($LASTEXITCODE -ne 0) {
        Write-Log 'git pull --rebase failed.'
        exit $LASTEXITCODE
    }

    & git push
    if ($LASTEXITCODE -ne 0) {
        Write-Log 'git push failed.'
        exit $LASTEXITCODE
    }

    Write-Log 'Pushed updated yandex-stats.json to GitHub.'
} finally {
    Pop-Location
}
