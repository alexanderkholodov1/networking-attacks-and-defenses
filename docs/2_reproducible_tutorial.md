# Reproducible tutorial — understand and reproduce the lab step by step

This tutorial explains the whole project as if you had never used GNS3, Kali, or a Cisco switch. It is written
from the real run of 2026-11-28: every step is one that worked, and every "what you should see" shows
the result actually obtained (evidence file in parentheses).

How to read each part:
- **What it is for**: the role this part plays in the project. Read it before touching anything.
- **Steps**: each one with its **Why** before the how.
- **What you should see**: the real result obtained. If you see something else, compare it.
- **Lessons learned**: the unexpected things that happened and how they were resolved.

| Part | Topic |
|---|---|
| 0 | The whole idea and the concepts you need |
| 1 | The isolated network (VMnet1) |
| 2 | Kali, the attacker |
| 3 | The topology in GNS3 |
| 4 | Configure the switch and hosts (baseline) |
| 5 | Do VLAN tags pass through Windows? |
| 6 | Phase 0: validate the switch |
| 7 | Attack 1: ARP spoofing + DAI |
| 8 | Attack 2: DHCP spoofing + DHCP snooping |
| 9 | Attack 3: VLAN hopping + nonegotiate |
| 10 | Extension: MAC flooding |
| 11 | Restore, save, and common problems |

> **Shortcut:** Parts 1 to 3 (VMnet1, Kali, and topology) can be done with scripts by following `lab/README.md`
> (about 45 min). This guide explains what each step does and why, so it can be understood in full.

---

## Part 0 — The whole idea and the concepts

### 0.1 The project in one paragraph

Layer 2 protocols (ARP, DHCP, DTP) trust anyone connected to the switch: none of them
verifies who is speaking. A small network was built with an emulated Cisco switch, a victim, a server in
another VLAN, and an attacker. Three attacks abuse that trust and, for each one, the tutorial applies the defense
the switch itself ships with, then repeat the same test to confirm the attack no longer works and that the
legitimate network is still fine. All of it with evidence: traffic captures and switch tables.

### 0.2 The network to build

```
                    SW1 (Cisco IOSvL2)
          gateway 10.0.10.1 (VLAN 10) · 10.0.20.1 (VLAN 20)
          DHCP server · ACL blocking Kali toward VLAN 20
              Gi0/0            Gi0/1              Gi0/2
                |                |                  |
              PC1              KALI               SRV20
           victim             attacker            server
          10.0.10.11        10.0.10.66          10.0.20.11
           VLAN 10           VLAN 10              VLAN 20
```

Why like this:
- **The switch is also the router (gateway) and the DHCP server.** PC1's traffic toward SRV20 has to pass
  through the gateway, and PC1 gets its IP by DHCP. This is what ARP spoofing (impersonating the gateway) and DHCP
  spoofing (impersonating the DHCP server) attack.
- **SRV20 is in another VLAN.** It is what attack 3 tries to reach by hopping VLANs.
- **Kali is in the same VLAN as the victim**, like any user plugged into an office port.
- **The gateway ACL forbids Kali from reaching VLAN 20.** Without it, Kali would reach SRV20 simply by passing
  through the router, and attack 3 would prove nothing. With it, if Kali gets there, it is because it hopped VLANs.

### 0.3 Concepts (only the ones needed)

| Concept | What it is | Where it matters |
|---|---|---|
| **MAC** | Physical address of a network card (`00:50:56:00:10:66`). Layer 2. | Everything |
| **MAC table (CAM)** of the switch | "This MAC is on that port." The switch learns it by watching who sends. | MAC flooding |
| **ARP** | Asks "what MAC has IP 10.0.10.1?". Each device stores replies in its **ARP cache**. No one verifies the reply is true. | Attack 1 |
| **DHCP** | Gives a device its IP, gateway, and DNS in 4 steps: **D**ISCOVER, **O**FFER, **R**EQUEST, **A**CK. The device accepts the **first** offer it receives. | Attack 2 |
| **VLAN** | A separate network within the same switch. An **access** port belongs to a single VLAN. | Attack 3 |
| **Trunk** | A port that carries several VLANs at once; it marks each frame with an **802.1Q tag** stating which VLAN it belongs to. | Attack 3 |
| **DTP** | A Cisco protocol by which two ports **agree on their own** to become a trunk. In `dynamic auto`, the port accepts if the other side asks. | Attack 3 |
| **STP** | A protocol that prevents loops. A new trunk port spends ~30–50 s "listening" before forwarding traffic. | Attack 3 (finding) |
| **TTL** | A counter that drops by 1 each time a packet crosses a router. Useful to tell how many routers it passed through. | ARP and VLAN tests |

