# MAC flooding

An attempt to fill the MAC table of the switch so that it sends traffic to every port. It was tested, and **it is not possible on this
image**: the table has 78,394,504 entries and the attack filled about 0.01%.

## How it works

The switch stores the MAC address of each device to send its traffic only to the right port. `macof` generates thousands of frames with random
addresses. If the table fills, a physical switch can no longer learn, and floods the traffic of unknown addresses to the whole VLAN, where the
attacker receives it.

## Result

Two conditions prove the attack. The table has to reach its limit, and traffic for an address that was already known has to
start reaching the attacker. Broadcast or traffic to unknown addresses proves nothing, because it is always flooded.

| Measurement (2026-11-28) | Value |
|---|---|
| Capacity of the MAC table | **78,394,504** entries |
| Frames sent by `macof` in 15 s | **396,906** |
| Entries learned in VLAN 10 (2 readings) | **7,996 → 8,464** |
| Occupancy | **≈ 0.01%** |
| CPU of the switch (1 min / 5 min) | 34% / 41% |

The first condition was not met, so the second was not measured: with free entries, the switch has no reason to flood. The emulated switch
learned only about 2% of the addresses sent, and its table is thousands of times larger than that of a physical access switch. This agrees
with the [validation of the platform](../../lab/switch_validation.md).

Evidence: [`mac_flooding_cam_measurement.txt`](../../evidence/extensions/mac_flooding_cam_measurement.txt). Steps to repeat it:
[tutorial](../../docs/2_reproducible_tutorial.md), Part 10.

## Defense

**Port security** limits how many addresses a port can use. It exists in this image but was not tested.

```
SW1(config)# interface GigabitEthernet0/1
 switchport mode access
 switchport port-security
 switchport port-security maximum 2
 switchport port-security violation shutdown
 switchport port-security mac-address sticky
```

- `maximum 2`: at most two addresses on the port.
- `violation shutdown`: if they are exceeded, the switch shuts the port. It is recovered with `shutdown` and `no shutdown`.
- `mac-address sticky`: remembers the addresses it learned.

It is verified with `show port-security interface Gi0/1` and `show port-security address`. It could be tested without the attack, by connecting
more addresses than allowed.
