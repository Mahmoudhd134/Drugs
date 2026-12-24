<#
.SYNOPSIS
  Picks what a CI run mutates and writes it as JSON: the backend files (one job each) and the frontend files in parts
  of about the same time (one job each). Used by the Start job of .github/workflows/ci.yml.

.DESCRIPTION
  - Without -ChangedFiles: every critical file (the release tier by hand).
  - With -ChangedFiles (a pull request into main; a text file, one repo-relative path per line, deleted and old names
    included): the critical files whose code or own tests changed, and every critical file of a side when a shared piece
    of it changed (its Stryker config, test harness, lock file, the workflow). critical-files.json holds these lists.
    A frontend file's own tests are the ones next to it: <name>.test.ts(x) and <name>.<topic>.test.ts(x).
  Fails when critical-files.json and a Stryker config list different files, or when a path in critical-files.json
  matches no file of the repository: a moved file or test would otherwise stop counting and nobody would see it.

.OUTPUTS
  <Out>: { backend: [file], frontend: [{ part: "1/4", files: "a.ts,b.ts" }], skipped: [file], why: "…" }
#>
param(
    [Parameter(Mandatory)] [string] $Root,
    [Parameter(Mandatory)] [string] $Out,
    [string] $ChangedFiles = ''
)
$ErrorActionPreference = 'Stop'

function Read-Json([string] $path) { Get-Content (Join-Path $Root $path) -Raw -Encoding UTF8 | ConvertFrom-Json }

# '**' = any folders, '*' = within one folder
function Test-Glob([string] $path, [string[]] $globs) {
    foreach ($glob in $globs) {
        $regex = [regex]::Escape($glob).Replace('\*\*/', '(.*/)?').Replace('\*\*', '.*').Replace('\*', '[^/]*')
        if ($path -match "^$regex$") { return $true }
    }
    return $false
}

$lists = Read-Json 'tests/tools/mutation/critical-files.json'
$backend = @($lists.backend.PSObject.Properties.Name)
$frontend = @($lists.frontendMinutes.PSObject.Properties.Name)
$configured = @{
    backend  = @((Read-Json 'tests/stryker-config.json').'stryker-config'.mutate | ForEach-Object { $_ -replace '^\*\*/', '' })
    frontend = @((Read-Json 'ClinicHub.Web/stryker.config.json').mutate)
}
foreach ($side in @(@('backend', $backend, ''), @('frontend', $frontend, 'ClinicHub.Web/'))) {
    $difference = @(Compare-Object $configured[$side[0]] $side[1] | ForEach-Object { $_.InputObject })
    if ($difference.Count -gt 0) { throw "critical-files.json and the $($side[0]) Stryker config differ on: $($difference -join ', ')" }
    foreach ($file in $side[1]) {
        if (-not (Test-Path -LiteralPath (Join-Path $Root "$($side[2])$file"))) { throw "critical file not found: $($side[2])$file" }
    }
}

# Every path of the lists stands for at least one file, except those of maybeMissing
$repositoryFiles = @(git -c core.quotePath=false -C $Root ls-files)
if ($LASTEXITCODE -ne 0 -or $repositoryFiles.Count -eq 0) { throw "git lists no files in $Root" }
$paths = @($lists.shared.both) + @($lists.shared.backend) + @($lists.shared.frontend) +
    @($backend | ForEach-Object { $lists.backend.$_ }) | Select-Object -Unique
$dead = @($paths | Where-Object { $glob = $_; -not ($repositoryFiles | Where-Object { Test-Glob $_ $glob } | Select-Object -First 1) })
if ($dead.Count -gt 0) { throw "critical-files.json names paths that match no file: $($dead -join ', ')" }

$why = 'every critical file'
$chosenBackend = $backend
$chosenFrontend = $frontend
if ($ChangedFiles) {
    $changed = @(Get-Content -LiteralPath $ChangedFiles -Encoding UTF8 | Where-Object { $_ })
    if ($changed.Count -eq 0) { throw 'the list of changed files is empty' }
    $why = 'the critical files this pull request touched'
    $sharedBackend = @($changed | Where-Object { Test-Glob $_ (@($lists.shared.both) + @($lists.shared.backend) + @($lists.maybeMissing.both) + @($lists.maybeMissing.backend)) })
    $sharedFrontend = @($changed | Where-Object { Test-Glob $_ (@($lists.shared.both) + @($lists.shared.frontend) + @($lists.maybeMissing.both) + @($lists.maybeMissing.frontend)) })
    if ($sharedBackend.Count -gt 0) { $why += "; the whole backend list, for $($sharedBackend[0])" }
    else {
        $chosenBackend = @($backend | Where-Object {
            $globs = @($_) + @($lists.backend.$_)
            @($changed | Where-Object { Test-Glob $_ $globs }).Count -gt 0
        })
    }
    if ($sharedFrontend.Count -gt 0) { $why += "; the whole frontend list, for $($sharedFrontend[0])" }
    else {
        $chosenFrontend = @($frontend | Where-Object {
            $stem = "ClinicHub.Web/$($_ -replace '\.ts$', '')"
            $globs = @("$stem.ts", "$stem.test.ts", "$stem.test.tsx", "$stem.*.test.ts", "$stem.*.test.tsx")
            @($changed | Where-Object { Test-Glob $_ $globs }).Count -gt 0
        })
    }
}

# Parts of about the same time: the longest file first, each to the part with the least time so far
$minutes = @{}
foreach ($file in $chosenFrontend) { $minutes[$file] = [double]$lists.frontendMinutes.$file }
$parts = @()
if ($chosenFrontend.Count -gt 0) {
    $total = ($minutes.Values | Measure-Object -Sum).Sum
    $count = $chosenFrontend.Count
    if ($lists.frontendPartMinutes -gt 0) { $count = [math]::Min($count, [math]::Ceiling($total / $lists.frontendPartMinutes)) }
    $bins = @(for ($i = 0; $i -lt $count; $i++) { [pscustomobject]@{ Index = $i; Minutes = 0.0; Files = @() } })
    foreach ($file in ($chosenFrontend | Sort-Object @{ Expression = { $minutes[$_] }; Descending = $true }, @{ Expression = { $_ } })) {
        $bin = $bins | Sort-Object Minutes, Index | Select-Object -First 1
        $bin.Files += $file
        $bin.Minutes += $minutes[$file]
    }
    $parts = @($bins | ForEach-Object { [ordered]@{ part = "$($_.Index + 1)/$count"; files = ($_.Files -join ',') } })
}

$plan = [ordered]@{
    backend  = @($chosenBackend)
    frontend = @($parts)
    skipped  = @($backend + $frontend | Where-Object { $chosenBackend -notcontains $_ -and $chosenFrontend -notcontains $_ })
    why      = $why
}
[IO.File]::WriteAllText($Out, ($plan | ConvertTo-Json -Depth 4), (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Mutation plan ($why): $(@($chosenBackend).Count) backend, $(@($chosenFrontend).Count) frontend file(s) in $($parts.Count) part(s), $($plan.skipped.Count) left out"
