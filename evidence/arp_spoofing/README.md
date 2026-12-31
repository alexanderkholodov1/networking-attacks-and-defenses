# Evidence — ARP spoofing / MITM

Actual outputs of the experiment of **2026-11-28**, numbered according to the 6-step cycle (1 baseline · 2–3 attack and
effect · 4 defense with the attack active · 5 repetition · 6 restoration). The reading of this data is in
[`scenarios/arp_spoofing/results.md`](../../scenarios/arp_spoofing/results.md).

## Final run (Scapy, `arp_mitm.py`)

| File | What it contains | Step |
|---|---|---|
| `00_run_summary.txt` | Run timeline, attempts with and without defense, and metrics | — |
| `01_baseline_arp.txt` | `show ip` and `show arp` of PC1, `show ip arp 10.0.10.11` of the switch and the gateway's real MAC, before the attack | 1 |
| `02_mitm_icmp_tshark.txt` | Table of the PC1↔SRV20 ICMP seen on Kali's cable (extracted from `arp_mitm.pcapng`) | 3 |
| `03_poisoned_tables.txt` | `arp_mitm.py` log, PC1's ping during the attack and its ARP table with Kali's MAC as gateway | 2–3 |
| `04_defense_config.txt` | DAI applied, PC1 renews its IP via DHCP and `show ip dhcp snooping binding` | 4 |
| `05_dai_stats_drop.txt` | `show ip arp inspection statistics vlan 10` (ARP discarded) and `%SW_DAI` messages from the switch | 4–5 |
| `06_post_defense.txt` | PC1's ping with DAI, clean ARP tables and a capture without PC1 ICMP on Kali's cable | 5 |
| `07_restore.txt` | `configure replace`, configuration without snooping/DAI and verification pings | 6 |
| `arp_mitm.pcapng` | Capture of the Gi0/1↔Kali link during the MITM | 3 |
| `arp_post_defense.pcapng` | Capture of the same link with DAI active | 5 |

**Notes on `00_run_summary.txt`** (run output; it keeps some names from then):

- It names the script `arp3.py` and the path `evidencia/arp_mitm.pcapng`: these are the names from then. Today they are
  [`code/arp_spoofing.py`](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/blob/main/code/arp_spoofing.py) and `evidence/arp_spoofing/arp_mitm.pcapng`.
- It cites `08_prueba_temporizador_vpcs.txt`: that file was never saved. The result of the test (the real
  gateway entry stays at "expires in 120 s" at t = 0, 15 and 30 s with the attack active) was recorded in the
  summary itself, in the line at 17:08:10.
- The note about the interrupted restoration refers to the machine running out of RAM and the automation
  processes being cut off; the restoration was completed in the run at 17:07 (`07_restore.txt`).

## `arpspoof_attempt/` — first attempt, with `arpspoof`

Same steps and names as the final run, with the originally planned tool (`arpspoof`). It poisoned the switch but
**never PC1** (0 of 3). `vpcs_diagnosis.txt` explains why: the VPCS victim only accepts an ARP response
when its entry is empty, and `arpspoof` kept losing the race against the gateway's response. This result motivated
the switch to Scapy (see [`docs/3_decisions.md`](../../docs/3_decisions.md)). The diagnostic scripts
it cites (`arp_probe.py`, `arp_probe2.py`) were one-off tests; they are in [`code/experiments/`](../../code/experiments/) and their output is this
file.

## Screenshots

They are in [`evidence/screenshots/2_arp_spoofing/`](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/tree/main/evidence/screenshots/2_arp_spoofing) (repetition of
2026-12-02; Kali MAC `00:0c:29:dd:33:c2`, since it is another run). The index of each image is in the README of that
folder.
