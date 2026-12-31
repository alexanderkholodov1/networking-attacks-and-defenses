# DHCP spoofing: results

A DHCP server on Kali competed with the legitimate one and won every time: the victim (PC1) received Kali as its gateway and DNS server.
With DHCP snooping, no attempt succeeded and the legitimate server kept working. It was the simplest and most effective of the three attacks.

Main run of 2026-11-28, on IOSvL2 15.2 with Kali 2026.3. The files cited are in
[`evidence/dhcp_spoofing/`](../../evidence/dhcp_spoofing/).

| Metric | Without defense | With DHCP snooping |
|---|---|---|
| Leases won by the attacker | **5 of 5** | **0 of 5** |
| Requests (`DISCOVER`) that reached the attacker | 5 | **0** |
| Unsolicited offers dropped (separate test) | 0 of 5 | **5 of 5** |
| Victim's gateway | Kali | The switch |
| PC1 → SRV20 | 0/3 | 3/5 |
| Side effect | — | None observed; the rate limit was not exceeded |

## Step by step

### 1. Initial state
PC1 receives `10.0.10.11` from the switch, which is also its gateway and DNS server.

Evidence: `01_legitimate_lease.txt`.

### 2. Attack
`dnsmasq` was started on Kali with the switch's server still on, and PC1
requested an address 5 times. The ranges do not overlap, so the address tells who won: it was `10.0.10.113`, from Kali, in all 5. Turning
off the legitimate server was not necessary.

Evidence: `02_dnsmasq_log.txt`, `03_pc1_fake_gateway.txt`. Configuration: [`rogue-dnsmasq.conf`](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/blob/main/scenarios/dhcp_spoofing/rogue-dnsmasq.conf).

### 3. Effect
- PC1's gateway, DNS server and DHCP server are Kali, `10.0.10.66`.
- PC1 loses its way out: 0/3 pings to SRV20. Kali was not forwarding traffic; if it did, it would intercept it.
- The capture shows **two offers** for each request, first Kali's and then the switch's. PC1 accepts the first one. `dnsmasq` answers without
  checking the address (`no-ping`), while the switch's server is slower.

Evidence: `02b_dora_tshark.txt`, `dhcp_rogue.pcapng`.

### 4. Defense
DHCP snooping was enabled on VLAN 10 without trusted ports, because the legitimate server is the switch itself. Kali's port was also limited
to 10 DHCP packets per second.

Evidence: `04_snooping_drop.txt`. Configuration: [defense](defense.md).

### 5. Same test with the defense
With `dnsmasq` running, PC1 received the legitimate address in 5 of 5 attempts, and only the switch's exchange appears on its cable.
Snooping worked on two levels:

- **It does not forward the client's requests to untrusted ports.** Kali received no `DISCOVER`, so it had nothing to answer and
  the counter of dropped packets stayed at 0.
- **It drops the offers that enter through them.** This needed its own test: Kali sent 5 unsolicited offers with Scapy. Without snooping the
  5 reached PC1's cable; with it none did, and the switch logged `%DHCP_SNOOPING-5-DHCP_SNOOPING_UNTRUSTED_PORT`.

PC1 → SRV20 gave 3/5: the first two pings are lost while the emulated switch resolves ARP, as also happened without attacks in the
[validation of the platform](../../lab/switch_validation.md).

Evidence: `05_lease_recovered.txt`, `07_unsolicited_offer_test.txt`, `dhcp_post_defense.pcapng`.

### 6. Restoration
`dnsmasq` was stopped and the base configuration restored. PC1 receives the switch's lease again, and no snooping remains.

Evidence: `06_restore.txt`.