### 0.4 The Cisco console in 30 seconds

| Prompt | Mode | How you get in | What for |
|---|---|---|---|
| `SW1>` | user | on opening the console | almost nothing |
| `SW1#` | privileged | `enable` | view (`show ...`), save |
| `SW1(config)#` | configuration | `configure terminal` | change things |
| `SW1(config-if)#` | interface | `interface Gi0/1` | configure a port |

- `end` returns to `SW1#`. `terminal length 0` keeps long output from being cut off with `--More--`.
- **Careful:** if you type something that is not a command at `SW1>`, IOS thinks it is a host name and tries to
  look it up ("Translating..."). Wait or press `Ctrl+Shift+6`. That is why the base configuration includes `no ip domain-lookup`.

### 0.5 The procedure for each experiment

1. **Baseline**: the network works and the "before" tables are recorded.
2. **Attack**: exact command.
3. **Effect**: real test = traffic capture + switch table showing the damage.
4. **Defense**: configuration on the switch, verifiable with a `show`.
5. **Repeat the same test**: the attack is still active and no longer works; the legitimate network is still fine.
6. **Restore**: return to the baseline so one experiment does not contaminate the next.

**Several attempts** are made in steps 2 and 5 (3 to 5), to get the count of successes and failures.

---

## Part 1 — The isolated network (VMnet1)

