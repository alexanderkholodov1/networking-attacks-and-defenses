# Baseline verification

Run **before each attack** (step 1 of the protocol: "functional initial
state") and **after restoring** (step 6). If anything here does not come up OK, the attack is not
started: the measurement would not be clean.

> Tip: on the switch, run `terminal length 0` first so long outputs are not
> broken up with `--More--`.

## 1. Switch state

```
SW1# show vlan brief
```
Expected: VLAN 10 (USUARIOS) with Gi0/0 and Gi0/1; VLAN 20 (SERVIDORES) with Gi0/2.

```
SW1# show ip interface brief | include Vlan
```
Expected: `Vlan10 10.0.10.1 ... up up`, `Vlan20 10.0.20.1 ... up up`.

```
SW1# show interfaces trunk
```
Expected at baseline: **no active trunks** (empty output). Gi0/1 is in `dynamic auto` but
nobody is negotiating yet. If a trunk appears here without having launched the attack, there is a problem.

```
SW1# show ip dhcp binding
```
Expected: one binding for PC1 (`10.0.10.11`) once PC1 has run `ip dhcp`.

```
SW1# show ip access-lists POLITICA_VLAN10
```
Expected: the 3 policy lines (permit `.0/26`→VLAN 20, deny rest→VLAN 20, permit any).

## 2. Legitimate connectivity and policy (the test repeated after each defense)

```
PC1> ping 10.0.10.1        # gateway of its VLAN       -> OK
PC1> ping 10.0.20.11       # server in another VLAN    -> OK (routed by the SVI; PC1 is authorized)
SRV20> ping 10.0.10.11     # return                    -> OK
```
```bash
kali$ ping -c2 10.0.10.1   # gateway                  -> OK
kali$ ping -c2 10.0.20.11  # VLAN 20 server            -> FAILS (the ACL blocks .66)
```

This connectivity is the **reference**. After applying each defense it is repeated and must stay the same:
a defense that breaks legitimate traffic is useless. Kali's failed ping to VLAN 20 is the
**starting condition** of VLAN hopping (without it, the VLAN hop would prove nothing).

## 3. Reference tables (to compare against the "under attack" state)

```
SW1# show mac address-table dynamic
SW1# show ip arp
PC1> show arp            # VPCS: PC1 ARP table (IP -> MAC)
PC1> show ip             # VPCS: IP, gateway, DNS, DHCP SERVER, MAC
```
Save these outputs: they are the "before" against which each attack's effect is compared.

---

## Restoring the baseline between experiments

1. **Kali:** stop every attack tool (`Ctrl+C` in each terminal; just in case
   `sudo pkill -f arp_mitm.py; sudo killall dnsmasq yersinia`), turn off IP forwarding, and delete the VLAN subinterface if
   it exists:
   ```bash
   echo 0 | sudo tee /proc/sys/net/ipv4/ip_forward
   sudo ip link delete eth0.20 2>/dev/null
   ```
2. **Switch:** return exactly to the configuration saved as the baseline:
   ```
   SW1# configure replace nvram:startup-config force
   ```
   (requires having run `copy running-config startup-config` with the baseline already loaded, and **not**
   saving again after applying a defense). If `configure replace` is not
   available, use the "Undo the defense" block in each `defense.md`.
   Afterwards, `SW1# clear arp-cache` (the configuration is restored, but the ARP cache is not: after
   the ARP attack a poisoned entry could remain).
   If any port was left in `err-disabled`: `interface Gi0/X` → `shutdown` → `no shutdown`.
3. **PC1:** renew the IP and flush ARP:
   ```
   PC1> clear ip
   PC1> ip dhcp
   PC1> clear arp
   ```
4. Re-run sections 1 and 2 of this document: if everything comes up as expected, the baseline is
   restored and the next attack can begin.
