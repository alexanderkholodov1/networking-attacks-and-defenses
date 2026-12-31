# ARP spoofing: results

Kali placed itself between the victim (PC1) and its gateway and saw the traffic in both directions, without cutting the victim's
connection. With Dynamic ARP Inspection (DAI), no attempt succeeded and the legitimate traffic was intact. The cost is that devices with an
unregistered static IP lose the network.

Main run of 2026-11-28, on IOSvL2 15.2 (GNS3 2.2.61) with Kali 2026.3. The files cited are in
[`evidence/arp_spoofing/`](../../evidence/arp_spoofing/).

| Metric | Without defense | With DAI |
|---|---|---|
| PC1 poisoned | **3 of 4** | **0 of 3** |
| PC1's ARP entry at the start | Empty in the 3 successes, present in the failure | Not recorded |
| Switch poisoned | Yes, in all | No |
| Traffic intercepted | Both directions | None |
| Forged ARP dropped | — | **126** |
| PC1 → SRV20 | 4/5, TTL 62 (through Kali) | 5/5, TTL 63 |
| ARP rate limit (15/s by default) | — | Exceeded once; port probably `err-disabled` |
| Side effect | — | Kali, with a static IP, loses connectivity: 0/3 |

## Step by step

### 1. Initial state
PC1 has the lease `10.0.10.11` from the switch. Its ARP table and the switch's hold the real addresses, and its pings to SRV20 arrive with
TTL 63: one hop, the gateway.

| Device | MAC |
|---|---|
| Gateway (SVI of VLAN 10) | `0c:e4:57:77:80:0a` |
| PC1 | `00:50:79:66:68:00` |
| Kali | `00:50:56:00:10:66` |

Evidence: `01_baseline_arp.txt`.

### 2. Attack
`arpspoof` poisoned the switch but never PC1 (0 of 3), so it only
intercepted the replies toward PC1. The diagnosis showed that VPCS, the simulated host, does not overwrite an ARP entry it already has,
and that with an empty one it keeps the first reply. Sending one packet every 2 s, `arpspoof` lost that race 5 of 5 times.

[`arp_mitm.py`](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/blob/main/scenarios/arp_spoofing/arp_mitm.py), written with Scapy, sends forged replies in both directions every 0.2 s, while Kali forwards the traffic.

Evidence: `arpspoof_attempt/`, `arpspoof_attempt/vpcs_diagnosis.txt`.

### 3. Effect
- PC1 has Kali's MAC for the gateway, and the switch has Kali's MAC for PC1.
- Each ping between PC1 and SRV20 appears **4 times** on Kali's cable: request and reply, each one entering and leaving.
- PC1's ping keeps working (4/5; the first is lost while the route is rebuilt), with **TTL 62** instead of 63: Kali is an extra hop.

Evidence: `02_mitm_icmp_tshark.txt`, `03_poisoned_tables.txt`, `arp_mitm.pcapng`.

### 4. Defense
DAI was enabled on VLAN 10, over the table of leases that DHCP snooping builds. PC1's lease was registered on its own, so the static list
prepared as a backup was not needed. The switch's ARP table was cleared afterwards, because DAI prevents new poisonings but does not erase
existing ones.

Evidence: `04_defense_config.txt`. Configuration: [defense](defense.md).

### 5. Same test with the defense
- With the attack active, PC1 and the switch keep the real addresses in 3 of 3 attempts.
- The switch dropped **126** forged ARP packets and logged them as `%SW_DAI-4-DHCP_SNOOPING_DENY`.
- PC1 → SRV20 works: 5/5, with TTL 63.
- Kali, without a registered lease, cannot reach the gateway: 0/3. The clean measurement is the one with `arpspoof`, also 0/3, where the
  port was still up.
- No ICMP from PC1 appears on Kali's cable. This alone does not prove filtering: by then the port was probably shut.

Evidence: `05_dai_stats_drop.txt`, `06_post_defense.txt`, `arp_post_defense.pcapng`, `arpspoof_attempt/06_post_defense.txt`.

### 6. Restoration
The base configuration was restored, without DHCP snooping or DAI. PC1 → SRV20 5/5, Kali → gateway 3/3 and real ARP tables. IOSv reports
`Rollback aborted after 5 passes` because of an unused `login` line; the comparison of configurations confirms that only that line and
`no logging console` differ.

Evidence: `07_restore.txt`.

## Two stages of DAI

The switch log shows that DAI stopped the Scapy attack in two ways:

1. **Validation of each packet.** The 126 forged packets were dropped because they contradict the registered leases.
2. **Rate limit.** A burst of 16 packets in 890 ms crossed the default limit of 15 per second (`%SW_DAI-4-PACKET_RATE_EXCEEDED`). The
   default reaction is to shut the port (`err-disabled`).

The state of the port was not recorded, so the shutdown is an **inference** from the captures. A live port sends a spanning-tree frame about
every 2 s, and every other capture in the repository contains them:

| Capture on Kali's cable with DAI | Forged ARP rate | Spanning-tree frames | Drops |
|---|---|---|---|
| `arpspoof_attempt/arpspoof_post_defense.pcapng` | ~1/s | 4 in 10 s: port **up** | 94 |
| `arp_post_defense.pcapng` (attempt 3) | ~8.5/s | **0** in 10 s | 126 |
| `arp_post_defense_reproduction.pcapng` (second run) | ~8.3/s | **0** in 380 s, with 3,158 forged ARP sent | 17 |

**What this means.** No poisoning succeeded with DAI, but the last attempts with Scapy were probably made against a port that was already
shut. The proof that validating each packet is enough on its own is the run with `arpspoof`: the port stayed up, and the switch, which was
poisoned without DAI, kept PC1's real MAC with it. PC1's own table proves nothing there, because `arpspoof` never poisoned it.

To separate both stages with Scapy, the test would be repeated with a higher rate limit, recording the state of the port.

## Unexpected results

- **The real entry never expires during the attack.** Each forged reply restarts its timer without changing the MAC, so the attack only
  succeeds if the entry was empty before it started, or is cleared (`00_run_summary.txt`).
- **The switch does accept unsolicited replies.** With `arpspoof` alone, one direction of the traffic was already intercepted.
- **DAI reacts to the speed of the attack,** not only to its content.

## Repetition on a second computer

The [screenshots](../../evidence/screenshots/README.md) come from the run of 2026-12-02, made by hand, with the same result: without defense
the ping passes through Kali with TTL 62, and with DAI PC1 recovers the real gateway and TTL 63. Kali's MAC and some counts differ between
[the two runs](../../evidence/README.md#two-runs).