What it is for. Kali lives in VMware, outside GNS3. A "cable" is needed between Kali and the switch that
does not touch your real network (so as not to attack anyone) and on which no one else hands out addresses (so the
only DHCP is the switch's). That cable is the virtual network **VMnet1**, of *host-only* type.

**Steps**

1. **Turn off VMware's DHCP on VMnet1.**
   **Why:** VMware ships its own DHCP server on VMnet1. If it stays on, attack 2 would have *three*
   DHCP servers and the results would mean nothing.
   **How:** VMware Workstation → Edit → Virtual Network Editor → Change Settings (asks permission) → select
   **VMnet1** → uncheck [ ] Use local DHCP service... → leave [x] Connect a host virtual adapter (GNS3 needs
   it) → Apply → OK.

2. **Silence Windows on VMnet1.**
   **Why:** Windows also has a "card" on VMnet1. If it keeps its IP, it sends its own packets
   (announcements, IPv6) into the lab and pollutes the captures.
   **How:** `Win + R` → `ncpa.cpl` → right-click VMware Network Adapter VMnet1 → **Properties** →
   uncheck **everything** except Npcap Packet Driver (NPCAP) → OK.

What you should see. In Part 5, the capture of Kali's cable contains only frames from Kali and the switch,
none from Windows (`evidence/vlan_hopping/tag_test.pcapng`).

---

## Part 2 — Kali, the attacker

What it is for. Kali is the "malicious user" plugged into an office port. It carries the attack
tools. It gets **two cards**: one to the lab (VMnet1) and one to the Internet (NAT), **only to install
tools**, which is then disconnected.

**Steps**

1. **Download the official VM.** https://www.kali.org/get-kali/#kali-virtual-machines → **VMware** (`.7z`, ~3.9 GB).
   Right-click → 7-Zip → Extract here (takes ~17 GB) → delete the `.7z`. In VMware: File → Open → the `.vmx`.
   **Why:** the official image comes pre-installed; you just open it.

2. **Adjust the VM before powering it on** (*Edit virtual machine settings*):
   - **Memory 1536 MB, Processors 2.** **Why:** the PC has 16 GB and the emulated switch already uses a lot; with
     more, Windows runs out of memory (it happened during this project).
   - **Network Adapter → Host-only** (= VMnet1). It will be `eth0`, the **lab**.
   - **Add → Network Adapter → NAT.** It will be `eth1`, temporary Internet.
   - On adapter 1, Advanced → MAC Address: `00:50:56:00:10:66`. **Why:** it is Kali's MAC that appears
     in all the evidence (`prepare_kali.ps1` sets it on its own); with a different MAC, the outputs change in that field.

3. **Power on** (user `kali`, password `kali`), open a terminal, and check which card is which:
   ```bash
   ip -br link
   ```
   **Why:** all the attack commands use `eth0`; it has to be the VMnet1 one (compare the MAC with that of
   adapter 1 in *Settings → Network Adapter → Advanced*).

4. **Set the lab IP:**
   ```bash
   sudo nmcli con add type ethernet ifname eth0 con-name LAB ipv4.method manual \
        ipv4.addresses 10.0.10.66/24 ipv4.gateway 10.0.10.1 ipv6.method disabled
   sudo nmcli con up LAB
   ```
   **Why:** Kali would request an IP by DHCP on `eth0` and the switch would give it one, mixing into the DHCP
   experiment. `.66` is **outside** the range the switch hands out (`.11–.63`) and the ACL blocks it toward VLAN 20.

5. **Install tools** (with the NAT card connected):
   ```bash
   sudo apt update
   sudo apt install -y dsniff dnsmasq-base yersinia python3-scapy tcpdump
   ```
   | Tool | For |
   |---|---|
   | `scapy` (Python) | ARP attack (`arp_mitm.py`) and DHCP tests |
   | `dnsmasq` | rogue DHCP server (attack 2) |
   | `yersinia` | DTP attack (attack 3) |
   | `arpspoof`, `macof` | first ARP attempt and MAC flooding extension |

6. **Copy the two attack files to Kali** from the repo: `scenarios/arp_spoofing/arp_mitm.py` and
   `scenarios/dhcp_spoofing/rogue-dnsmasq.conf` (open them in Notepad, copy, and on Kali
   `nano ~/arp_mitm.py` → paste with `Ctrl+Shift+V` → `Ctrl+O`, Enter, `Ctrl+X`). `prepare_kali.ps1` and the scripts
   in `code/` copy themselves to `/home/kali/`.

7. **Disconnect Internet and disable IPv6:**
   VMware → VM → Settings → Network Adapter 2 → uncheck [ ] **Connected** and [ ] Connect at power on.
   ```bash
   printf 'net.ipv6.conf.all.disable_ipv6=1\nnet.ipv6.conf.default.disable_ipv6=1\n' | sudo tee /etc/sysctl.d/99-lab.conf
   sudo sysctl -p /etc/sysctl.d/99-lab.conf
   ```
   **Why:** isolation is required (the attack cannot leave the lab), and without IPv6 the captures show only
   what matters.

What you should see. `ip -br addr`: `eth0 UP 10.0.10.66/24`; `eth1` in `NO-CARRIER` (disconnected).

---

## Part 3 — The topology in GNS3

What it is for. Here you "cable" the network from the diagram: the switch in the center and the three devices.

Steps — fast path: import the ready-made project

1. GNS3 → File → Import portable project → `lab/installation/gns3_project/proyecto_redes_202610.gns3project`.
   **Why:** it already brings SW1, PC1, SRV20, the KALI Cloud, and the cables. The switch boots **unconfigured**
   (the project ships the topology, not the licensed Cisco disk), so its baseline is applied once in Part 4. It needs
   the IOSvL2 switch installed (`lab/installation/switch/gns3_and_switch_setup.md`) and VMnet1 to exist (Part 1).

Steps — manual path (to understand what is inside)

1. Drag in **IOSvL2** (rename it `SW1`), two **VPCS** (`PC1`, `SRV20`), and a **Cloud** (`KALI`).
2. Cloud → Configure → Ethernet interfaces → [x] *Show special Ethernet interfaces* → **VMware Network
   Adapter VMnet1** → **Add**. **Why:** the Cloud is the gateway between GNS3 and VMnet1, where Kali is.
3. Cables: SW1 Gi0/0 ↔ PC1, SW1 Gi0/1 ↔ KALI, SW1 Gi0/2 ↔ SRV20.
   (In the drawing, the switch labels `0/0`, `1/0`, `2/0` correspond to Gi0/0, Gi0/1, Gi0/2.)

4. **Power everything on** (▶). The switch takes 1–2 minutes (it runs in software). Double-click opens its console.

---

## Part 4 — Configure the switch and hosts (baseline)

What it is for. Leave the network working and with attack 3's "weakness" on purpose (Gi0/1 in
`dynamic auto`). This is the **baseline** restored after each experiment.

