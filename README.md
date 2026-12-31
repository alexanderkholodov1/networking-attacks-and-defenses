# Layer 2 attacks and defenses on a switched network

Simulation of common Layer 2 attacks and their defenses, in an isolated virtual lab with a Cisco switch emulated in GNS3 and an attacker
on Kali Linux. It covers ARP spoofing, DHCP spoofing and VLAN hopping, from the design of the network to the detection and blocking of each
attack.

The methodology covers network design, platform validation, attack execution, traffic analysis, switch hardening and restoration of the
network. Every attack followed the same cycle: it was tested without protection, its defense was applied while it was running, and the
same test was repeated. Packet captures and switch tables support each result, and the tests were designed to rule out false positives.

The three attacks worked without protection and none worked with its defense: Dynamic ARP Inspection, DHCP snooping and hardened access
ports. The legitimate user kept their connection. The side effects of each defense, the signals each attack leaves and the limits of the
lab were documented, with reference to MITRE ATT&CK and NSA guidance. Python scripts automate the experiments, the attacks were repeated on
a second computer, and an interactive presentation explains the project step by step.

[![First screen of the presentation](presentation/cover.png)](https://alexanderkholodov1.github.io/networking-attacks-and-defenses/presentation/Presentation_v4_en.html)

**Presentation**, the whole project step by step in the browser: [English](https://alexanderkholodov1.github.io/networking-attacks-and-defenses/presentation/Presentation_v4_en.html) · [Spanish](https://alexanderkholodov1.github.io/networking-attacks-and-defenses/presentation/Presentation_v4_es.html). It also works offline: download the HTML from `presentation/`.

## Skills

| Area | Techniques |
|---|---|
| **Networking** | VLAN segmentation, 802.1Q trunks, inter-VLAN routing, DHCP, access lists, spanning tree |
| **Attacks** | Man-in-the-middle with ARP spoofing, rogue DHCP server, VLAN hopping through DTP, MAC flooding |
| **Defense** | Dynamic ARP Inspection, DHCP snooping, hardening of access ports |
| **Analysis** | Packet captures with Wireshark and tshark, switch tables, counters and logs |
| **Detection** | Signals of each attack, MITRE ATT&CK, NSA guidance |
| **Platform** | Cisco IOS, GNS3, VMware, Kali Linux, Scapy, dnsmasq, yersinia |
| **Automation** | Python, GNS3 REST API, control of the switch and the attacker, collection of evidence |

## What it simulates

The project simulates an attacker who is already inside a company's network: an employee, a visitor who finds a free network socket, or an
infected computer. From a single switch port, the attacker tries to spy on another user, take control of their connection and enter a network
reserved for servers.

These situations exist outside the lab. ARP spoofing is used to intercept traffic on shared networks. A false DHCP server can even appear by
accident, when someone connects a home router to the office network. VLAN hopping threatens companies that separate guests, employees and
servers on the same switch, and it takes advantage of ports left with their default configuration.

## Where it was tested

The tests were run in GNS3 with Cisco IOSvL2 15.2, the operating system of a Cisco switch running as a virtual machine. The commands,
protocols and defenses are therefore Cisco's own, although the speed and capacity are not those of physical equipment. The attacker was a Kali
Linux virtual machine, and the user and the server were light simulated computers. Nothing was connected to the Internet or to a real network
during the experiments.

```
                       SW1 · Cisco IOSvL2
              gateway of both VLANs · DHCP server
        access list: the attacker cannot reach VLAN 20
               |                 |                 |
              PC1              KALI              SRV20
             user            attacker           server
            VLAN 10          VLAN 10            VLAN 20
```

The user and the attacker shared VLAN 10, like two employees in the same office. The server was in VLAN 20, and an access list prevented the
attacker from reaching it. Before attacking, [13 functions of the switch](lab/switch_validation.md) were checked to confirm that the experiments
were possible. The [topology](lab/topology.md) has the addresses and ports.

## ARP spoofing: spying on another user

Kali made the user believe that it was the gateway, and made the gateway believe that it was the user. All the traffic between them began to
pass through Kali, which forwarded it so that the connection would not be interrupted. In a real network, this exposes any information sent
without encryption.

The usual tool, `arpspoof`, did not work: the simulated user kept the gateway's real address, and the tool answered too slowly to replace it.
After finding the cause, a Python script was written with Scapy to answer five times per second. It intercepted the traffic in three of four
attempts. Wireshark showed each of the user's pings crossing Kali's cable, while the user still received replies.

![Wireshark on Kali's cable: the user's pings to the server pass through the attacker, in the run on the second computer](evidence/screenshots/2_arp_spoofing/05_wireshark_ping_intercepted.png)

Dynamic ARP Inspection was then enabled with the attack running. The switch discarded 126 false messages, none of the three new attempts
succeeded, and the user kept their connection. Kali lost its own, because its address had been configured by hand and the switch did not
recognize it. In a company, the same would happen to a printer or a server that nobody registered first.

More detail: [how it works](scenarios/arp_spoofing/how_it_works.md), [defense](scenarios/arp_spoofing/defense.md) and
[results](scenarios/arp_spoofing/results.md).

## DHCP spoofing: controlling the user's connection

Kali offered network addresses at the same time as the legitimate server, presenting itself as the gateway and the DNS server. The user accepted
Kali's offer in all five attempts, because it arrived first. The legitimate server did not have to be disabled, which makes this the simplest of
the three attacks: whoever controls the gateway and the DNS decides where the user's traffic goes.

![Wireshark: two offers for each request, first the attacker's and then the switch's](evidence/screenshots/3_dhcp_spoofing/02_wireshark_dhcp_rogue_offer_from_kali.png)

With DHCP snooping, the user received the correct address in all five attempts. The switch stopped sending the user's requests to Kali, and in a
separate test it also blocked the five false offers that Kali sent without being asked.

More detail: [how it works](scenarios/dhcp_spoofing/how_it_works.md), [defense](scenarios/dhcp_spoofing/defense.md) and
[results](scenarios/dhcp_spoofing/results.md).

## VLAN hopping: entering the server network

Kali's port accepted negotiating a trunk, the type of link that joins two switches and carries all the VLANs. Using `yersinia`, Kali passed for a
switch, obtained the trunk in five seconds or less and connected directly to VLAN 20. The server answered its 15 pings, although the access list
still prohibited that access. The counter of the list did not increase, which proves that the traffic never went through it.

![Wireshark: the attacker exchanges pings with the server inside VLAN 20](evidence/screenshots/4_vlan_hopping/01_wireshark_kali_in_vlan20_ttl64.png)

The solution was to configure the port only for user devices and turn off the negotiation. In three new attempts, Kali did not obtain the trunk or
reach the server.

More detail: [how it works](scenarios/vlan_hopping/how_it_works.md), [defense](scenarios/vlan_hopping/defense.md) and
[results](scenarios/vlan_hopping/results.md).

## Results

| Attack | What the attacker achieved | Without defense | With defense |
|---|---|---|---|
| ARP spoofing | Intercept the user's traffic | 3 of 4 attempts | 0 of 3 |
| DHCP spoofing | Become the user's gateway and DNS server | 5 of 5 | 0 of 5 |
| VLAN hopping | Enter the server network | 3 of 3 | 0 of 3 |

## How to detect these attacks

The attacks can also be recognized by the signals they leave in the switch. In ARP spoofing, the user's address appears with the attacker's
physical address. In DHCP spoofing, two different servers answer the same request. In VLAN hopping, a user port appears in the list of trunks.
The defenses add messages to the log that identify the port or the device responsible, although an empty log does not prove that nobody tried.

The [report](docs/1_report.md#detection) lists each signal, and relates the attacks to
[MITRE ATT&CK and NSA guidance](docs/1_report.md#security-frameworks).

## Other attacks studied

[MAC flooding](scenarios/extensions/mac_flooding.md) tries to fill the memory where the switch stores the location of each device, so that it
sends everyone's traffic to every port. It was tested, but the emulated switch has space for 78 million addresses and the attack filled about
0.01%. A physical switch has a much smaller table, so the result could be different.

[Double tagging](scenarios/extensions/double_tagging.md) is another way of entering a VLAN, which requires two switches. As the lab has one, its
operation and its defense were documented without executing it.

## What the project demonstrates

The project covers the complete work of a network security test: building the network, attacking it, explaining why each attack works,
protecting it and proving that the protection is effective. Its main strength is the evidence. Each defense was tested against an active attack,
and each result was verified both in the traffic and in the switch. The attacks were also repeated on a second computer.

Most of the process is automated in [Python](code/README.md), from starting the attack to saving the captures and the output of the switch. All
the [evidence](evidence/README.md) is in the repository, so any result can be checked.

## Conclusions

Access to one port was enough to compromise the user's connection and to enter a network that was supposed to be isolated. Separating networks
with VLANs and access lists is not sufficient if the switch ports remain open to negotiation.

The three attacks were stopped with functions that the switch already includes, without buying additional equipment. The difficulty is in
managing them: they have to be enabled, and Dynamic ARP Inspection requires an inventory of the devices with fixed addresses. For a real network,
the first step would be to close the negotiation on user ports, followed by DHCP snooping and then Dynamic ARP Inspection, which depends on it.
The report has the complete [recommendations](docs/1_report.md#recommendations).

## Limits

The results apply to this lab. On physical equipment the attacks and defenses follow the same principles, but the timing and the success rate
could change. Each test was repeated between three and five times, which shows that the effect is not a coincidence but does not measure how often
it would happen. The simulated user is also simpler than a real computer, which would probably be easier to deceive with ARP spoofing.

In the ARP test with the defense, the attack also exceeded the speed that the switch allows, and the switch probably shut Kali's port. That state
was not recorded, so part of the result may be due to the shutdown and not only to the inspection of each message. The
[results](scenarios/arp_spoofing/results.md#two-stages-of-dai) explain the evidence for both.

## Documentation

| | |
|---|---|
| [Report](docs/1_report.md) | The whole project: methodology, results, detection, limits and references |
| [Tutorial](docs/2_reproducible_tutorial.md) | The lab from zero, step by step |
| [Decisions](docs/3_decisions.md) | What was chosen, instead of what, and why |
| [What if](docs/4_what_if.md) | Questions about each attack and defense |
| [Evidence](evidence/README.md) | Packet captures, switch output and screenshots |
| [Extensions](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/tree/main/scenarios/extensions) | MAC flooding and double tagging |

## Run it

> **Educational use only.** Use these techniques only on your own networks or with explicit authorization.

1. Install the tools and import the network: [`lab/`](lab/README.md). The Cisco IOSvL2 image is licensed software and is not included.
2. Run an attack by hand with its `commands.md`, in [`scenarios/`](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/tree/main/scenarios), or with the scripts in [`code/`](code/README.md). With the
   scripts, Dynamic ARP Inspection is configured by hand.

```
scenarios/            one folder per attack: how it works, commands, defense, results
evidence/             captures, switch output and screenshots, one folder per attack
lab/                  topology, validation, configuration and installation
code/                 scripts that automate the experiments and save their evidence
docs/                 report, tutorial, decisions, what if
presentation/         the presentation, in English and Spanish
tools/slide-deck/     sources of the presentation: `python tools/slide-deck/build.py` builds it
```

## Authors

Final project of the Networks course, Universidad San Francisco de Quito (USFQ), Ecuador. Fall semester 2026 (2026–2027, first semester).

- **Alexander Kholodov** · [LinkedIn](https://www.linkedin.com/in/alexanderkholodov1) · [GitHub](https://github.com/alexanderkholodov1):
  network design, attacks and defenses, automation, main run, report and presentation. After the course, audit of the results,
  translation and preparation of this repository.
- **Liam Huang** · [LinkedIn](https://www.linkedin.com/in/liam-huang-1937a03a7/) · [GitHub](https://github.com/IamL-jh): repetition of the
  attacks and defenses on a second computer, with its captures, and portable version of the lab.

AI assistants (Claude) helped to write the code and the text, and operated the lab in the main run; the decisions and the responsibility for
the result are the authors'.

Code under the [MIT license](https://github.com/alexanderkholodov1/networking-attacks-and-defenses/blob/main/LICENSE); documentation, presentation and evidence under [CC BY 4.0](LICENSE-docs.md).
