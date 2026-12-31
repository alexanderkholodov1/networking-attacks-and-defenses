# Evidence — VLAN hopping (switch spoofing)

Actual outputs of the experiment of **2026-11-28**, numbered according to the 6-step cycle (1 baseline · 2–3 attack and
effect · 4 defense with the attack active · 5 repetition · 6 restoration). The reading of this data is in
[`scenarios/vlan_hopping/results.md`](../../scenarios/vlan_hopping/results.md).

| File | What it contains | Step |
|---|---|---|
| `00_run_summary.txt` | Run timeline and metrics | — |
| `01_vulnerable_port.txt` | `show interfaces Gi0/1 switchport` (`dynamic auto`, dot1q, DTP On, native 1) + `show interfaces trunk` empty | 1 |
| `02_policy_blocks.txt` | Kali's ping to `10.0.20.11` filtered + ACL `deny` counter 6→9 + PC1 ping OK | 1 |
| `03_trunk_formed.txt` | yersinia output + `show interfaces trunk` with Gi0/1 as trunk and VLAN 20 in forwarding | 2 |
| `04_vlan20_access.txt` | Ping 5/5 over `eth0.20`, Kali's MAC in VLAN 20, unchanged ACL, `SRV20> show arp`, tshark table with `vlan.id=20` | 3 |
| `05_defended_port.txt` | Defense applied (`static access`, `Negotiation Off`) + `show interfaces trunk` empty with the attack active | 4–5 |
| `06_ping_vlan20_fails.txt` | Ping 0/5 over VLAN 20 with the defense + legitimate connectivity | 5 |
| `07_restore.txt` | Port back to `dynamic auto`, differences from the startup, verification pings | 6 |
| `first_stp_attempt/` | First attempt: trunk formed but ping 0/5 because STP was not yet forwarding (finding) | — |
| `vlanhop_access.pcapng` | Capture of the Gi0/1↔Kali cable: ICMP Kali↔SRV20 with 802.1Q VLAN 20 tag | 3 |
| `tag_test.pcapng` | Prior platform verification: Kali's 802.1Q frames reach the switch with their tag through VMnet1 | before step 1 |

**Screenshot:** the ping to VLAN 20 drops with the defense, in [`evidence/screenshots/4_vlan_hopping/`](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/tree/main/evidence/screenshots/4_vlan_hopping).
