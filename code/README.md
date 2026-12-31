# Code — experiment automation

Python scripts that run each experiment end to end (baseline → attack → defense → repeat →
restore) and save their real outputs in `evidence/`. One exception: `arp_spoofing.py` does not apply the defense, which is
done by hand with `scenarios/arp_spoofing/commands.md`. They drive GNS3 through its REST API, the switch and the VPCS
over the telnet console, and the Kali VM with `vmrun`. They are **optional**: the same steps can be done by hand with
`scenarios/<attack>/commands.md`.

## Requirements

- The lab built as in [`lab/README.md`](../lab/README.md): GNS3 open (or
  `gns3server.exe --local`), the project imported with the nodes started, and Kali running.
- Python 3 with `requests` (`python -m pip install requests`). `launch.ps1` runs with `python -I` (isolated mode), which
  ignores the user *site-packages*: do not install with `--user`.
- GNS3 2.2 opened at least once: `lab.py` reads the API user and password from
  `%APPDATA%\GNS3\2.2\gns3_server.ini` (section `[Server]`) and looks for the `proyecto_redes_202610` project.
- Wireshark in `C:\Program Files\Wireshark\` (uses `tshark.exe` and `editcap.exe` to save captures) and VMware
  Workstation in `C:\Program Files\VMware\VMware Workstation\` (`vmrun.exe`).
- Kali with VMware Tools active and username/password `kali`/`kali` (as `prepare_kali.ps1` leaves it). `kali.py` looks for a
  `.vmx` with "kali" in its name under `Documents\Virtual Machines\`; if it is elsewhere, set `KALI_VMX`.

## Run

```powershell
cd code
powershell -File launch.ps1 phase0.py                  # Phase 0         -> evidence/phase0/
powershell -File launch.ps1 arp_spoofing.py           # ARP spoofing    -> evidence/arp_spoofing/
powershell -File launch.ps1 arp_spoofing_restore.py # only ARP step 6 (restore)
powershell -File launch.ps1 dhcp_spoofing.py          # DHCP spoofing   -> evidence/dhcp_spoofing/
powershell -File launch.ps1 vlan_hopping.py           # VLAN hopping    -> evidence/vlan_hopping/
powershell -File launch.ps1 mac_flooding.py           # extension       -> evidence/extensions/
```

`launch.ps1` runs the script as an independent process; progress goes to `<script>.run.log` and errors to
`<script>.err.log`. **Each run overwrites the current evidence** in its folder.

## What each file does

| File | Type | Function |
|---|---|---|
| `lab.py` | library | GNS3 REST API (nodes, links, captures) and telnet client for the consoles |
| `sw.py` | library | Session with the switch and the VPCS; `save_text()` saves the evidence in `evidence/` |
| `kali.py` | library | Runs commands inside Kali with `vmrun` (finds the VM by itself or uses the `KALI_VMX` variable) |
| `launch.ps1` | launcher | Launches an experiment as an independent process with its log |
| `phase0.py` | experiment | Validates the switch image features → `phase0/01`–`06` |
| `arp_spoofing.py` | experiment | Final ARP run (the 17:07 one): VPCS timer test, MITM with `scenarios/arp_spoofing/arp_mitm.py` after flushing PC1's cache, capture and restore → `02_mitm_icmp_tshark.txt`, `03_poisoned_tables.txt`, `07_restore.txt` and `arp_mitm.pcapng` (the VPCS timer test was not saved to its own file; its result is in `00_run_summary.txt`). **Does not apply the DAI defense**: steps 1, 4 and 5 (`01`, `04`–`06`, `arp_post_defense.pcapng`) are reproduced with `scenarios/arp_spoofing/commands.md` |
| `arp_spoofing_restore.py` | experiment | Only the restore of the ARP experiment (step 6) → `07_restore.txt` |
| `dhcp_spoofing.py` | experiment | Race against the legitimate server, DHCP snooping, and restore → `dhcp_spoofing/00`–`06`, `dhcp_rogue.pcapng`, `dhcp_post_defense.pcapng` |
| `vlan_hopping.py` | experiment | Trunk via DTP, access to VLAN 20, `nonegotiate` and restore → `vlan_hopping/00`–`07`, `vlanhop_access.pcapng` |
| `mac_flooding.py` | experiment | MAC table measurement after `macof` (extension) → `extensions/mac_flooding_cam_measurement.txt` |

The attack tools that run inside Kali are not here; they live next to their scenario:
`scenarios/arp_spoofing/arp_mitm.py`, `scenarios/dhcp_spoofing/rogue-dnsmasq.conf` and
`scenarios/extensions/double_tag.py`.

The exploratory trials and one-off tests are in [`experiments/`](experiments/) (no need to run them); their evidence is kept and the
report cites it: the first attempt with `arpspoof` (`evidence/arp_spoofing/arpspoof_attempt/`), the first VLAN
hopping attempt without waiting for STP (`evidence/vlan_hopping/first_stp_attempt/`), the 802.1Q tag test
(`tag_test.pcapng`, done by hand per the tutorial, Part 5) and the unsolicited OFFER test
(`evidence/dhcp_spoofing/07_unsolicited_offer_test.txt`).
