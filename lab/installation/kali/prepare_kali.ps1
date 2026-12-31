<#
Prepare the official Kali VM (VMware) for the lab, from Windows, without touching anything by hand.

Usage: powershell -ExecutionPolicy Bypass -File lab\installation\kali\prepare_kali.ps1 -Vmx "C:\...\kali-linux-2026.3-vmware-amd64.vmx"

What it does (in this order):
  1. Adjusts the .vmx: 1.5 GB of RAM, 2 CPU, adapter 1 = host-only (VMnet1) with fixed MAC 00:50:56:00:10:66,
     adapter 2 = NAT (only to install packages).
  2. Powers on the VM and waits for VMware Tools.
  3. Copies the repo's attack files (arp_mitm.py, rogue-dnsmasq.conf) and prepare_kali.sh to Kali.
  4. Runs prepare_kali.sh inside Kali (fixed IP, tools, no IPv6).
  5. Disconnects the NAT adapter and leaves it disconnected at boot (lab isolation).
Requirements: VMware Workstation, the official Kali VM unpacked (user/password kali/kali), VMnet1 prepared
(lab\installation\windows\prepare_vmnet1.ps1).
#>
param([Parameter(Mandatory = $true)][string]$Vmx)
$ErrorActionPreference = 'Stop'
$vmrun = 'C:\Program Files\VMware\VMware Workstation\vmrun.exe'
if (-not (Test-Path $vmrun)) { $vmrun = 'C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe' }
$repo = Resolve-Path (Join-Path $PSScriptRoot '..\..\..')
$cred = @('-gu', 'kali', '-gp', 'kali')

Write-Host '== 1. Adjusting the .vmx'
& $vmrun -T ws stop $Vmx soft 2>$null | Out-Null
$keep = Get-Content -LiteralPath $Vmx | Where-Object { $_ -notmatch '^(ethernet[01]\.|memsize|numvcpus|cpuid\.coresPerSocket|msg\.autoAnswer|displayName) ' }
$keep += @(
  'displayName = "KALI-LAB"', 'memsize = "1536"', 'numvcpus = "2"', 'cpuid.coresPerSocket = "2"', 'msg.autoAnswer = "TRUE"',
  'ethernet0.present = "TRUE"', 'ethernet0.virtualDev = "e1000"', 'ethernet0.connectionType = "hostonly"',
  'ethernet0.addressType = "static"', 'ethernet0.address = "00:50:56:00:10:66"', 'ethernet0.pciSlotNumber = "33"', 'ethernet0.startConnected = "TRUE"',
  'ethernet1.present = "TRUE"', 'ethernet1.virtualDev = "e1000"', 'ethernet1.connectionType = "nat"',
  'ethernet1.addressType = "static"', 'ethernet1.address = "00:50:56:00:08:66"', 'ethernet1.pciSlotNumber = "34"', 'ethernet1.startConnected = "TRUE"')
Set-Content -LiteralPath $Vmx -Value $keep -Encoding ascii

Write-Host '== 2. Powering on Kali'
& $vmrun -T ws start $Vmx gui | Out-Null
$t0 = Get-Date
do { Start-Sleep 8; $st = & $vmrun -T ws checkToolsState $Vmx } until ($st -match 'running' -or ((Get-Date) - $t0).TotalSeconds -gt 420)
if ($st -notmatch 'running') { throw 'VMware Tools did not respond within 7 minutes.' }

Write-Host '== 3. Copying files'
$files = @{
  (Join-Path $repo 'scenarios\arp_spoofing\arp_mitm.py')          = '/home/kali/arp_mitm.py'
  (Join-Path $repo 'scenarios\dhcp_spoofing\rogue-dnsmasq.conf')  = '/home/kali/rogue-dnsmasq.conf'
  (Join-Path $PSScriptRoot 'prepare_kali.sh')                         = '/tmp/prepare_kali.sh'
}
foreach ($k in $files.Keys) { & $vmrun -T ws @cred CopyFileFromHostToGuest $Vmx $k $files[$k] }

Write-Host '== 4. Running prepare_kali.sh (takes a few minutes: downloads packages)'
$natNet = ''
try { $natNet = (Get-ItemProperty 'HKLM:\SOFTWARE\VMware, Inc.\VMnetLib\VMnetConfig\vmnet8').IPSubnetAddress } catch {}
& $vmrun -T ws @cred runProgramInGuest $Vmx /bin/bash -c "echo kali | sudo -S bash -c 'sed -i s/\r$// /tmp/prepare_kali.sh; bash /tmp/prepare_kali.sh $natNet > /tmp/prepare_kali.log 2>&1; chown kali:kali /home/kali/arp_mitm.py /home/kali/rogue-dnsmasq.conf; chmod 644 /tmp/prepare_kali.log'"
& $vmrun -T ws @cred CopyFileFromGuestToHost $Vmx /tmp/prepare_kali.log (Join-Path $env:TEMP 'prepare_kali.log')
Get-Content (Join-Path $env:TEMP 'prepare_kali.log') | Select-Object -Last 15

Write-Host '== 5. Isolating the lab (NAT disconnected)'
& $vmrun -T ws disconnectNamedDevice $Vmx ethernet1
(Get-Content -LiteralPath $Vmx) -replace '^ethernet1\.startConnected = .*', 'ethernet1.startConnected = "FALSE"' | Set-Content -LiteralPath $Vmx -Encoding ascii
Write-Host 'Kali ready: eth0 = 10.0.10.66 on VMnet1; NAT disconnected.'
