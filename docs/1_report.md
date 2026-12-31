# Report: Layer 2 attacks and defenses on a switched network

This project simulates an attacker who is already inside a company's network, connected to a single switch port: an employee, a visitor who finds
a free network socket, or an infected computer. It studies three ways of abusing that position. With ARP spoofing the attacker intercepts the
traffic of another user, with DHCP spoofing it takes control of their connection, and with VLAN hopping it enters a network reserved for servers.

The attacks were carried out in an isolated virtual lab, with a Cisco switch emulated in GNS3 and an attacker on Kali Linux. Each one was first
run on the unprotected network. Its defense was then enabled with the attack still running, and the same test was repeated. The results were
verified in the captured traffic and in the tables of the switch.

The three attacks worked without protection and none succeeded with its defense, while the user kept their connection. This report explains how
each attack works, how it was tested, what was observed and what it means for a real network. It also covers how to detect the attacks and the
limits of the lab.

**Contents:** [Background](#background) · [Network](#network) · [Methodology](#methodology) · [Results](#results) ·
[Detection](#detection) · [Security frameworks](#security-frameworks) · [Unexpected results](#unexpected-results) · [Limits](#limits) ·
[Conclusions](#conclusions) · [Recommendations](#recommendations) · [References](#references)

## Background

Layer 2 protocols were designed without authentication: they trust every device in the local segment. Each attack abuses that trust in a
different protocol, and each defense adds the check that the protocol lacks.

| Attack | Protocol | Weakness | Defense | What the defense adds |
|---|---|---|---|---|
| [ARP spoofing](../scenarios/arp_spoofing/how_it_works.md) | ARP | Replies are accepted without being requested or verified | Dynamic ARP Inspection (DAI) | Compares each ARP packet with the known IP and MAC pairs |
| [DHCP spoofing](../scenarios/dhcp_spoofing/how_it_works.md) | DHCP | The client accepts the first offer, whoever sends it | DHCP snooping | Only trusted ports can send server messages |
| [VLAN hopping](../scenarios/vlan_hopping/how_it_works.md) | DTP, 802.1Q | A user port can negotiate a trunk | Access port without DTP | The port never negotiates |

DHCP is an application protocol, but this attack depends on sharing the victim's broadcast domain and is stopped at the switch port, so it
belongs with the Layer 2 attacks.

## Network

One Cisco IOSvL2 switch connects a victim (PC1, VLAN 10), an
attacker (Kali, VLAN 10) and a server (SRV20, VLAN 20). The switch is also the gateway of both VLANs and the legitimate DHCP server, the
two services that the first attacks impersonate.

An access list on the gateway keeps Kali away from VLAN 20. Without it, the attacker would reach the server by normal routing and VLAN
hopping would prove nothing.

Nothing leaves the lab. Everything runs on one computer, and Kali connects to the switch through a host-only network without
DHCP. The adapter used to install its tools stayed disconnected during the experiments. Addresses and ports are in the
[topology](../lab/topology.md).

## Methodology

A virtual switch does not necessarily behave like a physical one, so the
features that the project needs were tested first. VLAN hopping had been chosen as the third attack for what the image was expected to
support; the [validation](../lab/switch_validation.md) confirmed it, and also that MAC flooding was not possible.

The same test was run before and after each defense, in six steps:

1. Verify the initial state.
2. Run the attack.
3. Observe its effect in the switch tables and in a capture.
4. Apply the defense with the attack still running.
5. Repeat the same test, and check the legitimate traffic.
6. Restore the network before the next experiment.

Each phase was repeated 3 to 5 times, and the network was designed so that only one explanation fits each result. The address ranges of the two DHCP servers
do not overlap, so the victim's IP tells which one won. In VLAN hopping, the TTL and the counter of the access list tell whether the
traffic went through the gateway.

## Results

Main run of 2026-11-28. The outputs and the evidence of each step are in the results of each attack.

| Attack | Without defense | With defense | Legitimate traffic with defense | Side effect |
|---|---|---|---|---|
| [ARP spoofing](../scenarios/arp_spoofing/results.md) | 3 of 4 | 0 of 3 | 5/5 pings | Devices with an unregistered static IP lose the network |
| [DHCP spoofing](../scenarios/dhcp_spoofing/results.md) | 5 of 5 | 0 of 5 | Legitimate lease 5/5; 3/5 pings | None observed |
| [VLAN hopping](../scenarios/vlan_hopping/results.md) | 3 of 3 | 0 of 3 | 3/5 pings | None observed |

In the two cases with 3/5, the first pings are lost while the emulated switch resolves ARP. The same happens without any attack or defense.

### ARP spoofing

The first attempt used `arpspoof`, which sends one forged reply every 2 seconds. It deceived the switch but not the victim (0 of 3), so only the
traffic toward the victim was intercepted. A separate diagnosis explained it: the simulated victim does not replace an address it already knows,
and with an empty entry it keeps the first reply, a race that `arpspoof` lost 5 of 5 times against the real gateway. The forged replies also
renewed the timer of the real entry, so waiting for it to expire did not help.

The attack was rewritten with Scapy, with 5 replies per second in both directions, and succeeded in 3 of 4 attempts. The three successes started
with the victim's entry empty; the failure started with the real address present. The victim and the switch then held Kali's MAC, each ping
appeared four times on Kali's cable, and the replies arrived with TTL 62 instead of 63. The victim's connection kept working, 4 of 5 pings.

DAI was applied with the attack running, using the lease that DHCP snooping registered for the victim. It dropped 126 forged packets and no
attempt succeeded, 0 of 3, while the victim reached the server in 5 of 5 pings. Kali, which has a static IP and no registered lease, lost the
network: this is the cost for any device in the same situation.

The switch also logged that the attack exceeded the limit of 15 ARP packets per second, which by default shuts the port. Its state was not
recorded, but the captures [indicate that it was shut](../scenarios/arp_spoofing/results.md#two-stages-of-dai), so the last attempts probably
prove less than they seem to. The clearest proof that the inspection is enough on its own is the run with `arpspoof`: the port stayed up, and the
switch, which had been deceived without DAI, kept the victim's real address.

### DHCP spoofing

Kali ran `dnsmasq` with the legitimate server still on, and the victim requested an address 5 times. The attacker won all 5: the switch checks
that an address is free before offering it, and `dnsmasq` was configured to skip that check. The capture shows both offers for each request, with
Kali's first. The victim received `10.0.10.113`, with Kali as its gateway, DNS server and DHCP server, and lost access to the server (0 of 3
pings) because Kali was not forwarding traffic.

DHCP snooping was enabled without trusted ports, because the legitimate server is the switch itself. With `dnsmasq` still running, the victim
received the correct address in 5 of 5 attempts. The counter of dropped offers stayed at 0, and the attacker's log explained why: the switch no
longer forwarded the victim's requests to Kali, so there was nothing to answer.

That left half of the defense without a test, so Kali sent 5 offers that nobody had requested. Without snooping the 5 reached the victim's
cable. With snooping none did, and the switch counted and logged the 5.

### VLAN hopping

Before the attack, the gateway rejected Kali's pings to the server and counted them in its access list. Kali's port was in `dynamic auto`, the
default mode of the image. `yersinia` negotiated a trunk in 1 to 5 seconds, in 3 of 3 attempts, and Kali created an interface in VLAN 20.

A first test failed with the trunk already formed: spanning tree was not forwarding the VLAN yet, and takes about 50 s to do it. After waiting,
the server answered 15 of 15 pings. The replies arrived with TTL 64, when through the gateway it would be 63; the counter of the access list
stayed at 9; the switch learned Kali's MAC in VLAN 20, and the server had it in its ARP table. The traffic never went through the gateway, so
its policy did not apply.

The defense fixed the port in access mode and turned DTP off. With `yersinia` still running, no trunk was formed in 3 attempts, none of the 15
pings was answered, and Kali worked again in its own VLAN (3 of 3).

### Extensions

- **[MAC flooding](../scenarios/extensions/mac_flooding.md):** tested, and not possible on this image. The attack filled about 0.01% of the
  MAC table.
- **[Double tagging](../scenarios/extensions/double_tagging.md):** analyzed but not executed, because it needs two switches.

## Detection

Signals that an administrator can look for to recognize each attack. All of them were recorded in this lab.

| Attack | Signal | Where it appears | Needs the defense |
|---|---|---|---|
| ARP spoofing | `%SW_DAI-4-DHCP_SNOOPING_DENY`, with the port, the VLAN and the forged pair | [Switch log](../evidence/arp_spoofing/05_dai_stats_drop.txt) | Yes |
| ARP spoofing | `%SW_DAI-4-PACKET_RATE_EXCEEDED` | [Switch log](../evidence/arp_spoofing/05_dai_stats_drop.txt) | Yes |
| ARP spoofing | The victim's IP with the attacker's MAC, and one extra hop in its traffic | [ARP tables and ping](../evidence/arp_spoofing/03_poisoned_tables.txt) | No |
| DHCP spoofing | `%DHCP_SNOOPING-5-DHCP_SNOOPING_UNTRUSTED_PORT`, with the sender's MAC | [Switch log](../evidence/dhcp_spoofing/07_unsolicited_offer_test.txt) | Yes |
| DHCP spoofing | Two offers from different servers for one request | [Capture](../evidence/dhcp_spoofing/02b_dora_tshark.txt) | No |
| VLAN hopping | A user port listed as a trunk | [Trunk table](../evidence/vlan_hopping/03_trunk_formed.txt) | No |
| VLAN hopping | A MAC of the user VLAN learned in the server VLAN | [MAC table](../evidence/vlan_hopping/04_vlan20_access.txt) | No |

An empty log does not prove that nobody tried. With DHCP snooping, a rogue server that only waits for requests receives none and never
generates an entry.

## Security frameworks

| Attack | MITRE ATT&CK | Defense tested | Recommended by |
|---|---|---|---|
| ARP spoofing | T1557.002, ARP Cache Poisoning | Dynamic ARP Inspection | ATT&CK mitigation M1037 |
| DHCP spoofing | T1557.003, DHCP Spoofing | DHCP snooping | ATT&CK mitigation M1037 |
| VLAN hopping | No direct technique: T1599 requires a compromised network device | Access port without DTP | NSA guidance §9.1 |

## Unexpected results

Several results contradicted what was expected and changed the experiments.

| Expected | Observed | What changed |
|---|---|---|
| `arpspoof` is enough to intercept the traffic | It deceived the switch but not the victim, which keeps the addresses it already knows | The attack was rewritten with Scapy |
| The legitimate DHCP server might have to be turned off | The attacker won with both on | That step was not needed |
| DHCP snooping shows the offers it drops | Kali did not even receive the requests, so there was nothing to drop | A test with unsolicited offers was added |
| A trunk gives immediate access to the VLAN | Spanning tree takes about 50 s to forward it | The test waits for spanning tree |
| DAI only filters packets | It also reacted to the speed of the attack | The conclusion about DAI separates both effects |

The emulated switch also has its own behavior: slow restoration of the configuration and first pings lost after a change. It was
measured without attacks, so that it would not be taken for an effect of them.

## Limits

- **Emulated switch.** Table sizes and timings are not those of physical equipment.
- **Minimal victim.** PC1 is a simulated host (VPCS). A real operating system would probably be easier to deceive with ARP, but this was
  not measured.
- **Few attempts.** 3 to 5 per phase show that the effect repeats; they do not estimate a success rate.
- **State not recorded.** With DAI, neither the victim's initial ARP entry nor the state of the attacker's port was saved. The last attempts
  were probably made against a port that was already shut.
- **Policy by IP.** An attacker who took an authorized address would pass the access list. This does not affect VLAN hopping, which avoids
  the gateway completely.

## Conclusions

Access to one user port was enough to intercept another user's traffic, to become their gateway and to enter a VLAN that was supposed to be
isolated. The cause is the same in the three cases: the protocols that work inside a local network trust every device connected to it.

DHCP spoofing was the simplest and most effective attack, since it worked in every attempt without disabling the legitimate server. VLAN hopping
had the greatest impact, because it left both the separation between VLANs and the access list of the gateway without effect. A company that
relies only on those two measures would not be protected while its ports accept negotiating a trunk.

The defenses were effective and are already included in the switch, but they require management. DHCP snooping and access ports without DTP had no
observed side effects. DAI requires registering the devices with a fixed address first, or they lose the network.

The project also showed that a test depends on the platform where it is done. The emulated switch made MAC flooding impossible, and the simulated
user made `arpspoof` fail, which would probably not happen with a real computer. Validating the switch and investigating each failure made it
possible to separate the behavior of the attack from that of the lab.

## Recommendations

For a real network, in the order in which they would be applied:

1. Set every user port to access mode without DTP, and shut the unused ones. It closes VLAN hopping and does not affect the users.
2. Enable DHCP snooping on the user VLANs, trusting only the ports toward the real DHCP servers.
3. Register the devices with a static IP, and then enable DAI, which uses the leases that DHCP snooping registers.
4. Use a dedicated native VLAN without devices, and never VLAN 1.

An access list on the router complements these measures, but does not replace them.

## References

- Cisco, *Catalyst 3560 Software Configuration Guide, 15.0(1)SE*:
  [Configuring Dynamic ARP Inspection](https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst3560/software/release/15-0_1_se/configuration/guide/scg3560/swdynarp.html)
  (default limit of 15 packets per second and `error-disabled` state) and
  [Configuring DHCP and IP Source Guard Features](https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst3560/software/release/15-0_1_se/configuration/guide/scg3560/swdhcp82.html).
- NSA, *Network Infrastructure Security Guidance*, version 1.0, March 2022: §9.1 Disable dynamic trunking, §9.2 Enable port
  security, §9.3 Disable default VLAN.
- MITRE ATT&CK: [T1557.002](https://attack.mitre.org/techniques/T1557/002/), [T1557.003](https://attack.mitre.org/techniques/T1557/003/).
- [RFC 826](https://www.rfc-editor.org/rfc/rfc826) (ARP) and [RFC 2131](https://www.rfc-editor.org/rfc/rfc2131) (DHCP; §7 warns about unauthorized servers).
- Tool documentation: dsniff (`arpspoof`, `macof`), dnsmasq, yersinia, Scapy, Wireshark/tshark.
- GNS3 2.2.61, whose REST API is used by the [automation](../code/README.md).

---

Final project of the Networks course, Universidad San Francisco de Quito (USFQ), Ecuador. Fall semester 2026 (2026–2027, first semester).
By Alexander Kholodov and Liam Huang; the role of each one is in [Authors](../README.md#authors).
