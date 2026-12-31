# ARP spoofing / MITM — attack commands

**Attack goal:** poison the victim's (PC1) ARP table so it believes the MAC of the gateway
`10.0.10.1` is the attacker's, and poison the gateway's table so it believes PC1's MAC is the
attacker's. This way all of PC1's traffic toward other networks (e.g. the server `10.0.20.11`) passes
**through Kali** in both directions: *Man-In-The-Middle*.

**What must be demonstrated:** seeing traffic is not enough; it must be proven that
*the gateway's MAC in the victim's ARP table is now the attacker's* (and the victim's MAC in the
switch's ARP table) **and** capture, on Kali's port, the victim's redirected traffic.

> Tool: `arp_mitm.py` (Scapy, in this folder). `arpspoof` was tried first and is not enough against
> VPCS (see below). Step-by-step walkthrough: `docs/2_reproducible_tutorial.md`, Part 7. Real results: `results.md`.

---

## Step 1 — Initial state (baseline)

See `lab/baseline_check.md`. In particular, record the **clean** tables:

```
PC1> show arp                   ! 10.0.10.1 -> real MAC of the SVI
SW1# show ip arp 10.0.10.11     ! 10.0.10.11 -> real MAC of PC1
SW1# show interfaces Vlan10 | include bia     ! MAC of the SVI (gateway)
```
```bash
kali$ ip link show eth0         # 'link/ether' = Kali's MAC
```
Save these outputs: they are the "before".

## Step 2 — Running the attack (on Kali)

Enable IP forwarding so Kali **relays** the traffic (without it, the MITM breaks the connection and is
noticeable; with it, the victim perceives nothing → transparent MITM). *ICMP redirects* are disabled,
as they would expose Kali by telling PC1 there is a better path:

```bash
echo 1 | sudo tee /proc/sys/net/ipv4/ip_forward
sudo sysctl -w net.ipv4.conf.all.send_redirects=0 net.ipv4.conf.eth0.send_redirects=0
```

Poison in **both** directions (victim↔gateway) with the Scapy script in this folder:

```bash
sudo python3 arp_mitm.py          # Ctrl+C to stop (re-announces the real MACs)
```

It sends two fake ARP replies every 0.2 s: to PC1 ("10.0.10.1 is at my MAC") and to the gateway
("10.0.10.11 is at my MAC"). Since VPCS only learns an ARP entry when it is empty, before checking the
effect its cache is cleared (`PC1> clear arp`, equivalent to the entry expiring).

> **Why not `arpspoof`** (first real attempt, `evidence/arp_spoofing/arpspoof_attempt/`):
> `sudo arpspoof -i eth0 -t 10.0.10.11 10.0.10.1` and `sudo arpspoof -i eth0 -t 10.0.10.1 10.0.10.11`
> poisoned the switch but **never PC1** (0 of 3 attempts): VPCS does not overwrite an existing ARP entry,
> and with the entry empty the **first** reply wins. `arpspoof` (1 packet every ~2 s) loses that
> race against the real gateway; `arp_mitm.py` (5 per second) wins it.

## Step 3 — Observable effect (the real proof)

**a) On the victim**, the gateway's MAC is now Kali's:
```
PC1> show arp          ! the MAC associated with 10.0.10.1 == Kali's eth0 MAC
```

**b) On the switch**, PC1's MAC is now Kali's:
```
SW1# show ip arp 10.0.10.11
```

**c) Redirected traffic.** In GNS3, right-click on the **SW1 Gi0/1 ↔ Kali** link →
*Start capture* (opens Wireshark). From PC1: `ping 10.0.20.11 -c 5`. In Wireshark, with the filter
`icmp`, the echo request/reply PC1↔SRV20 should appear **on Kali's link**, even though Kali is neither
source nor destination. Each packet appears **twice** (it enters Kali and Kali forwards it). That is
the MITM proof. Save as `evidence/arp_spoofing/arp_mitm.pcapng`.

PC1's ping **still works**: the MITM is transparent.

## Step 4 — Defense

See `defense.md` (Dynamic ARP Inspection with DHCP snooping; static ARP ACL as backup).

## Step 5 — Repeat the same test with the defense active

With `arp_mitm.py` still running, after clearing the switch's cache (`SW1# clear
arp-cache`: otherwise it keeps the poisoned entry for PC1 for hours) and PC1's
(`PC1> clear arp`):
- The switch **drops** the fake ARP arriving on Gi0/1 (untrusted) and logs it.
- `PC1> show arp` keeps the **real** gateway MAC; `SW1# show ip arp 10.0.10.11` the real one for PC1.
- The capture on Kali's link **no longer shows** the PC1↔SRV20 ICMP.
- Legitimate PC1↔SRV20 connectivity **still works**.

Switch evidence:
```
SW1# show ip arp inspection statistics vlan 10   ! 'Dropped' rises
SW1# show ip arp inspection vlan 10              ! DAI active on VLAN 10
```
Console messages `%SW_DAI-4-DHCP_SNOOPING_DENY` / `ACL_DENY` with Kali's MAC also appear.

**Expected side effect:** Kali has a static IP, so it does not appear in the DHCP snooping binding
nor in the ARP ACL: DAI drops **its legitimate ARP too** and Kali loses connectivity
(`ping 10.0.10.1` from Kali fails). Note it.

**Check the port too:** `SW1# show interfaces status err-disabled`. A burst above 15 ARP/s shuts Gi0/1, and then an empty
capture means "port down", not "ARP filtered".

## Step 6 — Restore

```bash
# Kali: Ctrl+C in arp_mitm.py (on exit it re-announces the real MACs)
echo 0 | sudo tee /proc/sys/net/ipv4/ip_forward
```
On the switch: `configure replace nvram:startup-config force` and `clear arp-cache`. On PC1:
`clear arp`. Re-validate with
`lab/baseline_check.md`.
