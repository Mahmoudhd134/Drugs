<#
.SYNOPSIS
    Puts the doctor's ready database next to the program and builds the installer.
.DESCRIPTION
    -Database has no default on purpose: it is the database you prepared for this doctor (clinic, doctor, print template).
    It is only read. Its copy goes into a new PostgreSQL data folder (desktop\out\data), with the files its Attachments table
    names, new secrets, and no login sessions. Run build.ps1 first.
.PARAMETER Database
    The prepared database on your local PostgreSQL.
.PARAMETER SuperAdminPhone
    Stays a super admin on the doctor's PC. The app removes that role from every phone not listed at startup, and only a
    super admin can change the print template.
.PARAMETER AttachmentsFolder
    Where the app kept the database's files (the paper picture). The default is the Development default.
.PARAMETER ActivationSecretFile
    The base32 TOTP secret the installer checks activation codes against, the same one build.ps1 put in the launcher. Kept
    outside the repository; add it to your authenticator app once.
#>
param(
    [Parameter(Mandatory)][string]$Database,
    [Parameter(Mandatory)][string]$SuperAdminPhone,
    [string]$ActivationSecretFile = (Join-Path $env:USERPROFILE ".clinichub\totp.secret"),
    [string]$SourceHost = "localhost",
    [int]$SourcePort = 5432,
    [string]$SourceUser = "drags",
    [string]$SourcePassword = "drags",
    [string]$AttachmentsFolder = (Join-Path $env:LOCALAPPDATA "ClinicHub\attachments"),
    [switch]$SkipInstaller
)

$ErrorActionPreference = "Stop"
$outRoot = Join-Path $PSScriptRoot "out"
$app = Join-Path $outRoot "app"
$data = Join-Path $outRoot "data"
$temp = Join-Path $outRoot "temp"
$pgBin = Join-Path $app "pgsql\bin"
$pgData = Join-Path $data "pgdata"
$buildPort = 55431

if (-not (Test-Path (Join-Path $pgBin "postgres.exe"))) { throw "Run build.ps1 first." }

