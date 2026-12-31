# DHCP spoofing: defense

**DHCP snooping** separates trusted ports from untrusted ones. Through an untrusted port only client messages can enter; if a server message
arrives, such as an offer from Kali, the switch drops it before it reaches the victim.

Here no port is trusted: the legitimate DHCP server is the switch itself, and its answers do not enter through any port.

## Configuration

```
SW1# configure terminal

ip dhcp snooping
ip dhcp snooping vlan 10
no ip dhcp snooping information option

! If there were an uplink toward an external DHCP server, that port would be 'trust'.
! Here the server is the switch itself, and the host ports stay
! 'untrust' by default -> which is the intended state.

! (Good practice) limit the DHCP rate on the user port:
interface GigabitEthernet0/1
 ip dhcp snooping limit rate 10
 exit

end
```

Verification:

```
SW1# show ip dhcp snooping
```

DHCP snooping should be active on VLAN 10, without trusted ports, and Gi0/1 should show its limit of 10 packets per second. Ports that are
not listed are untrusted.

## Side effects

None was observed. Two details matter when applying it:

- **Rate limit.** If a device sends more than 10 DHCP packets per second, the switch shuts its port (`err-disabled`). It is recovered with
  `shutdown` and `no shutdown`.
- **Option 82.** It is disabled because, if the switch inserted it, legitimate requests could be rejected.

## Undo

`configure replace nvram:startup-config force` restores the base configuration. By hand:

```
SW1# configure terminal
interface GigabitEthernet0/1
 no ip dhcp snooping limit rate
 exit
no ip dhcp snooping vlan 10
no ip dhcp snooping
ip dhcp snooping information option
end
```
