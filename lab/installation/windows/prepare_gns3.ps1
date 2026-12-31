<#
Configure GNS3 (local server) the way we use it in the project. Does not require administrator.

Usage: powershell -ExecutionPolicy Bypass -File lab\installation\windows\prepare_gns3.ps1

- [Qemu] no hardware acceleration: the IOSvL2 switch runs in software, compatible with Hyper-V/WSL2.
- [VPCS] path to vpcs.exe: the GUI sets it by itself, but a headless server (agents,
  automation) will not start PC1/SRV20 without it.
Close GNS3 before running it. It makes a backup of the file (.bak).
#>
$ini = Join-Path $env:APPDATA 'GNS3\2.2\gns3_server.ini'
if (-not (Test-Path $ini)) { throw "$ini does not exist. Open GNS3 once (local mode) and run again." }
Copy-Item $ini "$ini.bak" -Force
$text = Get-Content $ini -Raw
$vpcs = 'C:\Program Files\GNS3\vpcs\vpcs.exe'
if ($text -notmatch '(?m)^\[Qemu\]') { $text += "`r`n[Qemu]`r`nenable_hardware_acceleration = False`r`nrequire_hardware_acceleration = False`r`n" }
if ($text -notmatch '(?m)^\[VPCS\]') { $text += "`r`n[VPCS]`r`nvpcs_path = $vpcs`r`n" }
Set-Content $ini $text -NoNewline
Get-Content $ini | Select-String -Pattern 'Qemu|acceleration|VPCS|vpcs_path'
