# VLAN hopping: results

Kali turned its user port into a trunk and entered the server's VLAN without going through the gateway, so the access list that blocked it
never applied. With the port in access mode and without DTP, no attempt succeeded and Kali stayed in its own VLAN.

Main run of 2026-11-28, on IOSvL2 15.2 with Kali 2026.3 and yersinia 0.8.2. The files cited are in
[`evidence/vlan_hopping/`](../../evidence/vlan_hopping/).

| Metric | Without defense | With the port hardened |
|---|---|---|
| Trunks formed | **3 of 3** (in 5, 5 and 1 s) | **0 of 3** |
| Spanning tree forwards VLAN 20 | After 52, 48 and 48 s | — |
| Pings from Kali to SRV20 | **15/15** | **0/15** |
| Legitimate traffic | — | Kali → gateway 3/3; PC1 → SRV20 3/5 |
| Side effect | Kali's untagged traffic falls into native VLAN 1 | None observed |

## Step by step

### 1. Initial state
Kali's port (Gi0/1) is in `dynamic auto`, the default mode of the image, which accepts negotiating a trunk. By the normal path Kali cannot
reach VLAN 20: the gateway answers `Packet filtered` (0/3) and the counter of the access list rises from 6 to 9. PC1, which is authorized,
does reach SRV20.

Evidence: `01_vulnerable_port.txt`, `02_policy_blocks.txt`.

### 2. Attack
`yersinia` negotiated the trunk through DTP. In the first attempt the port became a trunk in 5 s, with all the VLANs allowed, and spanning
tree started forwarding VLAN 20 at 52 s.

Evidence: `03_trunk_formed.txt`.

### 3. Effect
Kali created an interface in VLAN 20 and SRV20 answered 5/5 pings in each of the three
attempts. Four observations show that the traffic did not go through the gateway:

- **TTL 64.** Through the gateway it would be 63.
- **Counter of the access list: 9 before and 9 after.** The policy never saw the traffic.
- **Kali's MAC learned in VLAN 20** on its port, and present in SRV20's ARP table: the server sees Kali as a neighbor.
- **802.1Q tag of VLAN 20** in the capture, in both directions.

Evidence: `04_vlan20_access.txt`, `vlanhop_access.pcapng`.

### 4. Defense
With the attack running, the port was fixed in access mode, in VLAN 10 and without DTP. DTP was also turned off on the other two user ports.

Evidence: `05_defended_port.txt`. Configuration: [defense](defense.md).

### 5. Same test with the defense
- 40 s later, with `yersinia` still insisting, there is no trunk and Kali's MAC is not in VLAN 20.
- Kali gets no answer from SRV20 (0/5 in each attempt) and works again in its own VLAN (3/3).
- PC1 → SRV20 gave 3/5: the first two pings are lost while the emulated switch resolves ARP, as also happens without the attack.

Evidence: `05_defended_port.txt`, `06_ping_vlan20_fails.txt`.

### 6. Restoration
The defense was undone by hand, which is faster than restoring the whole configuration (up to 7 min on this image). The port negotiates
again, there is no trunk, and Kali is filtered toward SRV20 (0/3).

Evidence: `07_restore.txt`.

## Unexpected results

- **A trunk does not give immediate access.** In a first attempt the trunk was ready at 7 s but the ping gave 0/5, because spanning tree was not
  forwarding any VLAN yet. A new trunk takes about 50 s here, and `portfast` only speeds up access ports (`first_stp_attempt/`).
- **`yersinia` stops on its own** when it runs without a terminal and its standard input ends. It has to be kept open.
