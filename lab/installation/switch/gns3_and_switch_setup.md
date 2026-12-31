# Lab setup guide (Cisco switch in GNS3)

Procedure to get the Cisco IOSvL2 switch running inside GNS3 on Windows, exactly as it was set up and validated in the project. It reproduces the configuration that works.

**Scope:** this guide covers GNS3 and the switch. The attacker host (Kali) and building the topology are in `docs/2_reproducible_tutorial.md` (Parts 1 to 3); a quick, script-based version is in `lab/README.md`.

## What is used

- **GNS3** (includes its own QEMU and Wireshark; nothing else required).
- **Cisco IOSvL2 switch image** (`vios_l2-adventerprisek9-m.ssa.high_iron_20200929.qcow2`, IOSvL2 15.2). **Not included in this repository** because it is licensed Cisco software; obtain it with a valid Cisco license (CML/VIRL) and place it in `lab/installation/switch/`.

**The switch does not need** VMware, the GNS3 VM, Hyper-V, or BIOS changes: it runs in software on the GNS3 local server, so it **does not interfere with WSL2 or Docker**. (VMware Workstation is used, but only for the Kali VM, the attacker.)

## Where to get the files

- **GNS3 installer:** https://github.com/GNS3/gns3-gui/releases/download/v2.2.61/GNS3-2.2.61-all-in-one.exe
- **Switch image:** not distributed (Cisco license); obtain it as noted above and copy it to `lab/installation/switch/` **without renaming it**: the imported project looks for exactly `vios_l2-adventerprisek9-m.ssa.high_iron_20200929.qcow2` (MD5 `99ecab32de12410c533e6abd4e9710aa`, the same one declared in `cisco-iosvl2.gns3a`).

---

## 1. Install GNS3

1. Run the official GNS3 installer.
2. Proceed with **Next**, keeping the default values.
3. If the installer offers to replace **Npcap** with an older version, **keep the installed one** (do not replace).
4. Finish the installation.

## 2. Configure GNS3 in local-server mode

1. Open GNS3. In the initial wizard, choose **"Run appliances on my local computer"**.
   - If the wizard does not appear: **Edit → Preferences → GNS3 VM** and **uncheck** "Enable the GNS3 VM".
2. Allow access in the **Windows Firewall** if the system asks.
3. Confirm that the **local server** shows as connected (**green** indicator, bottom-right corner).
4. Close GNS3 completely.

## 3. Enable QEMU software mode

The switch must start without hardware acceleration (unavailable while the Windows hypervisor is active). `lab/installation/windows/prepare_gns3.ps1` does this step for you; by hand:

1. Open in a text editor the file:
   `C:\Users\<user>\AppData\Roaming\GNS3\2.2\gns3_server.ini`
   (the `2.2` folder corresponds to the installed GNS3 version).
2. Add at the end of the file:
   ```
   [Qemu]
   enable_hardware_acceleration = False
   require_hardware_acceleration = False
   ```
3. Save the file.
4. Open GNS3 again.

## 4. Create the switch

1. **Edit → Preferences → Qemu VMs → New**.
2. Server: **"Run this Qemu VM on my local computer"**.
3. Name: **IOSvL2**.
4. RAM: **768** MB. QEMU binary: the default.
5. Console type: **telnet**.
6. Disk image: **New Image → Browse**, select `vios_l2-adventerprisek9-m.ssa.high_iron_20200929.qcow2` (placed in `lab/installation/switch/`, see the license note above). Copy the image if asked. Finish.
7. Select **IOSvL2 → Edit** and adjust:
   - **Network** tab: Adapters = **16**; Type = **e1000**.
   - **HDD** tab: Disk interface = **virtio**.
   - **General** tab: Category = **Switch** (optional).
8. **OK**.

## 5. Start and verify

1. Drag **IOSvL2** onto the canvas.
2. Right-click → **Start**.
3. Right-click → **Console**.
4. Wait for boot (in software mode it takes a few minutes the first time) until the `Switch>` prompt.
5. Verification:
   - `enable`
   - `show version` → should indicate *vios_l2 ... 15.2(20200924)*.
   - `show vlan brief` → 16 interfaces (Gi0/0 … Gi3/3) should appear in VLAN 1.

A freshly imported switch boots **unconfigured** (the portable project ships the topology, not the licensed Cisco disk). Apply the lab baseline once — paste `lab/configs/sw1_base.cfg` in blocks and `copy running-config startup-config` — as described in `docs/2_reproducible_tutorial.md`, Part 4. Saving it once is what lets the automation and the `configure replace nvram:startup-config` restores work.

## Result

A Cisco IOSvL2 switch running in GNS3, executed in software on the local server, without VMware or the GNS3 VM and without altering the Windows hypervisor.
