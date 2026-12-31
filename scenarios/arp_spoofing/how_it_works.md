# ARP spoofing: how it works

ARP tells a device which MAC address corresponds to an IP address in its own network. It has no authentication: a typical device believes any
reply, even one it did not request. An attacker can therefore claim the address of the gateway and receive the victim's traffic. If the
attacker forwards that traffic, the connection keeps working and the victim notices nothing: it is a man-in-the-middle attack.

The commands to run it are in [commands](commands.md), and what happened in [results](results.md).

## Attack

### Forward the traffic
- `ip_forward` makes Kali pass on the packets that are not addressed to it. Without it, the victim loses its connection and the attack is an
  obvious outage.
- `send_redirects=0` stops Kali from telling the victim that there is a more direct path, which would expose it.

### Send the forged replies
[`arp_mitm.py`](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/blob/main/scenarios/arp_spoofing/arp_mitm.py) works in three steps:

1. It asks for the real MAC of the victim and of the gateway.
2. Every 0.2 s it sends two ARP replies: one tells the victim that the gateway is at Kali's MAC, and the other tells the gateway that the victim
   is at Kali's MAC. **Both are needed** to see the traffic in the two directions.
3. When it is stopped, it sends the real addresses, so the tables return to normal.

### Why not `arpspoof`
`arpspoof` is the classic tool, but the simulated victim (VPCS) is stricter than a typical device: it does not replace an entry it already
has, and with an empty one it keeps the first reply. At one reply every 2 s, `arpspoof` always arrived after the real gateway. With 5 per
second, the forged reply arrives first once the entry is empty ([diagnosis](results.md#2-attack)). On a real computer, `arpspoof` would
probably be enough; this was not measured.

## How it is verified

| Where | What it shows |
|---|---|
| `show arp` on PC1 | The gateway's IP with Kali's MAC |
| `show ip arp 10.0.10.11` on the switch | PC1's IP with Kali's MAC |
| Capture on Kali's cable | PC1's pings, which should not be there. Each one appears four times: request and reply, each entering and leaving Kali |
| TTL of the replies | 62 instead of 63: Kali is an extra hop |

## Defense

- **`ip dhcp snooping`** observes the DHCP exchanges and registers which IP, MAC and port belong to each client.
- **`no ip dhcp snooping information option`** disables option 82, which can make the switch drop legitimate requests in a network like this one.
- **Renewing PC1's address** is necessary because a lease obtained before enabling DHCP snooping is not registered.
- **`ip arp inspection vlan 10`** compares every ARP packet from an untrusted port with those registered pairs, and drops the ones that do not
  match. It covers any pair of the VLAN, not only the gateway.
- **`clear arp-cache`** removes the forged entry from the switch, which could stay there for up to 4 hours: DAI does not erase it.

A static list can replace the registered leases:

```
arp access-list DAI-VLAN10
 permit ip host 10.0.10.1  mac host <MAC-GATEWAY>
 permit ip host 10.0.10.11 mac host <MAC-PC1>
ip arp inspection filter DAI-VLAN10 vlan 10 static
```

Each `permit` line gives the only valid MAC for that IP, and `static` drops everything else. It was not needed.

The drops counted by `show ip arp inspection statistics` prove that the defense is acting, not only that it is configured. Its side effects and
its rate limit are in [defense](defense.md) and in [Two stages of DAI](results.md#two-stages-of-dai).
