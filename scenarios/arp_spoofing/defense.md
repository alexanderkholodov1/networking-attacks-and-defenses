# ARP spoofing: defense

**Dynamic ARP Inspection (DAI)** compares every ARP packet that enters through an untrusted port with the known IP and MAC pairs, and drops
the ones that do not match. Trusted ports and the switch's own ARP are not inspected.

The known pairs can come from two sources:

- **The leases registered by DHCP snooping.** The table fills itself. This is the option used.
- **A static list (ARP ACL).** It is written by hand, and was prepared in case the leases were not registered, since the DHCP server is the
  switch itself. It was not needed.

## Configuration

```
SW1# configure terminal

! 1) DHCP snooping active on VLAN 10
ip dhcp snooping
ip dhcp snooping vlan 10
no ip dhcp snooping information option

! 2) Trusted ports: none. The DHCP server is the switch itself,
!    and the three host ports (Gi0/0, Gi0/1, Gi0/2) stay UNtrusted
!    (default value).

! 3) DAI on VLAN 10
ip arp inspection vlan 10

end
```

A lease is registered only if it is assigned **with DHCP snooping already active**, so PC1 has to renew it:

```
PC1> clear ip
PC1> ip dhcp
```

Verification:

```
SW1# show ip dhcp snooping binding        ! should list 10.0.10.11 / PC1's MAC / Gi0/0
SW1# show ip arp inspection vlan 10       ! DAI = Enabled / Active on VLAN 10
```

## Backup: static list

It needs the real MAC of PC1 and of the gateway:

```
SW1# show interfaces Vlan10 | include bia     ! -> gateway (SVI) MAC
SW1# show ip arp 10.0.10.11                   ! -> real MAC of PC1
```

```
SW1# configure terminal

arp access-list DAI-VLAN10
 permit ip host 10.0.10.1  mac host <MAC-GATEWAY-SVI>
 permit ip host 10.0.10.11 mac host <MAC-PC1>
 exit

ip arp inspection vlan 10
ip arp inspection filter DAI-VLAN10 vlan 10 static

end
```

Each line gives the only MAC that can claim that address, so Kali's forged ARP does not match and is dropped. The word `static` makes the
switch drop what is not in the list without consulting the leases.

Verification:

```
SW1# show ip arp inspection vlan 10
SW1# show ip arp inspection statistics vlan 10   ! 'Dropped'/'ACL Drops' rises when Kali poisons
```

## Side effects

- **Devices with a static IP lose the network.** They have no registered lease, so DAI drops their legitimate ARP too, as happened to Kali.
  In a real network each one needs a static binding (`ip source binding`) or an entry in the list. It is the main cost of DAI.
- **A fast sender loses its port.** Above 15 ARP packets per second, DAI shuts the port by default (`err-disabled`), and it is recovered with
  `shutdown` and `no shutdown`. `arp_mitm.py` sends about 9 per second, but a burst crossed the limit in the main run: see
  [Two stages of DAI](results.md#two-stages-of-dai).
- **The static list needs maintenance.** It has to be updated if a device changes its address or its MAC.

## Undo

`configure replace nvram:startup-config force` restores the base configuration. By hand:

```
SW1# configure terminal
no ip arp inspection filter DAI-VLAN10 vlan 10 static
no arp access-list DAI-VLAN10
no ip arp inspection vlan 10
no ip dhcp snooping vlan 10
no ip dhcp snooping
ip dhcp snooping information option
end
```
