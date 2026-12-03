$root = 'c:\Users\Administrator\Downloads\sekul'
$dirs = @('src','public','scripts','tests','prisma','docs','anti-slop')
$files = @()
foreach ($d in $dirs) {
  $files += Get-ChildItem -LiteralPath (Join-Path $root $d) -Recurse -File | ForEach-Object {
    'put "' + $_.FullName + '" "' + ($_.FullName.Substring($root.Length + 1).Replace('\','/')) + '"'
  }
}
$batches = [math]::Ceiling($files.Count / 15)
for ($i = 0; $i -lt $batches; $i++) {
  $start = $i * 15
  $take = [math]::Min(15, $files.Count - $start)
  $lines = @('pwd') + $files[$start..($start + $take - 1)] + @('bye')
  $lines | Set-Content -LiteralPath (Join-Path $root ('scripts\batch-' + ($i + 1) + '.txt')) -Encoding ascii
}
Write-Output ('files=' + $files.Count + ' batches=' + $batches)