**Steps**

1. **Switch configuration.** A freshly imported switch boots unconfigured, so the baseline is applied now.
   In the console: `enable`, `terminal length 0`, `configure terminal`, and paste
   `lab/configs/sw1_base.cfg` **in blocks** (VLANs, DHCP, ACL, interfaces, SVIs). Then `end` and
   `copy running-config startup-config`.
   Why in blocks: the emulated console is slow and loses characters if you paste a lot at once.
   Why save: the startup-config is the "snapshot" of the baseline.

   What each block does:
   | Block | Why |
   |---|---|
   | VLAN 10, 20, 99 | users, servers, and an unused native VLAN |
   | DHCP pool `.11–.63` | PC1 gets an IP; the range excludes Kali (.66) and the rogue DHCP (.100–.150): PC1's IP tells who won |
   | ACL `POLITICA_VLAN10` on Vlan10 | only the legitimate pool reaches VLAN 20; Kali does not |
   | Gi0/1 `dynamic auto` + `encapsulation dot1q` | the door for attack 3 (and that the trunk is 802.1Q) |
   | SVIs `10.0.10.1` / `10.0.20.1` | the switch is the gateway of each VLAN |

2. **SRV20** (console): `ip 10.0.20.11 255.255.255.0 10.0.20.1` → `save`.
3. **PC1**: `ip dhcp` → `save`. If the first says `Can't find dhcp server`, repeat it (see "Lessons learned" below).
4. **Tests:** `PC1> ping 10.0.20.11` (replies), `kali$ ping -c3 10.0.20.11` (should return **Packet filtered**).

What you should see (`evidence/phase0/03_routing_acl_dhcp.txt` and `04_snooping_dai.txt`):
```
PC1> ip dhcp        → DORA IP 10.0.10.11/24 GW 10.0.10.1
kali$ ping 10.0.20.11 → From 10.0.10.1 icmp_seq=1 Packet filtered
SW1# show ip access-lists → 20 deny ip any 10.0.20.0 0.0.0.255 (6 matches)
```

Lessons learned. The first `ip dhcp` failed (`DDDO`): the IOS DHCP server does a verification ping
before offering the IP and, on the emulated switch, the offer arrives after PC1 has already given up. The second attempt works.
Also, `switchport mode dynamic auto` and `ip routing` **do not appear** in `show running-config` because they are
defaults (IOS does not print them).

---

## Part 5 — Do VLAN tags pass through Windows?

What it is for. Attack 3 depends on Kali's **tagged** frames (802.1Q) reaching the switch intact.
Kali arrives by passing through the Windows virtual card, and some cards **strip** the tags. If that
happened, the attack would fail because of Windows, not the switch. That is checked first.

**Steps**
1. GNS3: right-click the SW1 Gi0/1 ↔ KALI cable → **Start capture** (opens Wireshark).
2. Kali: create an interface "on VLAN 20" and make it send something:
   ```bash
   sudo ip link add link eth0 name eth0.20 type vlan id 20
   sudo ip addr add 10.0.20.99/24 dev eth0.20 && sudo ip link set eth0.20 up
   ping -c3 10.0.20.11          # will fail: only tagged frames should go out
   sudo ip link delete eth0.20
   ```
3. Wireshark, filter `vlan`.

What you should see (`evidence/vlan_hopping/tag_test.pcapng`): `Who has 10.0.20.11? Tell 10.0.20.99` with
802.1Q Virtual LAN, ID: 20. And with filter `dtp`, DTP frames from the switch: Gi0/1 "offers" to negotiate.

---

## Part 6 — Phase 0: validate the switch

What it is for. A virtual switch does not behave like a physical one. Before
attacking, check that every feature the experiments use exists in this image. This phase also confirmed the
choice of the third attack.

**Steps** (at `SW1#`; real results in `lab/switch_validation.md`)

| Command | Why | Result |
|---|---|---|
| `show version` | know exactly which image is being evaluated | IOS 15.2(20200924) vios_l2 |
| `show interfaces Gi0/1 switchport` | see attack 3's weakness | `dynamic auto`, `Negotiation of Trunking: On`, `Native VLAN tagging: enabled` |
| `show ip route connected` | the switch routes between VLANs | routes for Vlan10 and Vlan20 |
| enable snooping + DAI for a moment, renew PC1, `show ip dhcp snooping binding` | DAI needs this table; in some images it does not fill | **It does fill**: `10.0.10.11` on Gi0/0 |
| `show mac address-table count` | could the MAC table be exhausted? | capacity **78,394,504**: impossible to exhaust |
| `configure replace nvram:startup-config force` | return to the baseline | works (`Rollback Done`); see below |

