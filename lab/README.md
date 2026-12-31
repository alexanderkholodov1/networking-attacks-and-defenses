# Lab — rebuild the network from scratch, fast

Everything needed to get the lab running on **any Windows PC**, without depending on how another
machine happens to be configured. This is the quick, step-by-step recipe to get everything ready.

> Want to **understand** what each step does? Read `docs/2_reproducible_tutorial.md`. This document is the quick recipe.

## What's here and where it comes from

| Item | Location | Notes |
|---|---|---|
| Cisco IOSvL2 switch image (`vios_l2-...high_iron_20200929.qcow2`, 90 MB) | **Not included** (licensed Cisco software) | Not redistributed here. The project uses IOSvL2 15.2. Obtain it with a valid Cisco license (CML/VIRL) and place it in `lab/installation/switch/` **without renaming it**. |
| GNS3 appliance for the switch (`.gns3a`) | `lab/installation/switch/` (repo) | |
| Project topology (4 nodes and their links) | `lab/installation/gns3_project/proyecto_redes_202610.gns3project` (repo) | Imported into GNS3; SW1 boots unconfigured, apply the baseline after import (step 6) |
| Same topology exported from a second machine | `lab/installation/gns3_project/proyecto_redes_202610_local.gns3project` (repo) | Backup: the same 4 nodes (SW1, PC1, SRV20, KALI) on the local server; use it if the previous one fails to import |
| MD5 sum of the switch image | declared in `lab/installation/switch/cisco-iosvl2.gns3a` (repo) | `99ecab32de12410c533e6abd4e9710aa`: verify the image before using it |
| Windows and Kali preparation scripts | `lab/installation/windows/`, `lab/installation/kali/` (repo) | |
| Scripts that run the experiments | `code/` (repo) | Optional |
| GNS3 2.2.61 installer (`GNS3-2.2.61-all-in-one.exe`, 104 MB) | https://github.com/GNS3/gns3-gui/releases/download/v2.2.61/GNS3-2.2.61-all-in-one.exe | SHA256 `32956fb74b130f709ca09a18d05371cd5f7608215daa03f63f3ba745c809f765`. Includes Wireshark and Npcap |
| Wireshark 4.6.8 (`Wireshark-4.6.8-x64.exe`) | https://www.wireshark.org/download.html | Only if it was not installed with GNS3 |
| VMware Workstation Pro (version used: 26.0.1) | https://support.broadcom.com (*My Downloads → VMware Workstation Pro*) | Free for personal use; Broadcom requires creating an account to download |
| Kali Linux 2026.3 VM for VMware | Official: https://www.kali.org/get-kali/#kali-virtual-machines | ~3.9 GB; SHA256 `f7a008dfc78de660f8e98b8cbbf94c36688e5441bf53d6c32643f0573177a096` |
| Python 3 (`requests`) | https://www.python.org | Only for the automation (GNS3 REST API client) |

## Recipe (≈ 45 min, most of it waiting for downloads)

1. **Install** GNS3 2.2.61 and VMware Workstation (official links above). Keep Npcap if the installer offers to replace it.
2. **GNS3 and switch:** follow `lab/installation/switch/gns3_and_switch_setup.md` (local mode, IOSvL2 template with the image
   from `lab/installation/switch/`, under its original name: the project looks it up by that name). Then:
   ```powershell
   powershell -ExecutionPolicy Bypass -File lab\installation\windows\prepare_gns3.ps1
   ```
   (leaves GNS3 without hardware acceleration and with the VPCS path set).
3. **Isolated VMnet1 network** (asks for administrator permission once):
   ```powershell
   powershell -ExecutionPolicy Bypass -File lab\installation\windows\prepare_vmnet1.ps1
   ```
4. **Kali:** download the official VM for VMware, unpack it with 7-Zip into `Documents\Virtual Machines\`, and:
   ```powershell
   powershell -ExecutionPolicy Bypass -File lab\installation\kali\prepare_kali.ps1 -Vmx "C:\Users\<your user>\Documents\Virtual Machines\kali-linux-2026.3-vmware-amd64.vmwarevm\kali-linux-2026.3-vmware-amd64.vmx"
   ```
   Adjusts the VM (1.5 GB, 2 CPU, VMnet1 + NAT), installs the tools, sets `10.0.10.66`, copies
   `arp_mitm.py` and `rogue-dnsmasq.conf`, and disconnects NAT. If VMware asks "moved or copied", answer *copied*.
5. **Topology:** GNS3 → *File → Import portable project* → `lab/installation/gns3_project/proyecto_redes_202610.gns3project`.
   The `KALI` Cloud already points to *VMware Network Adapter VMnet1*. Start everything (▶); the switch takes 1–2 min.
6. **Switch baseline and hosts:** the portable project ships the topology, not the licensed Cisco disk, so SW1 boots
   unconfigured. Apply the baseline once — open the SW1 console and paste `lab/configs/sw1_base.cfg` **in blocks**, then
   `copy running-config startup-config` (details in `docs/2_reproducible_tutorial.md`, Part 4). Saving it once is what
   lets the automation and the `configure replace nvram:startup-config` restores work. Then PC1 requests an IP on boot;
   if `show ip` does not show `10.0.10.11`, open its console → `ip dhcp` (repeat if it answers `Can't find dhcp server`).
   SRV20 already has its IP.
7. **Check the baseline:** `lab/baseline_check.md`. In short:
   `PC1> ping 10.0.20.11` responds; `kali$ ping -c3 10.0.20.11` → *Packet filtered*.

Done: the attacks are run with `scenarios/<attack>/commands.md` or with the automation.

## Automation

To repeat the experiments automatically once the lab is built, see [`code/README.md`](../code/README.md).

## Known issues

| Symptom | Fix |
|---|---|
| Windows runs out of memory and GNS3 crashes | Close Chrome; keep Kali at 1.5 GB (the script already sets this) |
| The Cloud does not show VMnet1 | Open GNS3 as administrator; [x] *Show special Ethernet interfaces* |
| `configure replace` takes minutes or says `Rollback aborted` | Normal in IOSv; restore with the `no ...` commands from each `defense.md` |
| VPCS does not start from a server without an interface | `prepare_gns3.ps1` (VPCS path) |