function New-Secret {
    $bytes = New-Object byte[] 32
    [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    return -join ($bytes | ForEach-Object { $_.ToString("x2") })
}

function Invoke-Checked([string]$Exe, [string[]]$Arguments) {
    & (Join-Path $pgBin "$Exe.exe") @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Exe failed with code $LASTEXITCODE" }
}

# Not called directly: PostgreSQL would inherit this script's output handles and hold them until it stops
function Invoke-PgCtl([string]$Arguments) {
    $process = Start-Process (Join-Path $pgBin "pg_ctl.exe") -ArgumentList $Arguments -WindowStyle Hidden -PassThru
    $null = $process.Handle
    $process.WaitForExit()
    if ($process.ExitCode -ne 0) { throw "pg_ctl $Arguments failed with code $($process.ExitCode)" }
}

function Invoke-Query([string]$TargetDatabase, [int]$Port, [string]$User, [string]$Sql, [string]$TargetHost = "127.0.0.1") {
    $file = Join-Path $temp "query.sql"
    [IO.File]::WriteAllText($file, $Sql)
    $result = & (Join-Path $pgBin "psql.exe") -h $TargetHost -p $Port -U $User -d $TargetDatabase -v ON_ERROR_STOP=1 -At -f $file
    if ($LASTEXITCODE -ne 0) { throw "psql failed with code $LASTEXITCODE" }
    return $result
}

foreach ($folder in $data, $temp) { if (Test-Path $folder) { Remove-Item $folder -Recurse -Force } }
New-Item -ItemType Directory -Force $data, $temp, (Join-Path $data "attachments") | Out-Null

$secrets = @{ DatabasePassword = New-Secret; JwtSigningKey = New-Secret; OtpHashKey = New-Secret; SuperAdminPhone = $SuperAdminPhone }
$started = $false
try {
    Write-Host "==> 1/5  Checking the source database '$Database'" -ForegroundColor Cyan
    $env:PGPASSWORD = $SourcePassword
    $clinics = Invoke-Query $Database $SourcePort $SourceUser 'select count(*) from "Clinics" where not "IsTemplate" and "DeletedAt" is null' $SourceHost
    $drugs = Invoke-Query $Database $SourcePort $SourceUser 'select count(*) from "Drugs" where "ClinicId" is null' $SourceHost
    Write-Host "    clinics: $clinics, shared drugs: $drugs"
    if ([int]$clinics -eq 0) { Write-Warning "This database has no clinic: the doctor will have nothing to enter." }
    if ([int]$drugs -eq 0) { Write-Warning "This database has no shared drug catalog." }
    $storageKeys = @(Invoke-Query $Database $SourcePort $SourceUser 'select "StorageKey" from "Attachments"' $SourceHost)

    Write-Host "==> 2/5  Copying it" -ForegroundColor Cyan
    $dump = Join-Path $temp "source.dump"
    Invoke-Checked "pg_dump" @("-h", $SourceHost, "-p", $SourcePort, "-U", $SourceUser, "-d", $Database, "-Fc", "--no-owner", "--no-privileges", "-f", $dump)

    Write-Host "==> 3/5  Creating the data folder" -ForegroundColor Cyan
    $passwordFile = Join-Path $temp "password.txt"
    [IO.File]::WriteAllText($passwordFile, $secrets.DatabasePassword)
    # The same locale as the local server, so names sort on the doctor's PC as they did when you prepared them
    Invoke-Checked "initdb" @("-D", $pgData, "-U", "clinichub", "-A", "scram-sha-256", "--pwfile=$passwordFile", "-E", "UTF8", "--locale=English_United States.1252")
    Invoke-PgCtl "start -D `"$pgData`" -w -t 120 -l `"$(Join-Path $temp 'postgres.log')`" -o `"-p $buildPort -c listen_addresses=127.0.0.1`""
    $started = $true
    $env:PGPASSWORD = $secrets.DatabasePassword
    Invoke-Query "postgres" $buildPort "clinichub" 'create database clinichub' | Out-Null
    Invoke-Checked "pg_restore" @("-h", "127.0.0.1", "-p", $buildPort, "-U", "clinichub", "-d", "clinichub", "--no-owner", "--no-privileges", "--exit-on-error", $dump)
    Invoke-Query "clinichub" $buildPort "clinichub" 'delete from "Sessions"; delete from "OtpCodes"; vacuum analyze;' | Out-Null

    Write-Host "==> 4/5  Copying the database's files" -ForegroundColor Cyan
    foreach ($key in $storageKeys | Where-Object { $_ }) {
        $source = Join-Path $AttachmentsFolder $key
        if (-not (Test-Path $source)) { throw "The database names a file that is not in ${AttachmentsFolder}: $key" }
        $target = Join-Path (Join-Path $data "attachments") $key
        New-Item -ItemType Directory -Force (Split-Path $target -Parent) | Out-Null
        Copy-Item $source $target
    }
    Write-Host "    files: $(@($storageKeys | Where-Object { $_ }).Count)"
    [IO.File]::WriteAllText((Join-Path $data "desktop.json"), ($secrets | ConvertTo-Json))
}
finally {
    if ($started) { Invoke-PgCtl "stop -D `"$pgData`" -m fast -w" }
    Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
    if (Test-Path $temp) { Remove-Item $temp -Recurse -Force }
}

if ($SkipInstaller) {
    Write-Host "Done: $data. Try it: out\app\ClinicHub.Desktop.exe --data out\data" -ForegroundColor Green
    return
}

Write-Host "==> 5/5  Building the installer" -ForegroundColor Cyan
$iscc = @("${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe", "$env:ProgramFiles\Inno Setup 6\ISCC.exe", "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $iscc) { throw "Inno Setup 6 is not installed. The data folder is ready; install it, then run this script again." }
if (-not (Test-Path $ActivationSecretFile)) { throw "The activation secret is not in $ActivationSecretFile." }
$activationSecret = (Get-Content $ActivationSecretFile -Raw).Trim()
if ($activationSecret -notmatch '^[A-Z2-7]{16,}$') { throw "$ActivationSecretFile does not hold a base32 secret." }
& $iscc "/DOut=$outRoot" "/DActivationSecret=$activationSecret" (Join-Path $PSScriptRoot "installer.iss")
if ($LASTEXITCODE -ne 0) { throw "ISCC failed" }
Write-Host "Done: $(Join-Path $outRoot 'installer\ClinicHub-Setup.exe')" -ForegroundColor Green