Lessons learned. The gigantic MAC table ruled out MAC flooding as a core attack (measured in
Part 10). The image reports native VLAN tagging as enabled; its real effect was not verified
(`scenarios/extensions/double_tagging.md`).
`configure replace` can take up to 7 minutes and ends with `Rollback aborted after 5 passes` due to a vty
line; it is harmless, but for the experiments it is faster to undo each defense with its `no ...` commands.

---

## Part 7 — Attack 1: ARP spoofing (man in the middle) + DAI

What it is for. Demonstrate that a VLAN user can place themselves **in the middle** of the communication between
PC1 and the gateway without PC1 noticing, and that Dynamic ARP Inspection prevents it.

**The idea.** Kali tells PC1 "the MAC of 10.0.10.1 is mine" and the gateway "the MAC of 10.0.10.11 is mine".
Both send their traffic to Kali, which forwards it so nothing breaks.

**Steps**

1. **Before.** `PC1> show arp` (gateway with its real MAC `0c:e4:57:77:80:0a`), `SW1# show ip arp 10.0.10.11`
   (PC1's real MAC), `kali$ ip link show eth0` (Kali's MAC `00:50:56:00:10:66`).
   **Why:** without the "before" there is no way to demonstrate the change.

2. **Prepare Kali as an "invisible router":**
   ```bash
   echo 1 | sudo tee /proc/sys/net/ipv4/ip_forward
   sudo sysctl -w net.ipv4.conf.all.send_redirects=0 net.ipv4.conf.eth0.send_redirects=0
   ```
   **Why:** `ip_forward=1` makes Kali forward what it receives (otherwise PC1 would lose its connection and it would
   be noticed). `send_redirects=0` keeps Linux from telling PC1 "there is a better path", which would expose Kali.

3. **Attack:** `sudo python3 ~/arp_mitm.py` (leave it running).
   Why this script and not `arpspoof`: see "Lessons learned" at the end of this part. It sends 5 fake ARP replies per second, in both directions.

4. **Effect.** `PC1> clear arp` and then `PC1> show arp`. In GNS3, *Start capture* on Kali's cable (filter
   `icmp`) and `PC1> ping 10.0.20.11 -c 5`. Then `SW1# show ip arp 10.0.10.11`.
   Why `clear arp`: it simulates PC1's entry expiring (see "Lessons learned" at the end of this part).

   What you should see (`evidence/arp_spoofing/03_poisoned_tables.txt`, `evidence/arp_spoofing/arp_mitm.pcapng`):
   ```
   PC1> show arp            00:50:56:00:10:66  10.0.10.1      ← Kali's MAC
   SW1# show ip arp ...     10.0.10.11  0050.5600.1066        ← Kali's MAC
   PC1> ping                84 bytes from 10.0.20.11 ... ttl=62   ← was 63 before
   ```
   In Wireshark, each ping appears 4 times: PC1→Kali, Kali→gateway, gateway→Kali, Kali→PC1.
   The TTL drops from 63 to 62 because Kali is an extra "router" on the path: it is the MITM fingerprint.

5. **Defense** (with the attack **still active**):
   ```
   SW1(config)# ip dhcp snooping
   SW1(config)# ip dhcp snooping vlan 10
   SW1(config)# no ip dhcp snooping information option
   SW1(config)# ip arp inspection vlan 10
   PC1> clear ip
   PC1> ip dhcp
   SW1# clear arp-cache
   ```
   Why each line:
   - DHCP snooping builds the "IP ↔ MAC ↔ port" table of the legitimate devices.
   - DAI checks each ARP entering a user port against that table and drops the fakes.
   - `no ... information option` keeps the switch from rejecting the legitimate DHCP in this topology.
   - PC1 renews its IP so snooping "sees" and records it.
   - `clear arp-cache` erases the poisoning the switch already had: DAI blocks new ones, it does not clean old ones.

