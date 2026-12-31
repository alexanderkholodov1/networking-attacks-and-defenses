# Phase 0 — Validating the switch image

- **Image evaluated:** `vios_l2-adventerprisek9-m.ssa.high_iron_20200929.qcow2`
- **IOS version:** 15.2 (`vios_l2`, build `20200924`)
- **Run on:** 2026-11-28; raw output in [`evidence/phase0/`](../evidence/phase0/README.md)
- **Environment:** GNS3 in local-server mode, QEMU in software (see `lab/installation/switch/gns3_and_switch_setup.md`).

> **Why this phase comes first.** A virtual switch does *not* behave exactly like physical
> hardware. Before running any attack, it was confirmed, on the image actually available, which
> features exist and which are limited.

**Result:** 13 features checked, 11 **OK** and 2 **LIM**. All the defenses the project needs are present. The MAC table is too
large to exhaust, which confirms the choice of VLAN hopping by switch spoofing over MAC flooding as the third attack (§3).

## How to read the checklist

Each row is one test: the command, the expected result and what the console printed (**Observed**).

- `OK`: present and behaves as expected.
- `LIM`: present but with limitations (noted).
- `NO`: the feature is not in this image (no row ended here).

To repeat it: `docs/2_reproducible_tutorial.md`, Part 6.

---

## 1. Feature checklist

| # | Feature | Verification command | Expected result | Status | Observed |
|---|---|---|---|---|---|
| 1 | Image version | `show version` | `vios_l2 ... 15.2(20200924)` | **OK** | `vios_l2 Software (vios_l2-ADVENTERPRISEK9-M), Experimental Version 15.2(20200924:215240)` |
| 2 | VLANs and ports | `show vlan brief` | VLAN 10, 20, 99 created; Gi0/0–Gi0/1 in VLAN 10, Gi0/2 in VLAN 20 | **OK** | `10 USUARIOS Gi0/0, Gi0/1` · `20 SERVIDORES Gi0/2` · `99 NATIVA_NOUSO` |
| 3 | `switchport mode access` | `show interfaces Gi0/0 switchport` | `Administrative Mode: static access` | **OK** | `Administrative Mode: static access` |
| 4 | 802.1Q encapsulation | `show interfaces Gi0/1 switchport` | `Administrative Trunking Encapsulation: dot1q` | **OK** | `dot1q`. Also: `Administrative Native VLAN tagging: enabled` (reported setting; its effect on traffic was not verified) |
| 5 | **DTP** (negotiation) | `show interfaces Gi0/1 switchport` | `Administrative Mode: dynamic auto`, `Negotiation of Trunking: On` | **OK** | `dynamic auto` / `static access` / `Negotiation of Trunking: On`; the switch emits DTP (seen in `evidence/vlan_hopping/tag_test.pcapng`) |
| 6 | `ip routing` + SVI | `show ip route connected` | connected routes `10.0.10.0/24` (Vlan10) and `10.0.20.0/24` (Vlan20) | **OK** | `C 10.0.10.0/24 ... Vlan10`, `C 10.0.20.0/24 ... Vlan20` (routing active by default; `ip routing` is not shown) |
| 7 | **ACL on SVI** | `show ip access-lists POLITICA_VLAN10` after Kali `ping` to `10.0.20.11` | the `deny` line counter increments; Kali's ping fails and PC1's works | **OK** | Kali: `From 10.0.10.1 ... Packet filtered` ×3; `20 deny ip any 10.0.20.0 0.0.0.255 (6 matches)`; PC1 replies |
| 8 | Internal DHCP server | `show ip dhcp binding` after `ip dhcp` on PC1 | binding for `10.0.10.11` | **LIM** | Works (`DORA IP 10.0.10.11/24 GW 10.0.10.1`), but the **first** `ip dhcp` failed (`DDDO ... Can't find dhcp server`): the offer arrives late because of the ping check on the emulated switch. The 2nd attempt works. |
| 9 | **DHCP snooping** | `ip dhcp snooping` + `ip dhcp snooping vlan 10` + `show ip dhcp snooping` | snooping active on VLAN 10; *untrusted* ports | **OK** | `DHCP snooping is operational on following VLANs: 10`; no trusted ports |
| 10 | Snooping binding | `show ip dhcp snooping binding` after renewing PC1 | PC1's lease appears on Gi0/0 | **OK** | `00:50:79:66:68:00 10.0.10.11 ... dhcp-snooping 10 GigabitEthernet0/0` → DAI uses the primary path; the backup ARP ACL was not needed |
| 11 | **Dynamic ARP Inspection** | `ip arp inspection vlan 10` + `show ip arp inspection vlan 10` | DAI active on VLAN 10 | **OK** | `10 Enabled Active` |
| 12 | **port-security** | `show port-security` | the command exists (feature available) | **OK** | Empty table; `Max Addresses limit in System: 4096` |
| 13 | MAC table size | `show mac address-table count` | shows the total and available space | **LIM** | `Total Mac Address Space Available: 78394504` — ~78 million (a physical access switch has thousands): exhausting the CAM with `macof` is not realistic on this image |

> Rows 9–11 are **undone** when finished (the baseline carries neither snooping nor DAI). The cleanest
> way: `configure replace nvram:startup-config force`.
>
> The **real CAM exhaustion** test (`macof`) is not performed here: it is the MAC flooding
> extension (`scenarios/extensions/mac_flooding.md`, `docs/2_reproducible_tutorial.md` Part 10).

---

## 2. Expected risks and what happened

Before the test, three features were expected to be fragile on this image family.

| Risk | What happened |
|---|---|
| **MAC table exhaustion.** An emulated switch may not reproduce the size or dynamics of a physical MAC table | Confirmed: 78,394,504 entries available (row 13). Later, `macof` filled ≈0.01% of them (`scenarios/extensions/mac_flooding.md`) |
| **DHCP snooping binding** may not populate when the DHCP server is the switch itself | Did not happen: PC1's lease was registered (row 10) |
| **DAI** may misbehave; a static ARP ACL was ready as a fallback (`scenarios/arp_spoofing/defense.md`) | Did not happen: DAI was active (row 11) and the fallback was not needed |

---

## 3. Choosing the third attack

**Fixed (core):**
1. **ARP spoofing / MITM** → defense **DAI** (backed by DHCP snooping or, as fallback, an ARP ACL).
2. **DHCP spoofing** → defense **DHCP snooping** with untrusted ports.

**Third attack = VLAN hopping via _switch spoofing_** (defense: `switchport mode access` +
`switchport nonegotiate`).

**Reason.** The choice was made while planning, from what this image family was expected to support, and this phase confirmed
it. Of the two candidates, the third should be the **best supported by the
image**:

- **MAC flooding** depends entirely on filling the MAC table, and row 13 shows that is not realistic here.
- **Switch spoofing** depends on **DTP** (row 5), which works on this image, and its defense (`nonegotiate`) is easy to
  verify. With the row-7 policy (Kali cannot reach VLAN 20 routed), the scenario produces **concrete access** to another
  VLAN that is only possible by hopping at Layer 2.

The two remaining attacks are documented as extensions in `scenarios/extensions/`: **MAC flooding** (attempted and measured)
and **double tagging** (analyzed, not executed: it needs a second switch).

---

## 4. Additional platform check

Kali's 802.1Q frames cross VMnet1 + Npcap with their tag intact (`evidence/vlan_hopping/tag_test.pcapng`, VLAN ID 20). Without
this, the third attack would have failed because of Windows and not because of the switch.
