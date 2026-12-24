<#
.SYNOPSIS
  Self-test of crossings.ps1 on a small repository of its own: a list that stays, shrinks or renames passes; an added
  entry, also one hidden behind a removed or a renamed one, a repeated one and a list written in another way fail, and
  the entry is named; what the base branch did since doesn't count. Each for the backend's and the web app's list; then
  the lists of names (the requests without an act, the older pages and uses of their library), where a rename is an
  added entry too.
  Exit 1 when the script misbehaves.
#>
$ErrorActionPreference = 'Stop'
$tool = Join-Path $PSScriptRoot 'crossings.ps1'
$shell = [Diagnostics.Process]::GetCurrentProcess().MainModule.FileName
$repo = Join-Path ([IO.Path]::GetTempPath()) ("clinichub-crossings-selftest-" + [guid]::NewGuid().ToString('N'))
$failures = New-Object System.Collections.ArrayList
$backend = 'tests/ClinicHub.UnitTests/Architecture/ModuleCrossings.cs'
$web = 'ClinicHub.Web/eslint/moduleCrossings.js'
$requests = 'tests/ClinicHub.UnitTests/Architecture/RequestsWithoutAct.cs'
$pages = @('ClinicHub.Web/eslint/oldPages.js', 'ClinicHub.Web/eslint/oldLibraryUses.js')

function Invoke-Quiet([string[]] $arguments) {
    $ErrorActionPreference = 'Continue'
    git -C $repo -c user.name=test -c user.email=test@example.com -c commit.gpgsign=false -c core.autocrlf=false @arguments 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "git $($arguments -join ' ') failed" }
}

