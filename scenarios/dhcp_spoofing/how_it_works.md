# DHCP spoofing: how it works

DHCP gives each device its address, its gateway and its DNS server in four messages: the client asks (`DISCOVER`), a server offers
(`OFFER`), the client requests that offer (`REQUEST`) and the server confirms it (`ACK`). The client does not verify who the server is, and
accepts the first offer. An attacker that answers first becomes the victim's gateway and DNS server.

ARP spoofing reaches a similar position by changing what the victim already knows; DHCP spoofing gives it a false gateway from the start.

The commands to run it are in [commands](commands.md), and what happened in [results](results.md).

## Attack

Kali runs `dnsmasq`, a real DHCP server, with [`rogue-dnsmasq.conf`](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/blob/main/scenarios/dhcp_spoofing/rogue-dnsmasq.conf):

| Option | What it does |
|---|---|
| `interface=eth0`, `bind-interfaces` | Serves only the lab network |
| `port=0` | Turns off its DNS service: accepting the false DNS server is already the proof |
| `dhcp-range` | Gives addresses `.100–.150` for 2 minutes. The legitimate range is `.11–.63`, so the victim's address tells which server won |
| `dhcp-option=3` | Announces Kali as the **gateway** |
| `dhcp-option=6` | Announces Kali as the **DNS server** |
| `no-ping` | Offers the address without checking whether it is in use. The switch does check, so Kali answers first |
| `dhcp-authoritative` | Answers every client, even those with an address it does not know |
| `log-dhcp` | Records each message, as evidence from the attacker's side |

## How it is verified

- **`clear ip` and `ip dhcp` on PC1** force a complete new exchange, which both servers can answer.
- **`show ip` on PC1** shows its gateway, its DNS server and which server gave them. Repeating it measures how often the attacker wins.

Turning off the legitimate server (`no service dhcp`) was prepared in case the attacker never won. It was not necessary.

## Defense

- **`ip dhcp snooping`** classifies the ports of the VLAN. Server messages that enter through an untrusted port are dropped.
- **No trusted ports.** The legitimate server is the switch itself. If it were external, only its port would be trusted.
- **`no ip dhcp snooping information option`** disables option 82, which can make the switch drop legitimate requests in a network like this one.
- **`ip dhcp snooping limit rate 10`** limits the DHCP packets per second. If the port exceeds it, the switch shuts it.

The message `%DHCP_SNOOPING-5-DHCP_SNOOPING_UNTRUSTED_PORT`, with Kali's MAC, proves that the defense is acting, not only that it is
configured. The table of leases that DHCP snooping builds is also the one that Dynamic ARP Inspection uses, so both are configured together.
