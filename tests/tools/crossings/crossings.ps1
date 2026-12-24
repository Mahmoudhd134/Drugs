<#
.SYNOPSIS
  The lists of what is older than a rule may only shrink: compares each with the same list on the base branch and
  refuses an added entry, naming it. The lists: the uses between modules, ModuleCrossings.cs (backend) and
  moduleCrossings.js (web), docs/design/architecture.md, 3.7; the commands and queries that declare no act,
  RequestsWithoutAct.cs, docs/features/foundation/tech.md; and the web pages older than src/ui, oldPages.js, with the new
  files that draw with their library, oldLibraryUses.js, docs/design/ui-parts.md.

.DESCRIPTION
  - The base is the commit where this branch left <Base>, so entries removed on the base branch since then don't count
    as added here. A base without a list has nothing to compare: that list is new.
  - A renamed file or type is one entry removed and one added. It passes when each added entry takes the place of its
    own removed one with the other end unchanged ("a -> c" for "b -> c"), so the list never grows. A list of names has no other
    end to compare: a renamed command or query declares its act.
  - The list is read as text, one quoted "from -> to" (or name) per line; any other line in it, or code around it, is refused.
  Exit 1 when an entry is refused. PowerShell 5.1 and 7.

.EXAMPLE
  powershell -File tests/tools/crossings/crossings.ps1 -Base origin/main
#>
param(
    [string] $Root = (Join-Path $PSScriptRoot '../../..'),
    # A branch or a commit
    [string] $Base = 'origin/main'
)
$ErrorActionPreference = 'Stop'
$arrow = ' -> '

$lists = @(
    @{ Path = 'tests/ClinicHub.UnitTests/Architecture/ModuleCrossings.cs'; Start = 'public static readonly string\[\] All =\s*\['; End = '^\];\s*\}\s*$' }
    @{ Path = 'ClinicHub.Web/eslint/moduleCrossings.js'; Start = '(?m)^export default\s*\['; End = '^\];?\s*$' }
    @{ Path = 'tests/ClinicHub.UnitTests/Architecture/RequestsWithoutAct.cs'; Start = 'public static readonly string\[\] All =\s*\['; End = '^\];\s*\}\s*$'; Names = $true }
    @{ Path = 'ClinicHub.Web/eslint/oldPages.js'; Start = '(?m)^export default\s*\['; End = '^\];?\s*$'; Names = $true }
    @{ Path = 'ClinicHub.Web/eslint/oldLibraryUses.js'; Start = '(?m)^export default\s*\['; End = '^\];?\s*$'; Names = $true }
)

function Invoke-Git([string[]] $arguments) {
    $output = @(git -C $Root @arguments)
    if ($LASTEXITCODE -ne 0) { throw "git $($arguments -join ' ') failed" }
    return $output
}

# The entries of a list's text
function Read-Entries([string[]] $lines, $list, [string] $where) {
    $text = $lines -join "`n"
    $open = [regex]::Match($text, $list.Start)
    $first = $open.Index + $open.Length
    $close = $text.LastIndexOf(']')
    if (-not $open.Success -or $close -lt $first -or $text.Substring($close) -notmatch $list.End) {
        throw "$($where): the list is not written as one plain array"
    }
    $entry = if ($list.Names) { '[\w.+/-]+' } else { '[^''"]+ -> [^''"]+' }
    foreach ($line in $text.Substring($first, $close - $first).Split("`n")) {
        if (-not $line.Trim()) { continue }
        if ($line -cnotmatch "^\s*(['`"])($entry)\1,?\s*`$") { throw "$($where): not a plain entry: $($line.Trim())" }
        $Matches[2]
    }
}

# Gives an added entry a removed one it can replace, moving an earlier choice when that frees one
function Find-Replaced([string] $entry, $seen) {
    $from, $to = $entry -split $arrow
    foreach ($old in $removed) {
        $oldFrom, $oldTo = $old -split $arrow
        if (($from -cne $oldFrom -and $to -cne $oldTo) -or -not $seen.Add($old)) { continue }
        if (-not $replacedBy.ContainsKey($old) -or (Find-Replaced $replacedBy[$old] $seen)) {
            $replacedBy[$old] = $entry
            return $true
        }
    }
    return $false
}

$start = @(Invoke-Git @('merge-base', $Base, 'HEAD'))[0]
$refused = 0
foreach ($list in $lists) {
    # Neither here nor at the base: a repository without this list (the self-test's). A deleted one is still an error
    if (-not (Test-Path -LiteralPath (Join-Path $Root $list.Path)) -and -not (Invoke-Git @('ls-tree', '--name-only', $start, '--', $list.Path))) {
        Write-Host "$($list.Path): not there"
        continue
    }
    $now = @(Read-Entries (Get-Content -LiteralPath (Join-Path $Root $list.Path) -Encoding UTF8) $list $list.Path)
    if (-not (Invoke-Git @('ls-tree', '--name-only', $start, '--', $list.Path))) {
        Write-Host "$($list.Path): new, $($now.Count) entries"
        continue
    }
    $before = @(Read-Entries (Invoke-Git @('show', "$($start):$($list.Path)")) $list "$($list.Path) at the base")
    $added = @($now | Where-Object { $before -cnotcontains $_ })
    $removed = @($before | Where-Object { $now -cnotcontains $_ })
    $replacedBy = New-Object 'System.Collections.Generic.Dictionary[string,string]'
    $extra = @($added | Where-Object { $list.Names -or -not (Find-Replaced $_ (New-Object 'System.Collections.Generic.HashSet[string]')) })
    # A repeated entry adds nothing new but makes the list longer
    $repeated = @($now | Group-Object -CaseSensitive | Where-Object { $_.Count -gt 1 } | ForEach-Object { $_.Name })
    foreach ($entry in $extra) { Write-Host "$($list.Path): added: $entry" }
    # A new use may take the place of an old one with the same end: the reviewer sees which
    foreach ($entry in @($replacedBy.Keys | Sort-Object)) { Write-Host "$($list.Path): $entry => $($replacedBy[$entry])" }
    foreach ($entry in $repeated) { Write-Host "$($list.Path): repeated: $entry" }
    $refused += $extra.Count + $repeated.Count
    Write-Host "$($list.Path): $($before.Count) entries before, $($now.Count) now, $($added.Count - $extra.Count) renamed"
}
if ($refused -gt 0) {
    Write-Host "The lists may only shrink: use the other module through its contract (docs/design/architecture.md, 3.7), and"
    Write-Host "declare the act of a command or query (docs/features/foundation/tech.md). A new page is no old one, and is"
    Write-Host "built from src/ui (docs/design/ui-parts.md)."
    exit 1
}
