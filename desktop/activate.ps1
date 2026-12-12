<#
.SYNOPSIS
    Run by the installer: checks the activation code and writes this PC's fingerprint.
.DESCRIPTION
    The code is a TOTP (6 digits, 30 s) from the package's activation secret, the one in your authenticator app. A code up to
    two steps early or late is accepted, for a clock that is a little off. The fingerprint is an HMAC of this PC's machine ID
    with the same secret, so a copy of the program on another PC does not start. The launcher computes the same machine ID
    (MachineFingerprint.cs): keep the two in step.
    Exit codes: 0 activated, 3 wrong code, 4 any other error. With -Status the same code is also written to that file, last:
    the installer doesn't wait for this process (its window would freeze) but for that file to appear.
#>
param(
    [Parameter(Mandatory)][string]$Code,
    [Parameter(Mandatory)][string]$Secret,
    [Parameter(Mandatory)][string]$Out,
    [string]$Status
)

$ErrorActionPreference = "Stop"

function Complete([int]$ExitCode) {
    if ($Status) {
        # Written whole under another name, then renamed: the installer never reads a half-written file
        [IO.File]::WriteAllText("$Status.part", "$ExitCode")
        Move-Item "$Status.part" $Status -Force
    }
    exit $ExitCode
}

function ConvertFrom-Base32([string]$Text) {
    $alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
    $clean = $Text.ToUpperInvariant().Replace("=", "").Replace(" ", "")
    $bytes = New-Object System.Collections.Generic.List[byte]
    $buffer = 0; $bits = 0
    foreach ($char in $clean.ToCharArray()) {
        $value = $alphabet.IndexOf($char)
        if ($value -lt 0) { throw "The secret is not base32." }
        $buffer = ($buffer -shl 5) -bor $value
        $bits += 5
        if ($bits -ge 8) {
            $bits -= 8
            $bytes.Add([byte](($buffer -shr $bits) -band 0xFF))
        }
    }
    return $bytes.ToArray()
}

function Get-Totp([byte[]]$Key, [long]$Step) {
    $counter = [BitConverter]::GetBytes($Step)
    if ([BitConverter]::IsLittleEndian) { [Array]::Reverse($counter) }
    $hmac = New-Object System.Security.Cryptography.HMACSHA1 (, $Key)
    $hash = $hmac.ComputeHash($counter)
    $offset = $hash[$hash.Length - 1] -band 0x0F
    # [int] first: PowerShell shifts a byte as a byte and loses the high bits
    $binary = (([int]$hash[$offset] -band 0x7F) -shl 24) -bor ([int]$hash[$offset + 1] -shl 16) -bor ([int]$hash[$offset + 2] -shl 8) -bor [int]$hash[$offset + 3]
    return ($binary % 1000000).ToString("D6")
}

function Test-Uuid([string]$Value) {
    if ([string]::IsNullOrWhiteSpace($Value)) { return $false }
    $hex = $Value.Replace("-", "")
    if ($hex -match '^0+$' -or $hex -match '^F+$') { return $false }
    return $Value -ne "03000200-0400-0500-0006-000700080009"
}

function Test-Serial([string]$Value) {
    if ([string]::IsNullOrWhiteSpace($Value)) { return $false }
    $placeholders = "TO BE FILLED BY O.E.M.", "DEFAULT STRING", "NONE", "N/A", "NOT APPLICABLE", "NOT SPECIFIED",
        "SYSTEM SERIAL NUMBER", "BASE BOARD SERIAL NUMBER", "BASEBOARD SERIAL NUMBER", "SERIAL NUMBER", "123456789"
    if ($placeholders -contains $Value) { return $false }
    return -not ($Value -match '^[0\s.\-]+$')
}

# The motherboard's UUID, else its serial number, else Windows' installation ID
function Get-MachineId {
    $uuid = "$((Get-CimInstance Win32_ComputerSystemProduct).UUID)".Trim().ToUpperInvariant()
    if (Test-Uuid $uuid) { return "uuid:$uuid" }
    $serial = "$((Get-CimInstance Win32_BaseBoard | Select-Object -First 1).SerialNumber)".Trim().ToUpperInvariant()
    if (Test-Serial $serial) { return "board:$serial" }
    $guid = (Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Cryptography" -Name MachineGuid).MachineGuid.Trim().ToUpperInvariant()
    return "guid:$guid"
}

try {
    $key = ConvertFrom-Base32 $Secret
    $entered = $Code.Trim()
    $step = [long][math]::Floor([DateTimeOffset]::UtcNow.ToUnixTimeSeconds() / 30)
    $valid = $false
    if ($entered -match '^\d{6}$') {
        foreach ($drift in -2..2) {
            if ((Get-Totp $key ($step + $drift)) -eq $entered) { $valid = $true }
        }
    }
    if (-not $valid) { Complete 3 }

    $hmac = New-Object System.Security.Cryptography.HMACSHA256 (, $key)
    $fingerprint = $hmac.ComputeHash([Text.Encoding]::UTF8.GetBytes("ClinicHub-machine:" + (Get-MachineId)))
    [IO.File]::WriteAllText($Out, (-join ($fingerprint | ForEach-Object { $_.ToString("x2") })))
}
catch {
    Complete 4
}
Complete 0
