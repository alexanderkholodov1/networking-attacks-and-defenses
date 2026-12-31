# Decisions

What was chosen, instead of what, and why. The last column says what supports each decision.

## Platform

The attacks depend on how the switch really behaves, so it had to run the real Cisco software and be tested before trusting it.

| Chosen | Instead of | Why | Support |
|---|---|---|---|
| **GNS3** | Cisco Packet Tracer | It runs the operating system of the switch; Packet Tracer only simulates it, and was used to design the topology | [Setup](../lab/installation/switch/gns3_and_switch_setup.md) |
| **Switch emulated in software** | The GNS3 virtual machine, the usual option | That machine needs nested virtualization, which VMware does not offer while WSL2 is active. Turning WSL2 off would affect the rest of the computer | [Setup](../lab/installation/switch/gns3_and_switch_setup.md) |
| **A slower switch** | Hardware acceleration | It is the cost of the previous decision. The delays were measured without attacks, so they are not taken for an effect of them | [Validation](../lab/switch_validation.md) |
| **Cisco IOSvL2 15.2** | Another image or a generic switch | One image has everything: VLANs, trunks, routing, access lists, DHCP and the three defenses | [Validation](../lab/switch_validation.md) |
| **Validate before attacking** | Assuming that it behaves like hardware | It confirmed which attacks were possible before running any | [Validation](../lab/switch_validation.md) |

## Hosts

The attacker needs a complete system with its tools. The victim and the server only exchange traffic, so they can be light.

| Chosen | Instead of | Why | Support |
|---|---|---|---|
| **VPCS** for the victim and the server | Full virtual machines | They only need to generate and receive traffic, without competing for memory with the switch | [Topology](../lab/topology.md) |
| **VMware Workstation Pro** for the attacker | VirtualBox | It works alongside WSL2, includes an isolated network and allows running commands inside the machine from a script. It is free for personal use | [`code/kali.py`](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/blob/main/code/kali.py) |
| **Kali Linux**, official image | Another distribution installed from scratch | It is ready for VMware, and all the tools install from its repositories | [Tutorial](2_reproducible_tutorial.md), Part 2 |
| **Kali outside GNS3**, connected to the switch | Kali as a GNS3 node | It keeps running in VMware. The VLAN tags were first verified to cross the Windows network, so a failure could not be blamed on it | [Capture](../evidence/vlan_hopping/tag_test.pcapng) |

## Isolation

Nothing should leave the lab, and nothing external should enter it and alter the results.

| Chosen | Instead of | Why | Support |
|---|---|---|---|
| **Host-only network** | A network with Internet access | The attacks cannot reach a real device | [Topology](../lab/topology.md) |
| **VMware's DHCP server turned off** | Its default configuration | A third DHCP server would make the second attack impossible to interpret | [Tutorial](2_reproducible_tutorial.md), Part 1 |
| **Windows without an address in that network** | Its default configuration | Windows would send its own packets into the lab | [Tutorial](2_reproducible_tutorial.md), Part 1 |
| **Kali's Internet adapter disconnected** during the experiments | Leaving it connected | It was only needed to install tools | [Report](1_report.md#network) |

## Topology

The network was designed so that a successful attack cannot be confused with normal traffic.

| Chosen | Instead of | Why | Support |
|---|---|---|---|
| **The switch as gateway and DHCP server** | Separate devices | They are the two services that the first attacks impersonate | [Topology](../lab/topology.md) |
| **The server in another VLAN** | One VLAN for all | It gives VLAN hopping a concrete destination | [Topology](../lab/topology.md) |
| **An access list that blocks Kali** toward the server | No policy | Without it, Kali would arrive by normal routing and the VLAN hop would be a false positive | [Topology](../lab/topology.md) |
| **DHCP ranges that do not overlap** | Shared ranges | The victim's address tells which server won | [Topology](../lab/topology.md) |
| **Kali's port in `dynamic auto`** | Access mode from the start | It is the default mode of the image, and the bad practice to demonstrate | [Topology](../lab/topology.md) |

## Scope

Five attacks were considered. Three were taken through the full cycle, and the other two were documented as extensions.

| Chosen | Instead of | Why | Support |
|---|---|---|---|
| **Three attacks with a verified defense** | Five at the same depth | Each one goes through the full cycle, from the attack to the restoration | [Methodology](1_report.md#methodology) |
| **VLAN hopping through DTP** as the third | MAC flooding | It was chosen for what the image was expected to support, and the validation confirmed it: the MAC table has 78 million entries and does not fill | [MAC flooding](../scenarios/extensions/mac_flooding.md) |
| **Double tagging as an extension** | A main attack | It needs two switches, and it only works in one direction, so it cannot show access to the other VLAN | [Double tagging](../scenarios/extensions/double_tagging.md) |

## Tools

Existing tools were preferred. Custom code was written when they were not enough.

| Chosen | Instead of | Why | Support |
|---|---|---|---|
| **Scapy** for ARP | `arpspoof` | `arpspoof` was tried first and could not deceive the victim, which needs more frequent replies | [Diagnosis](../evidence/arp_spoofing/arpspoof_attempt/vpcs_diagnosis.txt) |
| **dnsmasq** for DHCP | Scapy | The victim has to complete the exchange, and that takes a real server. Scapy was used only for the unsolicited offers | [Log](../evidence/dhcp_spoofing/02_dnsmasq_log.txt), [test](../evidence/dhcp_spoofing/07_unsolicited_offer_test.txt) |
| **yersinia** for DTP | Scapy | It already implements this Cisco protocol, and it formed the trunk in every attempt | [Trunk](../evidence/vlan_hopping/03_trunk_formed.txt) |
| **Captures and switch tables** | Only one of them | The capture shows the traffic and the table shows the state; each result needs both | [Evidence](../evidence/README.md) |
| **Python automation** | Running everything by hand | Every experiment is repeated in the same way, and its evidence is saved without copying errors | [Code](../code/README.md) |

## Methodology

The results of the three attacks have to be comparable and repeatable.

| Chosen | Instead of | Why | Support |
|---|---|---|---|
| **The same six steps for every attack** | A procedure for each one | The three results can be compared | [Methodology](1_report.md#methodology) |
| **Defense applied with the attack running** | Stopping the attack first | It proves that the defense stops an active attack | [Methodology](1_report.md#methodology) |
| **3 to 5 attempts per phase** | One attempt | It shows that the effect repeats | [Results](1_report.md#results) |
| **Restoring the network between experiments** | Chaining them | One experiment does not affect the next | Step 6 of each result |
| **Proving the access** to the other VLAN | Showing a tagged frame | A tagged frame proves that it was sent, not that it arrived | [VLAN hopping](../scenarios/vlan_hopping/results.md) |

## Defenses

Each defense closes the attack at the user's port, without lists to maintain by hand.

| Chosen | Instead of | Why | Support |
|---|---|---|---|
| **DAI over the DHCP snooping leases** | A static list of addresses | The table fills itself. The static list is documented as a backup | [Defense](../scenarios/arp_spoofing/defense.md) |
| **DHCP snooping without trusted ports** | Trusting some port | The legitimate server is the switch itself, so no port should offer addresses | [Defense](../scenarios/dhcp_spoofing/defense.md) |
| **Access mode and DTP off** | Only access mode | Access mode prevents the trunk; turning DTP off also stops the negotiation | [Defense](../scenarios/vlan_hopping/defense.md) |
