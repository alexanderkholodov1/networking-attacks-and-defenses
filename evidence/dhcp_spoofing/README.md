# Evidence — DHCP spoofing

Actual outputs of the experiment of **2026-11-28**, numbered according to the 6-step cycle (1 baseline · 2–3 attack and
effect · 4 defense with the attack active · 5 repetition · 6 restoration). The reading of this data is in
[`scenarios/dhcp_spoofing/results.md`](../../scenarios/dhcp_spoofing/results.md).

| File | What it contains | Step |
|---|---|---|
| `00_run_summary.txt` | Timeline and metrics: the rogue server won 5 of 5 without defense; with snooping, 5 of 5 legitimate leases | — |
| `01_legitimate_lease.txt` | `show ip` of PC1 with gateway and DHCP server `10.0.10.1` (the switch) | 1 |
| `02_dnsmasq_log.txt` | Log of the rogue DHCP server (`dnsmasq -d`) with the full exchange toward PC1's MAC | 2–3 |
| `02b_dora_tshark.txt` | DISCOVER/OFFER/REQUEST/ACK table of PC1's cable (extracted from `dhcp_rogue.pcapng`) | 3 |
| `03_pc1_fake_gateway.txt` | The 5 race attempts with both servers active, PC1's lease with gateway `10.0.10.66` (Kali) and its ping | 2–3 |
| `04_snooping_drop.txt` | DHCP snooping applied, `show ip dhcp snooping`, `%DHCP_SNOOPING` messages and statistics | 4 |
| `05_lease_recovered.txt` | The 5 attempts with snooping active: PC1 always receives the legitimate lease | 5 |
| `06_restore.txt` | `configure replace`, differences from the saved configuration and PC1's lease after restoring | 6 |
| `07_unsolicited_offer_test.txt` | Additional test: 5 OFFERs sent with Scapy reach PC1 without snooping and none with snooping | 4–5 |
| `dhcp_rogue.pcapng` | Capture of the Gi0/0↔PC1 link during the attack | 3 |
| `dhcp_post_defense.pcapng` | Capture of the same link with snooping active: only the exchange with the switch | 5 |

**Screenshot:** `dnsmasq` handing out the fake lease to PC1, in [`evidence/screenshots/3_dhcp_spoofing/`](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/tree/main/evidence/screenshots/3_dhcp_spoofing).
