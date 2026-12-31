# What if…?

How the results would change if the lab, the attack or the defense were different. When something was not measured, it is stated.

## The lab

**What if the access list of the gateway is removed?**
Kali reaches the server by normal routing, without attacking anything, and VLAN hopping proves nothing.
[VLAN hopping](../scenarios/vlan_hopping/results.md).

**What if VMware's DHCP server is left on?**
Three servers compete in the second attack, and there is no way to tell who won or why. [Tutorial](2_reproducible_tutorial.md), Part 1.

**What if Windows keeps an address in the lab network?**
The computer sends its own traffic into the lab and contaminates the captures and the tables. [Tutorial](2_reproducible_tutorial.md), Part 1.

**What if the Windows network removed the VLAN tags?**
VLAN hopping would fail because of Windows, not the switch. That is why it was tested first: the tags arrive intact.
[Capture](../evidence/vlan_hopping/tag_test.pcapng).

**What if the network is not restored between experiments?**
A defense left active would make the next attack fail, and its result would be invalid. [Baseline check](../lab/baseline_check.md).

## ARP spoofing

**What if Kali does not forward the traffic it intercepts?**
The victim loses its connection. The attack stops being silent and becomes an obvious outage.
[How it works](../scenarios/arp_spoofing/how_it_works.md).

**What if the victim were a real computer?**
Not measured. A full operating system accepts unsolicited replies, so the attack would probably be easier, even with `arpspoof`.
[Limits](1_report.md#limits).

**What if a device has a static IP and DAI is enabled?**
DAI drops its legitimate ARP too, and the device loses the network, as happened to Kali. It has to be registered first, with a static binding
or an ARP list. [Defense](../scenarios/arp_spoofing/defense.md).

**What if DAI is enabled without DHCP snooping?**
It has nothing to compare against and drops the ARP of every untrusted port, unless a static list is configured.
[Defense](../scenarios/arp_spoofing/defense.md).

**What if the tables were already poisoned when DAI is enabled?**
DAI prevents new poisonings but does not erase existing ones, so the ARP table of the switch has to be cleared.
[Results](../scenarios/arp_spoofing/results.md).

**What if the attack is too fast?**
Above 15 ARP packets per second, DAI shuts the port by default. For the attacker it is worse than being filtered: they lose the connection.
It probably happened in the main run. [Two stages of DAI](../scenarios/arp_spoofing/results.md#two-stages-of-dai).

## DHCP spoofing

**What if the legitimate server is faster?**
The victim accepts the first offer, so the attacker would win fewer times, but one is enough.
[Results](../scenarios/dhcp_spoofing/results.md).

**What if the wrong port is marked as trusted?**
DHCP snooping lets through the offers that enter by that port. Only the ports toward real DHCP servers should be trusted.
[Defense](../scenarios/dhcp_spoofing/defense.md).

**What if the attacker sends offers that nobody requested?**
Without DHCP snooping they reach the victim; with it, the switch drops and logs them.
[Test](../evidence/dhcp_spoofing/07_unsolicited_offer_test.txt).

**What if the port exceeds its limit of DHCP messages?**
The switch shuts it. It did not happen in the tests. [Defense](../scenarios/dhcp_spoofing/defense.md).

## VLAN hopping

**What if the port is in access mode but DTP stays on?**
Access mode already prevents the trunk. Turning DTP off also stops the port from answering the negotiation, and both were applied.
[Defense](../scenarios/vlan_hopping/defense.md).

**What if the attacker tests as soon as the trunk forms?**
It fails: spanning tree needs about 50 s before forwarding the VLAN.
[First attempt](../evidence/vlan_hopping/first_stp_attempt/04_vlan20_access_without_waiting_stp.txt).

**What if the attacker sends untagged traffic during the attack?**
It falls into the native VLAN of the trunk, which is 1 by default, and not into the user VLAN. [Topology](../lab/topology.md).

**What if the attacker takes an authorized address?**
The access list, which filters by IP, lets it through. IP Source Guard or DAI close that option by tying the address to its lease.
[Topology](../lab/topology.md).

## The other two attacks

**What if MAC flooding is tried on a physical switch?**
Its table has a few thousand entries, so the result could be different. On this image it does not fill.
[MAC flooding](../scenarios/extensions/mac_flooding.md).

**What if there were a second switch?**
Double tagging could be tested. Its defense is a native VLAN that is tagged and has no devices.
[Double tagging](../scenarios/extensions/double_tagging.md).

## A real network

**What if this is done on physical equipment?**
Table sizes and timings change, and the conclusions would have to be verified again. [Limits](1_report.md#limits).

**What if a network applies all the recommendations?**
The three attacks tested are closed. The highest cost is registering the devices with a static IP.
[Recommendations](1_report.md#recommendations).