6. **Repeat the same test.** `PC1> clear arp`, `show arp`, `ping 10.0.20.11 -c 5`;
   `SW1# show ip arp inspection statistics vlan 10`; `kali$ ping -c3 10.0.10.1`.

   What you should see (`evidence/arp_spoofing/05_dai_stats_drop.txt`, `06_post_defense.txt`):
   ```
   PC1> show arp     0c:e4:57:77:80:0a  10.0.10.1        ← real gateway
   PC1> ping         5/5 with ttl=63                       ← no longer goes through Kali
   DAI statistics    Dropped 126                            ← forged ARPs dropped
   %SW_DAI-4-DHCP_SNOOPING_DENY: 1 Invalid ARPs (Res) on Gi0/1 ... 0050.5600.1066
   kali$ ping 10.0.10.1   0 received                       ← side effect
   ```
   **Side effect:** Kali has a fixed IP, is not in the snooping table, and DAI also drops its
   legitimate ARP. In a real network, each fixed-IP device needs its entry.

   **Check the port:** `SW1# show interfaces status err-disabled`. A burst above 15 ARP/s shuts Gi0/1; it very probably
   happened in the main run (`scenarios/arp_spoofing/results.md`, *Two stages of DAI*).

7. **Restore.** `Ctrl+C` on the script, `echo 0 | sudo tee /proc/sys/net/ipv4/ip_forward`; on the switch,
   `no ip arp inspection vlan 10`, `no ip dhcp snooping vlan 10`, `no ip dhcp snooping`,
   `ip dhcp snooping information option`, `clear arp-cache`.

**Result:** without defense, PC1 poisoned 3 of 4 times (bidirectional MITM); with DAI, 0 of 3.

Lessons learned.
- With `arpspoof` (the classic tool) PC1 **never** fell. Diagnosis (`evidence/arp_spoofing/arpspoof_attempt/`): VPCS **does not
  replace an ARP entry it already has, and when empty it keeps the first** reply. `arpspoof`
  sends one packet every ~2 s and the real gateway always replied first (0 of 5). The Scapy script, at 5 per
  second, wins that race.
- Worse for the attacker: each fake reply renews the timer of the real entry, which stays at
  120 s and never expires while the attack lasts (`evidence/arp_spoofing/00_run_summary.txt`, run at 17:07).
- The switch (IOS) does accept unsolicited replies: with `arpspoof`, half the traffic was already intercepted.

---

## Part 8 — Attack 2: DHCP spoofing + DHCP snooping

What it is for. Demonstrate that any user can set up a rogue DHCP server and give the
victim a gateway and a DNS controlled by them, and that **DHCP snooping** prevents it.

**The idea.** PC1 requests an IP by shouting "will anyone give me an IP?" (DISCOVER) and accepts the **first**
offer. If Kali's arrives first, PC1 ends up with gateway = Kali.

**Steps**

1. **Before.** `PC1> show ip` → `DHCP SERVER 10.0.10.1`.
2. **Rogue server on Kali:** `sudo dnsmasq -C ~/rogue-dnsmasq.conf -d` (leave it running).
   Why each line of the file:
   - `dhcp-range=10.0.10.100,...`: the range reveals the winner.
   - `dhcp-option=3` and `=6`: gateway and DNS = Kali.
   - `no-ping`: does not wait, so it responds before the switch.
   - `port=0`: DHCP only, no DNS.
   - `log-dhcp`: leaves evidence.
   - Note: dnsmasq does not allow comments at the end of a line.
3. **The race, 5 times.** GNS3: capture on the SW1 Gi0/0 ↔ PC1 cable (filter `dhcp`). On PC1:
   `clear ip` → `ip dhcp` → `show ip`.
   Why `clear ip`: it forces PC1 to start from scratch (DISCOVER), so the two servers compete.

   What you should see (`evidence/dhcp_spoofing/03_pc1_fake_gateway.txt`, `evidence/dhcp_spoofing/dhcp_rogue.pcapng`):
   ```
   ip dhcp → DORA IP 10.0.10.113/24 GW 10.0.10.66        (5 of 5 times)
   show ip → GATEWAY 10.0.10.66  DNS 10.0.10.66  DHCP SERVER 10.0.10.66
   ping 10.0.20.11 → timeout                             (Kali does not forward: black hole)
   ```
   In the capture, for each DISCOVER **two OFFERs** arrive: Kali's first and the switch's after. PC1 requests
   Kali's.

