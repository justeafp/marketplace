$pscp = 'C:\Program Files\PuTTY\pscp.exe'
$auth = @('-batch','-pw','exeren12','-P','2022','-hostkey','SHA256:RBfw6ISVXcSMADHkckGo4RiT3vIBZamnACuZmJTGbAg')
$root = 'c:\Users\Administrator\Downloads\sekul'
$remoteHost = 'rensth180.c37e9cec38e9@163.52.135.176'
foreach ($d in @('src','public','scripts','tests','prisma','docs','anti-slop')) {
  $src = Join-Path $root $d
  $remote = $remoteHost + ':' + $d
  $out = & $pscp @auth @('-r', $src, $remote) 2>&1
  $err = @($out | Select-String -Pattern 'FATAL|Failure|failure|No such file|refused')
  Write-Output ("$d : " + $(if($err.Count){'issues='+$err.Count}else{'OK'}))
  if ($err.Count) { $err | Select-Object -First 3 | ForEach-Object { Write-Output ('  '+$_.ToString().Trim()) } }
}
