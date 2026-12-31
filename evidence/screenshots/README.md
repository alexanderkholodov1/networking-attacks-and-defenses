# Screenshots

Actual lab screenshots, ordered as they appear in the presentation. There are two runs:

- **Kali, PC1 and SW1 ARP screens** (`2_arp_spoofing/01`–`08`): repetition of 2026-12-02, with Kali on MAC
  `00:0c:29:dd:33:c2`.
- **Wireshark screens** (`04` of platform, `09` of ARP, `02`–`03` of DHCP, `01` of VLAN): these are the `.pcapng` of
  the run of 2026-11-28, the same as the `.txt` files in `evidence/*` and the figures in the report, with Kali on MAC
  `00:50:56:00:10:66`.

Why some numbers differ: [Two runs](../README.md#two-runs).

## 1_platform

| File | What it shows |
|---|---|
| `01_gns3_project.webp` | The project in GNS3 2.2.61: SW1, PC1, SRV20 and the cloud toward Kali, on the local server. |
| `02_vmware_kali.webp` | VMware Workstation with the GNS3 VM and KALI-LAB in the library. Kali is powered on. |
| `03_kali_acl_packet_filtered.png` | Kali pings the gateway and it responds. Toward SRV20 it receives "Packet filtered": the ACL stops it. |
| `04_wireshark_tag_test_vlan20.png` | `tag_test.pcapng` filtered by `vlan`: the frames Kali sends with an 802.1Q tag **ID 20** arrive intact at the switch's cable. It shows that Windows and VMnet1 do not strip the tag, a requirement for the VLAN hopping attack. |

## 2_arp_spoofing

| File | What it shows |
|---|---|
| `01_kali_launches_arp_mitm.png` | Kali enables `ip_forward` and launches `arp_mitm.py`, which starts sending fake ARP in batches of 50. |
| `02_kali_12000_fake_arps.png` | The same script, over 12,000 fake ARP responses later. |
| `03_pc1_show_arp_poisoned.png` | PC1 · `show arp`: the gateway 10.0.10.1 appears with Kali's MAC. |
| `04_sw1_show_ip_arp_poisoned.png` | SW1 · `show ip arp`: PC1 (10.0.10.11) appears with Kali's MAC. |
| `05_wireshark_ping_intercepted.png` | Wireshark on Kali's cable: each ping from PC1 to SRV20 passes through Kali. |
| `06_sw1_dai_drops.png` | SW1 with DAI: ARP inspection statistics, with Kali's ARP discarded (Dropped). |
| `07_pc1_show_arp_recovered.png` | PC1 · `show arp` with DAI: the gateway again has its real MAC (`0c:e4:57:77:80:0a`). |
| `08_wireshark_empty_with_dai.png` | Wireshark on Kali's cable with DAI active: no PC1 ping appears anymore. |
| `09_wireshark_arp_mitm_fake_replies.png` | `arp_mitm.pcapng` filtered by `arp.opcode==2`: the burst of fake ARP responses from Kali (`00:50:56:00:10:66`), alternating "10.0.10.1 is at <Kali>" toward PC1 and "10.0.10.11 is at <Kali>" toward the gateway. Run of 2026-11-28. |

## 3_dhcp_spoofing

| File | What it shows |
|---|---|
| `01_dnsmasq_delivers_fake_lease_to_pc1.png` | The rogue DHCP server (`dnsmasq` on Kali) answers PC1's DHCPREQUEST with a DHCPACK: it hands out `10.0.10.113` with router (gateway) `10.0.10.66`, Kali's IP. |
| `02_wireshark_dhcp_rogue_offer_from_kali.png` | `dhcp_rogue.pcapng` (no defense): each of PC1's DHCP Discover is answered by **two** Offers, Kali's (IP `10.0.10.113`, gateway `10.0.10.66`) and the switch's (`10.0.10.11`, gateway `10.0.10.1`); Kali's arrives first and PC1 accepts it with its ACK. Run of 2026-11-28. |
| `03_wireshark_dhcp_with_snooping.png` | `dhcp_post_defense.pcapng` (with DHCP snooping): only the switch's Offer and ACK remain (`10.0.10.11`, gateway `10.0.10.1`); Kali's Offer no longer appears. |

## 4_vlan_hopping

| File | What it shows |
|---|---|
| `01_wireshark_kali_in_vlan20_ttl64.png` | `vlanhop_access.pcapng` (trunk formed via DTP, no defense): Kali (`10.0.20.66`) sends frames tagged with **VLAN 20**, resolves SRV20's MAC via ARP and receives the response to its 5 pings. The **TTL 64** shows that the response arrived directly over VLAN 20, without passing through the router (which would have lowered it to 63 and which also has the ACL). |
| `02_ping_vlan20_drops_with_defense.png` | With the trunk formed via DTP, Kali `ping`s SRV20 (VLAN 20): 5/5 before the defense; after applying `access` + `nonegotiate`, 0/5, while the legitimate ping to the gateway `10.0.10.1` keeps responding (3/3). |

The rest of the DHCP and VLAN evidence are the switch and host outputs (`evidence/dhcp_spoofing/`,
`evidence/vlan_hopping/`) and the pcaps `dhcp_rogue.pcapng`, `dhcp_post_defense.pcapng` and `vlanhop_access.pcapng`.