function Set-List([string] $path, [string[]] $entries, [string] $before = '') {
    $file = Join-Path $repo $path
    New-Item -ItemType Directory -Force (Split-Path $file) | Out-Null
    $lines = if ($path -notlike '*.js') {
        @('internal static class ModuleCrossings', '{', '    public static readonly string[] All =', '    [') + @($entries | ForEach-Object { "        `"$_`"," }) + @("    ]$before;", '}')
    } else { @('export default [') + @($entries | ForEach-Object { "  '$_'," }) + @("]$before") }
    [IO.File]::WriteAllLines($file, [string[]]$lines)
}

$oldNames = @('a.OldCommand', 'b.OldQuery')
function Set-Lists([string[]] $entries) { Set-List $backend $entries; Set-List $web $entries; Set-List $requests $oldNames; foreach ($path in $pages) { Set-List $path $oldPages } }
$oldPages = @('src/app/App.tsx', 'src/features/old')

function Invoke-Tool {
    $ErrorActionPreference = 'Continue'
    $text = & $shell -NoProfile -ExecutionPolicy Bypass -File $tool -Root $repo -Base base 2>&1 | Out-String -Width 4096
    return @{ Code = $LASTEXITCODE; Text = $text }
}

# $names: every entry the refusal must name, as the script writes it
function Test-Change([string] $name, [string[]] $now, [int] $expected, [string[]] $names = @()) {
    Set-Lists $now
    Test-Result $name $expected $names @($backend, $web)
}

function Test-Names([string] $name, [string[]] $now, [int] $expected, [string[]] $names = @()) {
    Set-Lists $old
    Set-List $requests $now
    Test-Result $name $expected $names @($requests)
}

function Test-Pages([string] $name, [string[]] $now, [int] $expected, [string[]] $names = @()) {
    Set-Lists $old
    foreach ($path in $pages) { Set-List $path $now }
    Test-Result $name $expected $names $pages
}

function Test-Result([string] $name, [int] $expected, [string[]] $names, [string[]] $paths) {
    $result = Invoke-Tool
    if ($result.Code -ne $expected) { [void]$failures.Add("$($name): exit $($result.Code), expected $expected"); return }
    $said = @([regex]::Matches($result.Text, '(?m)^(\S+): ((?:added|repeated): .*?)\s*$') | ForEach-Object { "$($_.Groups[1].Value) $($_.Groups[2].Value)" })
    $wanted = @(foreach ($path in $paths) { $names | ForEach-Object { "$path $_" } })
    if (($said -join '|') -cne ($wanted -join '|')) { [void]$failures.Add("$($name): said '$($said -join '|')', expected '$($wanted -join '|')'") }
}

$old = @('a.X -> b.Y', 'a.X -> c.Z', 'd.V -> b.Y')
try {
    New-Item -ItemType Directory $repo | Out-Null
    Invoke-Quiet @('init', '-q', '-b', 'base')
    Set-Lists $old
    Invoke-Quiet @('add', '-A')
    Invoke-Quiet @('commit', '-q', '-m', 'base')
    Invoke-Quiet @('checkout', '-q', '-b', 'work')

    Test-Change 'the same list' $old 0
    Test-Change 'a shorter list' @('a.X -> b.Y') 0
    Test-Change 'an empty list' @() 0
    Test-Change 'an added entry' ($old + 'e.New -> b.Y') 1 @('added: e.New -> b.Y')
    Test-Change 'two added entries' (@('e.New -> b.Y') + $old + 'e.New -> c.Z') 1 @('added: e.New -> b.Y', 'added: e.New -> c.Z')
    Test-Change 'an added entry beside an unrelated removed one' @('a.X -> b.Y', 'a.X -> c.Z', 'e.New -> f.Other') 1 @('added: e.New -> f.Other')
    Test-Change 'an entry that differs in its letters only' @('a.X -> b.Y', 'a.x -> b.Y', 'a.X -> c.Z', 'd.V -> b.Y') 1 @('added: a.x -> b.Y')
    Test-Change 'a repeated entry' ($old + 'd.V -> b.Y') 1 @('repeated: d.V -> b.Y')
    Test-Change 'a renamed user' @('a.Renamed -> b.Y', 'a.Renamed -> c.Z', 'd.V -> b.Y') 0
    Test-Change 'a renamed target' @('a.X -> b.Renamed', 'a.X -> c.Z', 'd.V -> b.Renamed') 0
    Test-Change 'both ends renamed at once' @('e.New -> f.New', 'a.X -> c.Z', 'd.V -> b.Y') 1 @('added: e.New -> f.New')
    Test-Change 'one removed entry for two added ones' @('a.X -> b.Y', 'a.X -> c.Z', 'd.V -> f.One', 'd.V -> f.Two') 1 @('added: d.V -> f.Two')
    # The first added entry could take either removed one, the second only one of them: both have a place
    Test-Change 'renames that only fit in one way' @('a.X -> f.One', 'a.X -> g.Two', 'd.V -> b.Y') 0
    Test-Change 'renames where the first must give way' @('d.V -> c.Z', 'h.W -> c.Z', 'a.X -> b.Y') 0

    Test-Pages 'fewer old pages' @('src/app/App.tsx') 0
    Test-Pages 'an added old page' ($oldPages + 'src/features/new-one') 1 @('added: src/features/new-one')
    Test-Pages 'a renamed old page' @('src/app/App.tsx', 'src/features/other') 1 @('added: src/features/other')
    foreach ($path in $pages) {
        Set-Lists $old
        Remove-Item (Join-Path $repo $path)
        if ((Invoke-Tool).Code -eq 0) { [void]$failures.Add("a deleted list ($path) passed") }
    }

    Test-Names 'the same names' $oldNames 0
    Test-Names 'fewer names' @('b.OldQuery') 0
    Test-Names 'no name left' @() 0
    Test-Names 'an added name' ($oldNames + 'c.NewCommand') 1 @('added: c.NewCommand')
    Test-Names 'an added name in the place of a removed one' @('a.NewCommand', 'b.OldQuery') 1 @('added: a.NewCommand')
    Test-Names 'a repeated name' ($oldNames + 'b.OldQuery') 1 @('repeated: b.OldQuery')

    foreach ($path in @($backend, $web)) {
        Set-Lists $old
        Set-List $path $old '.concat(["e.New -> b.Y"])'
        if ((Invoke-Tool).Code -ne 1) { [void]$failures.Add("a list with code after it ($path) passes") }
        Set-Lists $old
        Set-List $path ($old + '" + more + "')
        if ((Invoke-Tool).Code -ne 1) { [void]$failures.Add("a list with a line that is no plain entry ($path) passes") }
    }

    # A list this branch deleted: nothing would be compared any more
    foreach ($path in @($backend, $web, $requests)) {
        Set-Lists $old
        Remove-Item (Join-Path $repo $path)
        if ((Invoke-Tool).Code -eq 0) { [void]$failures.Add("a deleted list ($path) passes") }
    }

    # An entry the base removed after this branch left it isn't added here
    Set-Lists $old
    Invoke-Quiet @('checkout', '-q', 'base')
    Set-Lists @('a.X -> b.Y')
    Invoke-Quiet @('commit', '-qam', 'shrink')
    Invoke-Quiet @('checkout', '-q', 'work')
    if ((Invoke-Tool).Code -ne 0) { [void]$failures.Add('an entry removed on the base branch counts as added here') }

    # A committed entry counts like one not committed yet
    Set-Lists ($old + 'e.New -> b.Y')
    Invoke-Quiet @('commit', '-qam', 'grow')
    if ((Invoke-Tool).Code -ne 1) { [void]$failures.Add('an added entry passes once it is committed') }

    # The base has no list yet: nothing to compare with
    Invoke-Quiet @('checkout', '-q', '--orphan', 'fresh')
    Invoke-Quiet @('rm', '-rqf', '.')
    Invoke-Quiet @('commit', '-q', '--allow-empty', '-m', 'empty')
    Invoke-Quiet @('branch', '-f', 'base', 'fresh')
    Set-Lists $old
    if ((Invoke-Tool).Code -ne 0) { [void]$failures.Add('a list the base does not have yet is refused') }
}
finally {
    if (Test-Path $repo) { Remove-Item -Recurse -Force $repo }
}

if ($failures.Count -gt 0) {
    $failures | ForEach-Object { Write-Host "  crossings self-test: $_" -ForegroundColor Red }
    exit 1
}
Write-Host '  crossings self-test: ok (same, shorter and renamed lists pass; added, repeated and hidden entries fail and are named; all three lists)'
exit 0
