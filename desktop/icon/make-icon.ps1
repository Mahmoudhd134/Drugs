<#
.SYNOPSIS
    Draws the app icon (a capsule on the app's teal) into ClinicHub.Desktop\app.ico and icon\app-256.png.
.DESCRIPTION
    Drawn as vectors at each size the icon holds, so the small sizes stay sharp. Needs only Windows PowerShell (System.Drawing).
    The icon is committed; run this again only to change it.
#>
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing

function New-RoundedRect([float]$X, [float]$Y, [float]$W, [float]$H, [float]$R) {
    $path = New-Object Drawing.Drawing2D.GraphicsPath
    $d = 2 * $R
    $path.AddArc($X, $Y, $d, $d, 180, 90)
    $path.AddArc($X + $W - $d, $Y, $d, $d, 270, 90)
    $path.AddArc($X + $W - $d, $Y + $H - $d, $d, $d, 0, 90)
    $path.AddArc($X, $Y + $H - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    return $path
}

function New-IconBitmap([int]$Size) {
    $bitmap = New-Object Drawing.Bitmap $Size, $Size, ([Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [Drawing.Graphics]::FromImage($bitmap)
    $g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.PixelOffsetMode = [Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([Drawing.Color]::Transparent)
    $s = $Size / 256.0
    $g.ScaleTransform($s, $s)

    # Tile: the app's teal, lighter at the top
    $tile = New-RoundedRect 8 8 240 240 56
    $tileBrush = New-Object Drawing.Drawing2D.LinearGradientBrush (New-Object Drawing.PointF 0, 8), (New-Object Drawing.PointF 0, 248),
        ([Drawing.Color]::FromArgb(255, 0x14, 0xB8, 0xA6)), ([Drawing.Color]::FromArgb(255, 0x0F, 0x76, 0x6E))
    $g.FillPath($tileBrush, $tile)

    # Capsule, turned 45 degrees around the centre: a white half and an indigo half (the app's secondary colour)
    $g.TranslateTransform(128, 128)
    $g.RotateTransform(-45)
    $length = 176; $thick = 72; $r = $thick / 2
    $shadow = New-RoundedRect (-$length / 2 + 4) (-$thick / 2 + 8) $length $thick $r
    $g.FillPath((New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(70, 0, 40, 40))), $shadow)

    $capsule = New-RoundedRect (-$length / 2) (-$thick / 2) $length $thick $r
    $g.SetClip($capsule)
    $g.FillRectangle((New-Object Drawing.SolidBrush ([Drawing.Color]::White)), (-$length / 2), (-$thick / 2), ($length / 2), $thick)
    $g.FillRectangle((New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(255, 0x63, 0x66, 0xF1))), 0, (-$thick / 2), ($length / 2), $thick)
    # Shine along the top of both halves
    $g.FillRectangle((New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(60, 255, 255, 255))), (-$length / 2), (-$thick / 2), $length, ($thick * 0.28))
    $g.ResetClip()
    $g.DrawPath((New-Object Drawing.Pen ([Drawing.Color]::FromArgb(40, 0, 0, 0)), 2), $capsule)
    $g.DrawLine((New-Object Drawing.Pen ([Drawing.Color]::FromArgb(50, 0, 0, 0)), 2), 0, (-$thick / 2), 0, ($thick / 2))

    $g.Dispose()
    return $bitmap
}

$sizes = 16, 20, 24, 32, 40, 48, 64, 128, 256
$images = foreach ($size in $sizes) {
    $bitmap = New-IconBitmap $size
    $stream = New-Object IO.MemoryStream
    $bitmap.Save($stream, [Drawing.Imaging.ImageFormat]::Png)
    if ($size -eq 256) { $bitmap.Save((Join-Path $PSScriptRoot "app-256.png"), [Drawing.Imaging.ImageFormat]::Png) }
    $bitmap.Dispose()
    , $stream.ToArray()
}

# ICO with PNG entries (Windows Vista and later read them at every size)
$ico = Join-Path (Split-Path $PSScriptRoot -Parent) "ClinicHub.Desktop\app.ico"
$out = New-Object IO.BinaryWriter ([IO.File]::Create($ico))
$out.Write([UInt16]0); $out.Write([UInt16]1); $out.Write([UInt16]$sizes.Count)
$offset = 6 + 16 * $sizes.Count
for ($i = 0; $i -lt $sizes.Count; $i++) {
    $dim = if ($sizes[$i] -ge 256) { 0 } else { $sizes[$i] }
    $out.Write([byte]$dim); $out.Write([byte]$dim); $out.Write([byte]0); $out.Write([byte]0)
    $out.Write([UInt16]1); $out.Write([UInt16]32)
    $out.Write([UInt32]$images[$i].Length); $out.Write([UInt32]$offset)
    $offset += $images[$i].Length
}
foreach ($image in $images) { $out.Write($image) }
$out.Close()
Write-Host "Wrote $ico"
