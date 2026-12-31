#!/bin/bash
# Leaves the official Kali VM ready for the lab. Runs INSIDE Kali as root
# (launched by prepare_kali.ps1 from Windows, or by hand: sudo bash prepare_kali.sh <nat_subnet>).
#   $1 = VMware NAT subnet (VMnet8), e.g. 192.168.144.0 (only used if there is no DHCP)
set -u
NAT_NET="${1:-}"

echo "== 1. Network profiles (NetworkManager)"
# eth0 = VMnet1 (lab), fixed IP 10.0.10.66, outside the switch DHCP pool (.11-.63)
# eth1 = NAT (only to install packages)
nmcli -t -f NAME con show | grep -E '^(Wired connection|Conexión cableada)' | while read -r c; do nmcli con delete "$c"; done
nmcli con delete LAB NAT >/dev/null 2>&1
nmcli con add type ethernet ifname eth0 con-name LAB ipv4.method manual ipv4.addresses 10.0.10.66/24 \
     ipv4.gateway 10.0.10.1 ipv4.route-metric 100 ipv6.method disabled connection.autoconnect-priority 100
nmcli con add type ethernet ifname eth1 con-name NAT ipv4.method auto ipv4.route-metric 50 ipv6.method disabled
nmcli con up LAB
nmcli con up NAT
# If VMware's DHCP (VMnetDHCP) does not respond, use a fixed IP in the NAT subnet (gateway .2)
if ! ip -4 addr show eth1 | grep -q inet && [ -n "$NAT_NET" ]; then
  base="${NAT_NET%.*}"
  nmcli con mod NAT ipv4.method manual ipv4.addresses "$base.66/24" ipv4.gateway "$base.2" ipv4.dns "$base.2"
  nmcli con up NAT
fi
ip -br addr

echo "== 2. Tools"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q dsniff dnsmasq-base yersinia python3-scapy tcpdump
which arpspoof dnsmasq yersinia macof tcpdump scapy

echo "== 3. No IPv6 (clean captures)"
printf 'net.ipv6.conf.all.disable_ipv6=1\nnet.ipv6.conf.default.disable_ipv6=1\n' > /etc/sysctl.d/99-lab.conf
sysctl -p /etc/sysctl.d/99-lab.conf

echo "== 4. Attack files"
ls -l /home/kali/arp_mitm.py /home/kali/rogue-dnsmasq.conf 2>/dev/null
echo "DONE"
