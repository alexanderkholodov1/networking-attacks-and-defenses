# Lab base topology

Switched network emulated in GNS3, on which the three attacks are run. This
topology is **the baseline**: every experiment starts from here and **is restored to this
state** between attacks (a requirement of this lab: one attack must not contaminate the measurement
of the next).

## Diagram

```
                        +------------------------------+
                        |             SW1              |
                        |      Cisco IOSvL2 (GNS3)     |
                        |  SVI Vlan10: 10.0.10.1/24    |
                        |    + ACL POLITICA_VLAN10 in  |
                        |  SVI Vlan20: 10.0.20.1/24    |
                        |  DHCP server (pool VLAN10)   |
                        +------------------------------+
                         Gi0/0        Gi0/1         Gi0/2
                           |            |             |
                 access VLAN10   dynamic auto    access VLAN20
                           |     (VLAN10 access       |
                           |      if no DTP)          |
                      +----+---+   +----+-----+   +---+-----+
                      |  PC1   |   |  Cloud   |   |  SRV20  |
                      | VPCS   |   | (VMnet1) |   |  VPCS   |
                      |victim  |   +----+-----+   |server   |
                      |.10.11  |        |         |.20.11   |
                      | (DHCP) |   +----+-----+   |(static) |
                      +--------+   |   KALI   |   +---------+
                       VLAN 10     | VMware   |     VLAN 20
                                   | eth0 .66 |
                                   +----------+
                                     VLAN 10
```

- **PC1** and **SRV20**: VPCS (lightweight GNS3 hosts). They generate and receive the legitimate traffic.
- **KALI**: a Kali Linux VM in VMware Workstation. Its lab adapter sits on the
  **VMnet1** network (host-only, no DHCP); in GNS3, a **Cloud** node linked to VMnet1 connects it to Gi0/1.
- **SW1**: the target switch. It also acts as the **inter-VLAN router** (`ip routing` + SVIs) and the
  **legitimate DHCP server** for VLAN 10. This way, traffic from PC1 to SRV20 passes through the gateway
  (SVI), a necessary condition for the ARP MITM to be meaningful.

## Addressing

| Device | VLAN | IP | Role |
|---|---|---|---|
| SW1 SVI Vlan10 | 10 | 10.0.10.1/24 | VLAN 10 gateway + DHCP server |
| SW1 SVI Vlan20 | 20 | 10.0.20.1/24 | VLAN 20 gateway |
| PC1 (victim) | 10 | 10.0.10.11/24 (DHCP) | Legitimate host |
| KALI (attacker) | 10 | 10.0.10.66/24 (static) | Attacker |
| SRV20 (server) | 20 | 10.0.20.11/24 (static) | Inter-VLAN destination |

**VLAN 10 ranges** (designed so that each result is unambiguous):

| Range | Use |
|---|---|
| `.1 – .10` | Infrastructure (gateway `.1`). Excluded from DHCP. |
| `.11 – .63` | **Legitimate DHCP pool** = authorized users. PC1 gets `.11`. |
| `.64 – .254` | Excluded from the legitimate DHCP. Kali uses `.66` (static). |
| `.100 – .150` | Range handed out by Kali's **rogue DHCP** (DHCP spoofing attack). |

## VLAN 20 access policy (ACL `POLITICA_VLAN10`)

At the gateway (SVI Vlan10, inbound) only users with a legitimate lease (`10.0.10.0/26`, i.e.
`.0–.63`) can reach VLAN 20 **routed**. Any other VLAN 10 IP — in particular
Kali, `.66` — is blocked.

**Why it exists:** the switch routes between VLANs. Without this policy, Kali would reach SRV20 by the
normal path (routed through the gateway) and the VLAN hopping attack would prove nothing: the
"ping replied" would also happen without any attack. With the policy, the **only** path for Kali to
VLAN 20 is to hop VLANs at Layer 2 (the VLAN hopping attack), which makes the test conclusive.

> Known limitation: the policy is IP-based. If Kali assigned itself an IP from the pool
> (`.12`) it would bypass it; in a real network this is complemented with **IP Source Guard**/DAI, which bind the IP
> to the lease. This does not affect the validity of VLAN hopping, which bypasses the policy at Layer 2 without touching the IP.

## Port map

| SW1 port | Connects to | Mode at baseline | VLAN | Notes |
|---|---|---|---|---|
| Gi0/0 | PC1 (victim) | access | 10 | `portfast` (host) |
| Gi0/1 | KALI (Cloud → VMnet1) | **dynamic auto** (`dot1q` encapsulation) | 10 (access) | Deliberately negotiable: enables the DTP switch-spoofing attack. The defense shuts it down. |
| Gi0/2 | SRV20 (server) | access | 20 | `portfast` (host) |
| Gi0/3–Gi3/3 | free | shutdown | — | Shut down (good hygiene) |

> **Why Gi0/1 starts in `dynamic auto`.** It is the IOSvL2 default and is exactly
> the bad practice to demonstrate: a user port that agrees to negotiate a trunk.
> For ARP and DHCP spoofing the port behaves as a normal access port; for switch spoofing it is the
> way in. The VLAN hopping defense switches it to `access` + `nonegotiate`.
>
> **If the trunk forms**, its native VLAN is **1** (the default), not 10: Kali's untagged
> traffic stops being on VLAN 10. This is an expected effect of the attack.

## Lab isolation

- The whole lab lives inside GNS3 on each machine.
- **VMnet1** is a VMware *host-only* network with no DHCP and no path out to any physical network. On
  Windows, the "VMware Network Adapter VMnet1" adapter has IPv4/IPv6 removed so the host
  machine does not inject its own traffic into the lab (only the Npcap driver that
  GNS3 uses remains).
- Kali has a **second NAT adapter** only for installing tools with `apt`. It is
  **disconnected** (VMware → Network Adapter 2 → uncheck *Connected*) before any
  experiment and stays that way throughout.

This provides the required isolation and prevents ARP poisoning, `yersinia`, or the rogue DHCP
from leaving the emulation.

## Related files

| File | Contents |
|---|---|
| `lab/topology.md` | This document. |
| `lab/configs/sw1_base.cfg` | Full switch configuration (baseline). |
| `lab/configs/hosts.md` | Configuration of PC1, SRV20 (VPCS) and Kali. |
| `lab/baseline_check.md` | Commands that confirm the baseline before each attack. |
| `lab/switch_validation.md` | Phase 0: which features the switch image has (with real results). |
| `lab/installation/gns3_project/proyecto_redes_202610.gns3project` | This topology exported from GNS3, ready to import. |
