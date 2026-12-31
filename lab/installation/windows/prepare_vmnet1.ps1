<#
Prepare VMware's VMnet1 network for the lab. Requests administrator permissions (UAC window).

Usage: powershell -ExecutionPolicy Bypass -File lab\installation\windows\prepare_vmnet1.ps1

- Turns off VMware's DHCP on VMnet1: if left on there would be three DHCP servers in attack 2.
- Disables IPv4/IPv6 and the other Windows protocols on the "VMware Network Adapter VMnet1" adapter
  (leaves only Npcap, which GNS3 uses): this way Windows does not inject its own traffic into the lab.
Requirement: VMware Workstation installed (VMnet1 exists by default as a host-only network).
Equivalent to doing it by hand in Virtual Network Editor (uncheck "Use local DHCP service") and in ncpa.cpl.
#>
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
  Start-Process powershell -Verb RunAs -Wait -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$PSCommandPath`""
  Get-Content (Join-Path $env:TEMP 'prepare_vmnet1.log') -ErrorAction SilentlyContinue
  exit
}
$log = Join-Path $env:TEMP 'prepare_vmnet1.log'
"=== $(Get-Date) ===" | Out-File $log
try {
  Set-ItemProperty 'HKLM:\SOFTWARE\VMware, Inc.\VMnetLib\VMnetConfig\vmnet1\DHCP' -Name UseDHCP -Value 0 -Type DWord
  'VMware DHCP on VMnet1: disabled' | Out-File $log -Append
} catch { "ERROR registry: $_" | Out-File $log -Append }
$name = 'VMware Network Adapter VMnet1'
Get-NetAdapterBinding -Name $name | Where-Object { $_.ComponentID -ne 'INSECURE_NPCAP' -and $_.ComponentID -ne 'NPCAP' -and $_.Enabled } | ForEach-Object {
  try { Disable-NetAdapterBinding -Name $name -ComponentID $_.ComponentID -ErrorAction Stop; "disabled: $($_.DisplayName)" | Out-File $log -Append }
  catch { "ERROR $($_.ComponentID): $_" | Out-File $log -Append }
}
Get-NetAdapterBinding -Name $name | Select-Object DisplayName, Enabled | Format-Table | Out-String | Out-File $log -Append
'LISTO' | Out-File $log -Append
