<#
.SYNOPSIS
  Picks what a CI run mutates and writes it as JSON: the backend files (one job each) and the frontend files in parts
  of about the same time (one job each). Used by the Start job of .github/workflows/ci.yml.

.DESCRIPTION
  Every critical file, for the release tier. Fails when critical-files.json and a Stryker config list different files, or
  when a file of the list doesn't exist: a moved file would otherwise stop counting and nobody would see it.

.OUTPUTS
  <Out>: { backend: [file], frontend: [{ part: "1/4", files: "a.ts,b.ts" }] }
#>
param(
    [Parameter(Mandatory)] [string] $Root,
    [Parameter(Mandatory)] [string] $Out
)
$ErrorActionPreference = 'Stop'

function Read-Json([string] $path) { Get-Content (Join-Path $Root $path) -Raw -Encoding UTF8 | ConvertFrom-Json }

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

# Parts of about the same time: the longest file first, each to the part with the least time so far
$minutes = @{}
foreach ($file in $frontend) { $minutes[$file] = [double]$lists.frontendMinutes.$file }
$parts = @()
if ($frontend.Count -gt 0) {
    $total = ($minutes.Values | Measure-Object -Sum).Sum
    $count = $frontend.Count
    if ($lists.frontendPartMinutes -gt 0) { $count = [math]::Min($count, [math]::Ceiling($total / $lists.frontendPartMinutes)) }
    $bins = @(for ($i = 0; $i -lt $count; $i++) { [pscustomobject]@{ Index = $i; Minutes = 0.0; Files = @() } })
    foreach ($file in ($frontend | Sort-Object @{ Expression = { $minutes[$_] }; Descending = $true }, @{ Expression = { $_ } })) {
        $bin = $bins | Sort-Object Minutes, Index | Select-Object -First 1
        $bin.Files += $file
        $bin.Minutes += $minutes[$file]
    }
    $parts = @($bins | ForEach-Object { [ordered]@{ part = "$($_.Index + 1)/$count"; files = ($_.Files -join ',') } })
}

$plan = [ordered]@{
    backend  = @($backend)
    frontend = @($parts)
}
[IO.File]::WriteAllText($Out, ($plan | ConvertTo-Json -Depth 4), (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Mutation plan: $($backend.Count) backend, $($frontend.Count) frontend file(s) in $($parts.Count) part(s)"