4. **Defense** (dnsmasq **still running**):
   ```
   SW1(config)# ip dhcp snooping
   SW1(config)# ip dhcp snooping vlan 10
   SW1(config)# no ip dhcp snooping information option
   SW1(config)# interface Gi0/1
   SW1(config-if)# ip dhcp snooping limit rate 10
   ```
   **Why:** with snooping, user ports are "untrusted" and cannot act as a DHCP
   server. The legitimate server is the switch itself, so no port needs to be marked trusted.
   `limit rate` throttles DHCP floods.

5. **Repeat 5 times** the `clear ip` / `ip dhcp` / `show ip`.

   What you should see (`evidence/dhcp_spoofing/05_lease_recovered.txt`): `DORA IP 10.0.10.11/24 GW 10.0.10.1`, 5 of 5.

6. **Restore.** `Ctrl+C` on dnsmasq; `no ip dhcp snooping vlan 10`, `no ip dhcp snooping`,
   `ip dhcp snooping information option`, and on Gi0/1 `no ip dhcp snooping limit rate`.

**Result:** without defense, 5 of 5 fake leases (with the legitimate server on); with snooping, 0 of 5.

Lessons learned. The switch was expected to be seen "dropping Kali's offers", but its
drop counter stayed at **0**: with snooping, the switch did not even pass the DISCOVER to Kali (client
messages are not forwarded to untrusted ports). To test the other half 5 **unsolicited** offers were sent with Scapy
(`evidence/dhcp_spoofing/07_unsolicited_offer_test.txt`): without snooping all 5 reached PC1; with snooping,
**5 dropped** and the log `DHCP_SNOOPING_UNTRUSTED_PORT ... DHCPOFFER, MAC sa: 0050.5600.1066`.

---

## Part 9 — Attack 3: VLAN hopping (switch spoofing) + nonegotiate

What it is for. Demonstrate that a user can hop into a VLAN that is not theirs (the
server VLAN) by posing as a switch, and that pinning the port in access mode prevents it.

**The idea.** Gi0/1 is in `dynamic auto`: if the other end asks to form a trunk (DTP), it accepts. Kali asks for it
with yersinia. A trunk carries **all** VLANs, so Kali can speak on VLAN 20 by tagging its frames.

**Steps**

1. **Before** (the configuration that makes it possible and the policy that forbids it):
   `SW1# show interfaces Gi0/1 switchport` (`dynamic auto`, `Negotiation of Trunking: On`),
   `SW1# show interfaces trunk` (empty), `kali$ ping -c3 10.0.20.11` (**Packet filtered**), and
   `SW1# show ip access-lists POLITICA_VLAN10` (note the `deny` counter).
   **Why:** document ports, trunk, and native VLAN, and demonstrate that there was **no** access before.

2. **Attack:** in a Kali terminal, `sudo yersinia dtp -attack 1 -interface eth0` (leave it running; it
   stops when a key is pressed).
   Why `-attack 1`: it is "enabling trunking": it sends DTP frames requesting a trunk.

3. **Wait for STP.** Repeat `SW1# show interfaces trunk` until, in the last section
   (`Vlans in spanning tree forwarding state`), `20` appears.
   **Why:** see "Lessons learned" in this part. The trunk appears in ~5 s, but VLAN 20 takes ~50 s to be able to pass traffic.

