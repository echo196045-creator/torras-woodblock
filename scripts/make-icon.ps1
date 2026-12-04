# 从 assets/muyu.png 生成 Windows 应用图标 build/icon.ico（多尺寸，PNG 内嵌）
Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$srcPath = Join-Path $root 'src\renderer\assets\muyu.png'
$outDir = Join-Path $root 'build'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$tmp = Join-Path $env:TEMP ('icon_' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force -Path $tmp | Out-Null

# 1) 512 画布：木鱼居中，占 88%
$canvasSize = 512
$canvas = New-Object System.Drawing.Bitmap $canvasSize, $canvasSize
$g = [System.Drawing.Graphics]::FromImage($canvas)
$g.Clear([System.Drawing.Color]::Transparent)
$g.InterpolationMode = 'HighQualityBicubic'
$g.PixelOffsetMode = 'HighQuality'
$src = [System.Drawing.Image]::FromFile($srcPath)
$w = [int]($canvasSize * 0.88)
$h = [int]($src.Height * $w / $src.Width)
$g.DrawImage($src, [int](($canvasSize - $w) / 2), [int](($canvasSize - $h) / 2), $w, $h)
$g.Dispose(); $src.Dispose()

# 2) 生成各尺寸 PNG
$sizes = 16, 24, 32, 48, 64, 128, 256
$files = @()
foreach ($s in $sizes) {
  $bmp = New-Object System.Drawing.Bitmap $s, $s
  $gg = [System.Drawing.Graphics]::FromImage($bmp)
  $gg.InterpolationMode = 'HighQualityBicubic'
  $gg.PixelOffsetMode = 'HighQuality'
  $gg.DrawImage($canvas, 0, 0, $s, $s)
  $gg.Dispose()
  $p = Join-Path $tmp "i$s.png"
  $bmp.Save($p, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  $files += [pscustomobject]@{ Size = $s; Path = $p }
}
$canvas.Dispose()

# 3) 写 ICO（ICONDIR + ICONDIRENTRY + PNG payload）
$ms = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter $ms
$bw.Write([UInt16]0)                 # reserved
$bw.Write([UInt16]1)                 # type = icon
$bw.Write([UInt16]$files.Count)      # count
$offset = 6 + 16 * $files.Count
$payloads = @()
foreach ($f in $files) {
  $bytes = [System.IO.File]::ReadAllBytes($f.Path)
  $payloads += , $bytes
  $dim = if ($f.Size -ge 256) { 0 } else { $f.Size }
  $bw.Write([byte]$dim)              # width
  $bw.Write([byte]$dim)              # height
  $bw.Write([byte]0)                 # palette
  $bw.Write([byte]0)                 # reserved
  $bw.Write([UInt16]1)               # planes
  $bw.Write([UInt16]32)              # bpp
  $bw.Write([UInt32]$bytes.Length)
  $bw.Write([UInt32]$offset)
  $offset += $bytes.Length
}
foreach ($p in $payloads) { $bw.Write($p) }
$bw.Flush()
$icoPath = Join-Path $outDir 'icon.ico'
[System.IO.File]::WriteAllBytes($icoPath, $ms.ToArray())
$bw.Dispose(); $ms.Dispose()

Remove-Item -Recurse -Force $tmp
Write-Output ("icon.ico -> {0} bytes" -f (Get-Item $icoPath).Length)
