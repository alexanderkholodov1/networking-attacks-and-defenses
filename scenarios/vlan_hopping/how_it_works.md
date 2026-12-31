# VLAN hopping: how it works

A trunk is a link that carries several VLANs, with a tag (802.1Q) that tells them apart. It normally joins two switches. With DTP, a Cisco
protocol, two ports can negotiate it automatically, and a port in `dynamic auto` accepts if the other side asks. An attacker that speaks DTP
passes for a switch, turns its user port into a trunk and reaches every VLAN.

The commands to run it are in [commands](commands.md), and what happened in [results](results.md).

## Condition: an access list on the gateway

The switch also routes between VLANs, so without a policy Kali would reach the server without attacking anything. The access list
`POLITICA_VLAN10` allows only the addresses of legitimate users. Kali's ping fails before the attack, and if it works afterwards, it is because
it entered the VLAN without going through the gateway.

## Attack

1. **Negotiate the trunk.** `yersinia dtp -attack 1` sends the DTP messages that request it. The port uses 802.1Q, the standard that Linux
   understands.
2. **Enter the VLAN.** `modprobe 8021q` lets Linux work with tags, and the interface `eth0.20` tags its traffic as VLAN 20.
3. **Take an address** of that network, `10.0.20.66`. Kali is now one more device in the server's VLAN, without authorization.

While the trunk is active, Kali's untagged traffic falls into VLAN 1, the native one, and its original address stops working.

## How it is verified

| Where | What it shows |
|---|---|
| Ping from Kali to SRV20 | The server answers: Kali does not only see the VLAN, it acts inside it |
| `show mac address-table vlan 20` | Kali's MAC, learned in the server's VLAN |
| Counter of the access list | It does not increase: the traffic did not go through the gateway |
| Capture on Kali's cable | The packets carry the tag of VLAN 20 |

## Defense

- **`switchport mode access`** fixes the port in access mode, whatever the other side asks. This alone already prevents the attack.
- **`switchport access vlan 10`** keeps it in its VLAN.
- **`switchport nonegotiate`** turns DTP off, so there is nothing to negotiate with. Both were applied together, and their effects were not
  measured separately.

`show interfaces trunk` stays empty while the attack is repeated, which proves that the defense works.

## Difference from double tagging

This attack forms a real trunk and works in both directions. [Double tagging](../extensions/double_tagging.md) uses the native VLAN, forms no
trunk and works in one direction only.