4. **Enter VLAN 20 and test** (GNS3: capture on Kali's cable, filter `icmp`):
   ```bash
   sudo ip link add link eth0 name eth0.20 type vlan id 20
   sudo ip addr add 10.0.20.66/24 dev eth0.20 && sudo ip link set eth0.20 up
   ping -c5 10.0.20.11
   ```
   Then `SW1# show mac address-table vlan 20` and again `show ip access-lists POLITICA_VLAN10`.

   What you should see (`evidence/vlan_hopping/04_vlan20_access.txt`, `evidence/vlan_hopping/vlanhop_access.pcapng`):
   ```
   show interfaces trunk   Gi0/1  auto  802.1q  trunking  1     ← trunk formed
   ping 10.0.20.11         5 received, ttl=64                    ← access!
   mac address-table vl 20 0050.5600.1066  DYNAMIC  Gi0/1        ← Kali "lives" in VLAN 20
   ACL deny                the counter did NOT change             ← did not go through the gateway
   ```
   Why this proves the hop (and a tagged capture alone does not): the ping **replies**, Kali's MAC is in
   VLAN 20, and the gateway never noticed. **TTL 64** (not 63) confirms there was no router in between.

5. **Defense** (yersinia still attacking):
   ```
   SW1(config)# interface Gi0/1
   SW1(config-if)# switchport mode access
   SW1(config-if)# switchport access vlan 10
   SW1(config-if)# switchport nonegotiate
   ```
   **Why:** `mode access` pins the port so it is never a trunk; `nonegotiate` turns off DTP. A PC never
   needs to negotiate trunks, so there is no cost.

6. **Repeat.** Wait ~40 s: `show interfaces trunk` → empty; `kali$ ping -c5 10.0.20.11` → **0 received**;
   `kali$ ping -c3 10.0.10.1` → replies (Kali returns to its VLAN).

7. **Restore.** On Kali, close yersinia (key) and `sudo ip link delete eth0.20`. On the switch:
   `no switchport nonegotiate`, `switchport mode dynamic auto`, and `shutdown` / `no shutdown` on Gi0/1.

**Result:** without defense, trunk 3 of 3 and **15/15** pings to VLAN 20; with defense, 0 of 3 and **0/15**.

Lessons learned.
- On the first attempt the trunk formed in 7 s but the ping gave **0/5**: `forwarding state ... none`. STP
  makes a new trunk pass through the *listening* and *learning* states before forwarding. `portfast` only
  speeds up access ports. The attacker has to wait (`evidence/vlan_hopping/first_stp_attempt/`).
- When automated, yersinia closed on its own: it interprets the end of its input as "key pressed". In a
  normal terminal this does not happen.
- While the trunk lasts, Kali's **untagged** traffic falls into the native VLAN (1), not VLAN 10.

---

## Part 10 — Extension: MAC flooding

What it is for. Confirm with data why this attack is **not** demonstrable on the virtual switch.

**The idea.** `macof` invents thousands of MACs per second to fill the switch table. On a physical switch, once
full, it starts flooding traffic out all ports and the attacker can eavesdrop.

`SW1# show mac address-table count` → `kali$ sudo timeout 15 macof -i eth0` → `show mac address-table count`
→ `clear mac address-table dynamic`.

Result (`evidence/extensions/mac_flooding_cam_measurement.txt`): 396,906 frames sent; the switch learned
**8,464** MACs, **0.01%** of its capacity of 78,394,504. The table does not fill: there is no flooding, so the
attack is not demonstrable here. It is exactly the caution that a virtual switch should not be assumed to behave
like hardware.

---

## Part 11 — Restore, save, and common problems

Restore between experiments.
- Preferred: the `no ...` commands of each defense (in the `defense.md` files), and `clear arp-cache` on the switch.
- Alternative: `configure replace nvram:startup-config force`, which is exact but very slow in IOSv (up to 7 min).
- Verify: `show archive config differences nvram:startup-config system:running-config` should come out (almost) empty.

**Never** do `copy running-config startup-config` with a defense applied: you would lose the baseline.

Export the project: stop the nodes (■) → File → Export portable project → without images.

| Real problem | Cause | Solution |
|---|---|---|
| `Translating "..."` on the switch | you typed something IOS took as a host name | `Ctrl+Shift+6`; use `enable` first |
| `ip dhcp` → `Can't find dhcp server` | the switch's offer arrives late | repeat `ip dhcp` |
| The first 1–2 pings are lost | ARP resolution on the emulated switch | normal; count the following ones |
| Trunk formed but ping 0/5 | STP not yet forwarding VLAN 20 | wait to see `20` in *forwarding state* |
| `arpspoof` does not poison PC1 | VPCS does not replace ARP entries | use `arp_mitm.py` + `clear arp` |
| Windows slow, GNS3 crashes | memory exhausted (16 GB) | close Chrome; Kali at 1.5 GB |
| The Cloud does not show VMnet1 | permissions | open GNS3 as administrator; [x] *Show special Ethernet interfaces* |
| `Rollback aborted after 5 passes` | vty `login` line in IOSv | harmless; verify with `show archive config differences` |

---

Where to find each thing: results per attack in `scenarios/<attack>/results.md`, the comparison across the three attacks in the report
(`docs/1_report.md`), raw evidence in `evidence/<attack>/`, and the scripts that automated the run in `code/`.
