# Evidence

Packet captures, switch output and screenshots that support each result, in one folder per attack with the same names as in
[`scenarios/`](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/tree/main/scenarios). The files are numbered in the order of the six steps, and the outcome is in the
[results](../docs/1_report.md#results).

| Folder | What it contains |
|---|---|
| `phase0/` | Switch validation outputs (version, VLAN, DTP, ACL, DHCP, snooping, DAI, port-security, MAC table) |
| `arp_spoofing/` | MITM with Scapy and DAI defense · `arp_mitm.pcapng`, `arp_post_defense.pcapng` · `arpspoof_attempt/`: first failed attempt |
| `dhcp_spoofing/` | Rogue DHCP server and DHCP snooping defense · `dhcp_rogue.pcapng`, `dhcp_post_defense.pcapng` |
| `vlan_hopping/` | Trunk via DTP and `nonegotiate` defense · `vlanhop_access.pcapng`, `tag_test.pcapng` · `first_stp_attempt/` |
| `extensions/` | MAC table measurement after `macof` |

## Wireshark captures (`.pcapng`)

| File | Folder | Captured link | What it proves |
|---|---|---|---|
| `arp_mitm.pcapng` | `arp_spoofing/` | Gi0/1↔Kali | Each PC1↔SRV20 ping passes 4 times through Kali's cable (bidirectional MITM) |
| `arp_post_defense.pcapng` | `arp_spoofing/` | Gi0/1↔Kali | With DAI: no ICMP from PC1 on Kali's cable (the port was probably already shut) |
| `dhcp_rogue.pcapng` | `dhcp_spoofing/` | Gi0/0↔PC1 | Illegitimate DORA: Kali's OFFER arrives before the switch's and PC1 accepts it |
| `dhcp_post_defense.pcapng` | `dhcp_spoofing/` | Gi0/0↔PC1 | With snooping: only the switch's DORA |
| `vlanhop_access.pcapng` | `vlan_hopping/` | Gi0/1↔Kali | ICMP Kali↔SRV20 with 802.1Q VLAN 20 header, answered by SRV20 |
| `tag_test.pcapng` | `vlan_hopping/` | Gi0/1↔Kali | Platform verification: Kali's 802.1Q frames reach the switch with their tag through VMnet1 (see `docs/2_reproducible_tutorial.md`) |

## Screenshots

The lab images are in [`screenshots/`](screenshots/), organized by scenario and
in presentation order (`1_platform/`, `2_arp_spoofing/`, `3_dhcp_spoofing/`, `4_vlan_hopping/`), each with its own index. The ARP ones
are from the second run: see [Two runs](#two-runs).

## How the evidence was collected

- **Before and after.** Each attack is compared with the initial state, and each defense with the attack.
- **Capture and table.** Each capture goes with the switch table that proves the fact.
- **On the cable.** Traffic was captured on the link, not inside the attacker's machine, so it shows what really crossed it.

## Reading the Spanish output

The `.txt` files are kept as they were recorded, with one exception: `arp_spoofing/00_run_summary.txt`, a summary written after
the run, had one note about an interruption reworded and a folder name updated. Commands and switch output are in English; the labels added
by the scripts are in Spanish:

| Spanish | English | Spanish | English |
|---|---|---|---|
| corrida | run | troncal | trunk |
| intento | attempt | envenenado / envenenamiento | poisoned / poisoning |
| sin defensa / con defensa | without / with defense | descartado | dropped |
| antes / después | before / after | vaciar la caché | clear the cache |
| éxito / fallo | success / failure | caducidad | expiry |
| paso | step | legítimo | legitimate |
| enlace | link | vacío | empty |

## Two runs

The main run (2026-11-28) is the source of the results. On 2026-12-02 the attacks were repeated on a second computer: its captures end in
`_reproduction`, the ARP screenshots come from it, and it confirms that the lab can be set up again. Any
figure taken from it is labeled as such.

| | Main run | Repetition |
|---|---|---|
| Kali's MAC | `00:50:56:00:10:66` | `00:0c:29:dd:33:c2` |
| ARP dropped by DAI | 126 | 17 |

| Capture | Packets | Equivalent in the 2026-11-28 run |
|---|---|---|
| `arp_spoofing/arp_mitm_reproduction.pcapng` | 1 542 | `arp_spoofing/arp_mitm.pcapng` |
| `arp_spoofing/arp_post_defense_reproduction.pcapng` | 3 158 | `arp_spoofing/arp_post_defense.pcapng` |
| `dhcp_spoofing/dhcp_rogue_reproduction.pcapng` | 838 | `dhcp_spoofing/dhcp_rogue.pcapng` (70) |
| `dhcp_spoofing/dhcp_post_defense_reproduction.pcapng` | 90 | `dhcp_spoofing/dhcp_post_defense.pcapng` (64) |
| `vlan_hopping/vlanhop_access_reproduction.pcapng` | 322 | `vlan_hopping/vlanhop_access.pcapng` (32) |
