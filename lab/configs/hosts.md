# Host configuration

> Beginner-friendly, step-by-step (with what should be seen): `docs/2_reproducible_tutorial.md`, Parts 1 and 2.
> This document is the compact reference.

## PC1 — victim (VPCS, VLAN 10, DHCP client)

In the VPCS console inside GNS3:

```
ip dhcp
```

This requests an IP from the switch's DHCP server. It should end up at `10.0.10.11/24` with gateway
`10.0.10.1`. Verify:

```
show ip        # IP, mask, GATEWAY, DNS, DHCP SERVER and PC1's own MAC
show arp       # PC1 ARP table (IP -> MAC). Same as 'arp'
```

> `show ip` does **not** show the ARP table; use `show arp` for that. The `DHCP SERVER` field of
> `show ip` says **who** handed out the lease: it is the central proof of the DHCP spoofing attack.
>
> The ARP spoofing attack needs PC1 to already have a lease. The DHCP spoofing attack
> forces a fresh DORA: `clear ip` (clears the current IP) and then `ip dhcp`.

## SRV20 — server / inter-VLAN destination (VPCS, VLAN 20, static IP)

```
ip 10.0.20.11 255.255.255.0 10.0.20.1
```

- `10.0.20.11` = host IP, `/24`, gateway `10.0.20.1` (switch SVI Vlan20).
- Verify reachability: from PC1, `ping 10.0.20.11` must work (this tests inter-VLAN
  routing and provides the traffic later intercepted in the MITM).

## KALI — attacker (VM in VMware Workstation, VLAN 10, static IP)

### VM adapters

| VMware adapter | Network | Name in Kali | Use |
|---|---|---|---|
| Network Adapter 1 | **Custom: VMnet1** (host-only, no DHCP) | `eth0` | Lab. In GNS3 it is represented by the Cloud node wired to Gi0/1. |
| Network Adapter 2 | NAT | `eth1` | Only for `apt install`. **Disconnected** during the experiments. |

### Static IP on `eth0` (persistent, with NetworkManager)

Kali uses NetworkManager, which by default would try DHCP on `eth0` (and would get a lease from the
switch, contaminating the experiments). A manual profile is created:

```bash
sudo nmcli con add type ethernet ifname eth0 con-name LAB \
     ipv4.method manual ipv4.addresses 10.0.10.66/24 ipv4.gateway 10.0.10.1 \
     ipv6.method disabled
sudo nmcli con up LAB
```

Verification:

```bash
ip -br addr show eth0        # must show 10.0.10.66/24
ip link show eth0            # 'link/ether' = Kali's MAC (note it down)
ping -c2 10.0.10.1           # gateway (SVI Vlan10) reachable
ping -c2 10.0.10.11          # PC1 reachable (same segment)
ping -c2 10.0.20.11          # MUST FAIL: the ACL POLITICA_VLAN10 blocks Kali
```

### Tools

With the NAT adapter **connected** (only for this):

```bash
sudo apt update
sudo apt install -y dsniff dnsmasq-base yersinia python3-scapy tcpdump
```

| Tool | Package | Attack |
|---|---|---|
| `arpspoof`, `macof` | `dsniff` | ARP spoofing, MAC flooding (extension) |
| `dnsmasq` | `dnsmasq-base` | DHCP spoofing (rogue server). `dnsmasq-base` is used instead of `dnsmasq` so no DNS service starts on its own. |
| `yersinia` | `yersinia` | VLAN switch spoofing (DTP) |
| `scapy` | `python3-scapy` | ARP spoofing (`arp_mitm.py`), VLAN double tagging (extension) |
| `tcpdump` | `tcpdump` | Capture from Kali (the main captures are taken in GNS3) |

Afterwards: **disconnect adapter 2 (NAT)** in VMware and do not reconnect it during the
experiments.
