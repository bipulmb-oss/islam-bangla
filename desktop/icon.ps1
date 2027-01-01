# docs/icon.svg-এর ছবিটাই islam.ico করে
param($out)
Add-Type -AssemblyName System.Drawing
$pngs = foreach ($s in 256,64,48,32,16) {
  $b = New-Object Drawing.Bitmap $s,$s; $g = [Drawing.Graphics]::FromImage($b); $g.SmoothingMode='AntiAlias'; $g.ScaleTransform($s/108,$s/108)
  $teal = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(12,79,74)); $gold = New-Object Drawing.SolidBrush ([Drawing.Color]::FromArgb(244,201,138))
  $p = New-Object Drawing.Drawing2D.GraphicsPath
  $p.AddArc(0,0,48,48,180,90); $p.AddArc(60,0,48,48,270,90); $p.AddArc(60,60,48,48,0,90); $p.AddArc(0,60,48,48,90,90); $g.FillPath($teal,$p)
  $g.FillRectangle($gold,34,60,40,18)
  $p = New-Object Drawing.Drawing2D.GraphicsPath; $p.AddBezier(38,58,33,43,47,36,54,28); $p.AddBezier(54,28,61,36,75,43,70,58); $g.FillPath($gold,$p)
  $p = New-Object Drawing.Drawing2D.GraphicsPath; $p.AddBezier(49,69,49,66,51,64,54,62); $p.AddBezier(54,62,57,64,59,66,59,69); $p.AddLine(59,78,49,78); $g.FillPath($teal,$p)
  $m = New-Object IO.MemoryStream; $b.Save($m,'Png'); ,@($s,$m.ToArray())
}
$w = New-Object IO.BinaryWriter ([IO.File]::Create($out))
$w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]$pngs.Count); $at = 6+16*$pngs.Count
foreach ($p in $pngs) { $d=[byte]($p[0]%256); $w.Write($d); $w.Write($d); $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]32); $w.Write([uint32]$p[1].Length); $w.Write([uint32]$at); $at += $p[1].Length }
foreach ($p in $pngs) { $w.Write([byte[]]$p[1]) }
$w.Close()
