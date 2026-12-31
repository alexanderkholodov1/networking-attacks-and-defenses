# Double tagging

VLAN hopping with two 802.1Q tags in the same frame. It was **analyzed but not executed**: it needs two switches joined by a trunk, and the lab
has one. It also works in one direction only, so [VLAN hopping through DTP](../vlan_hopping/results.md) is a better demonstration.

## How it works

The attacker sends a frame with two tags: the outer one is the native VLAN of the trunk, and the inner one is the VLAN of the victim. The first
switch removes the outer tag, because the native VLAN travels untagged. The second one reads the inner tag and delivers the frame to the
victim's VLAN. The victim cannot answer by the same path.

```
  KALI --- (access, native VLAN=1) --- SW1 === trunk === SW2 --- (access VLAN 20) --- VICTIM
```

It requires that the attacker's port be in the native VLAN of the trunk, and that this VLAN travel untagged.

## Injection

The script is [`double_tag.py`](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/blob/main/scenarios/extensions/double_tag.py). Its core:

```python
from scapy.all import Ether, Dot1Q, IP, ICMP, sendp
pkt = (Ether(dst="ff:ff:ff:ff:ff:ff")/
       Dot1Q(vlan=1)/          # outer tag = trunk native VLAN
       Dot1Q(vlan=20)/         # inner tag = victim VLAN
       IP(dst="10.0.20.11")/ICMP())
sendp(pkt, iface="eth0", count=5)
```

Sending the frame is not enough. The test is valid only if a capture on the victim's side shows that it arrived.

## Defense

```
SW1(config)# vlan 99
 name NATIVA_NOUSO
SW1(config)# interface <trunk>
 switchport trunk native vlan 99      ! dedicated, UNUSED native VLAN
 switchport trunk allowed vlan remove 99
SW1(config)# vlan dot1q tag native    ! also tag the native VLAN -> breaks the trick
```

- A dedicated native VLAN without devices, and never VLAN 1.
- The native VLAN tagged too, so the first switch no longer leaves the inner tag exposed.

## What was observed on this image

The switch reports `Administrative Native VLAN tagging: enabled` on the port, but its effect was not verified, so the platform is not claimed to
be protected by default:

- The global state was not recorded.
- When Kali forced a trunk, the spanning-tree frames of VLANs 10, 20 and 99 were tagged and those of VLAN 1 were not
  ([capture](../../evidence/vlan_hopping/vlanhop_access.pcapng), frames 1–5). They are control frames, so they do not show how data is treated.

VLAN 99 is reserved for this purpose, but the trunk that DTP negotiates still uses native VLAN 1. Reserving a VLAN protects nothing until it is
configured on the trunk.

To verify it, a second switch would be added, the global state recorded, and the trunk captured while a device in the native VLAN sends traffic.
