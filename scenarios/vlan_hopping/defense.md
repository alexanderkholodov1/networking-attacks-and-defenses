# VLAN hopping: defense

**Access mode without DTP.** The attack depends on a user port that accepts negotiating a trunk. The defense fixes the port in access mode and
turns the negotiation off: without negotiation there is no trunk, and without a trunk there is no VLAN hop.

## Configuration

```
SW1# configure terminal

interface GigabitEthernet0/1
 switchport mode access          ! force access: never a trunk
 switchport access vlan 10       ! confined to VLAN 10
 switchport nonegotiate          ! turns off DTP: neither sends nor processes negotiation
 exit

! Additional good practice on ALL user ports:
interface range GigabitEthernet0/0 , GigabitEthernet0/2
 switchport nonegotiate
 exit

end
```

- `switchport mode access` keeps the port out of any trunk, and frames tagged with another VLAN are discarded.
- `switchport nonegotiate` turns DTP off: the switch neither sends nor interprets its messages.

Verification:

```
SW1# show interfaces GigabitEthernet0/1 switchport
```

It should show `Administrative Mode: static access`, `Operational Mode: static access` and `Negotiation of Trunking: Off`.

```
SW1# show interfaces trunk
```

It should be empty, even while Kali repeats the attack.

## Side effects

None was observed: PC1 and Kali keep working in their VLAN, and PC1 still reaches the server through the gateway. On a link between switches,
`nonegotiate` requires configuring the trunk by hand at both ends.

## Undo

`configure replace nvram:startup-config force` restores the base configuration. By hand:

```
SW1# configure terminal
interface GigabitEthernet0/1
 no switchport nonegotiate
 switchport mode dynamic auto
 exit
interface range GigabitEthernet0/0 , GigabitEthernet0/2
 no switchport nonegotiate
 exit
end
```
