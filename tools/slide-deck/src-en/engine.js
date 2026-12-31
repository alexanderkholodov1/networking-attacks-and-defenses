(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ================= glossary: every term that appears, explained ================= */
  var G = {
    osi: ['OSI model', 'A way of organizing the work of a network into 7 layers. Each layer solves a problem and passes the result up to the one above.'],
    capa2: ['Layer 2 · data link', 'The layer that carries data from one device to another within the same local network, over cable or through the switch. Its addresses are the MACs.'],
    capa3: ['Layer 3 · network', 'The layer of IP addresses. It carries data between different networks, passing through routers.'],
    mac: ['MAC address', 'The identifier of a network card, for example 00:50:79:66:68:00. It comes from the factory and only works within the local network.'],
    nic: ['Network card', 'The part of a device that connects to the cable or to the virtual network. Each one has its own MAC.'],
    trama: ['Frame', 'The Layer 2 packet. It carries the source MAC, the destination MAC and the data.'],
    switch: ['Switch', 'The device that connects the computers of a local network. It receives frames on a port and delivers them through the port where the destination MAC lives.'],
    tablamac: ['MAC table', 'The list the switch builds: which MAC lives behind each port. It learns it by looking at the source MAC of every frame it receives.'],
    puerto: ['Port', 'Each connector on the switch. To each port goes a computer, another switch or, in this lab, a virtual machine.'],
    broadcast: ['Broadcast', 'A frame addressed to everyone. The switch copies it out of all its ports on the same network.'],
    ip: ['IP address', 'The address of a device on the network, such as 10.0.10.11. It also serves to reach other networks.'],
    gateway: ['Gateway', 'The exit door of a network. When a device wants to talk to another network, it hands the traffic to the gateway. In this lab it is the switch, 10.0.10.1.'],
    dns: ['DNS', 'The service that translates names, like usfq.edu.ec, into IP addresses.'],
    arp: ['ARP · Address Resolution Protocol', 'Translates an IP into a MAC. The device asks the whole network "who has this IP?" and notes the MAC of whoever replies. It does not check that the reply is true.'],
    dhcp: ['DHCP · Dynamic Host Configuration Protocol', 'Gives each device that arrives its IP, its gateway and its DNS. The device asks the whole network and accepts the first offer it receives.'],
    dora: ['DISCOVER, OFFER, REQUEST, ACK', 'The 4 DHCP messages. The device looks for a server, the server offers an IP, the device requests it and the server confirms.'],
    lease: ['Lease', 'The loan of an IP by DHCP. It lasts a while and is then renewed.'],
    pool: ['Pool', 'The range of IPs a DHCP server hands out. The legitimate one runs from 10.0.10.11 to 10.0.10.63.'],
    dtp: ['DTP · Dynamic Trunking Protocol', 'A Cisco protocol with which two switches agree on their own to turn a port into a trunk. A port in dynamic auto accepts if the other side asks for it.'],
    vlan: ['VLAN · virtual local network', 'Separates a single switch into several networks that cannot see each other. To go from one VLAN to another you have to cross the gateway.'],
    troncal: ['Trunk', 'A port that carries several VLANs over the same cable. Each frame is tagged with an 802.1Q label saying which VLAN it belongs to. It is used between switches, not toward a PC.'],
    dot1q: ['802.1Q', 'The standard for the tag placed inside a frame to say which VLAN it belongs to.'],
    nativa: ['Native VLAN', 'The VLAN whose frames travel over the trunk without a tag. By default it is VLAN 1.'],
    dynauto: ['dynamic auto', 'A port mode in which it does not ask to be a trunk, but accepts if the other side asks it to via DTP.'],
    acl: ['ACL · access control list', 'Rules on the gateway that say which traffic may pass from one network to another. The one in this lab only lets the pool IPs reach VLAN 20.'],
    svi: ['SVI · VLAN interface', 'The switch\'s virtual interface in each VLAN. It is its gateway IP on that network (Vlan10 is 10.0.10.1).'],
    ping: ['Ping', 'A test message (ICMP). If the destination answers, there is a connection. 5/5 means 5 sent and 5 answered.'],
    ttl: ['TTL', 'A counter inside each IP packet. Each router it passes through subtracts 1, so the TTL that arrives tells how many routers it went through.'],
    ipfwd: ['ip_forward', 'A Linux setting. At 1, the device forwards packets that are not for it, like a router. This way the victim does not lose the connection and does not suspect anything.'],
    mitm: ['MITM · man in the middle', 'When an attacker places itself between two devices and all their traffic passes through it, without them noticing.'],
    dai: ['DAI · Dynamic ARP Inspection', 'The switch checks every ARP reply that enters through a user port: does this IP belong to this MAC, on this port? It compares it with the DHCP snooping binding. If it does not match, it drops it and logs it (%SW_DAI). It is enabled with ip arp inspection vlan 10.'],
    snooping: ['DHCP snooping', 'Divides the switch ports into trusted and untrusted. Through an untrusted one only client messages (DISCOVER, REQUEST) may enter; an offer (OFFER, ACK) is dropped. On seeing a legitimate ACK, it notes IP, MAC and port: the binding. It is enabled with ip dhcp snooping vlan 10.'],
    binding: ['Snooping binding', 'The list DHCP snooping builds: which IP which MAC received, on which port. DAI uses it as the source of truth.'],
    nonegotiate: ['switchport nonegotiate', 'Turns off DTP on the port: the switch stops sending and stops handling trunk proposals. With switchport mode access, the port never becomes a trunk, no matter what the connected device asks for.'],
    access: ['switchport mode access', 'Fixes the port as that of an end device, in a single VLAN. It no longer depends on what the other side negotiates.'],
    stp: ['STP · Spanning Tree', 'The protocol that prevents loops between switches. A new trunk goes through waiting phases before forwarding traffic.'],
    gns3: ['GNS3', 'A program that emulates networks. It runs the real operating system of a Cisco switch inside the PC.'],
    iosvl2: ['IOSvL2', 'The virtual version of the Cisco switches\' operating system. The lab runs 15.2.'],
    qemu: ['QEMU', 'The emulator GNS3 uses to run the switch. Without hardware acceleration, the CPU is emulated in software: slower, but it works.'],
    vpcs: ['VPCS', 'Very lightweight virtual PCs from GNS3. They request an IP by DHCP, ping and show their ARP table.'],
    kali: ['Kali Linux', 'An operating system with security tools already installed. It is the attacker in this lab.'],
    vmware: ['VMware Workstation', 'The program that runs virtual machines on Windows. Here it runs Kali.'],
    hiper: ['Hypervisor', 'The software that shares the processor among virtual machines. Windows turns on its own (Hyper-V) when WSL2 is used.'],
    wsl2: ['WSL2', 'Linux inside Windows. To work, it leaves the Windows hypervisor turned on.'],
    vtx: ['VT-x / EPT', 'The Intel processor features that accelerate virtual machines: VT-x for the CPU and EPT for memory. Passing them to a VM inside another is called nested virtualization.'],
    anidada: ['Nested virtualization', 'Running a virtual machine inside another virtual machine, with acceleration. Here it was not available.'],
    gns3vm: ['GNS3 VM', 'A virtual machine GNS3 offers to run the emulated devices with acceleration.'],
    vmnet1: ['VMnet1 · host-only', 'A VMware virtual network that only connects the VM with the PC itself. No DHCP and no Internet access: the lab stays isolated.'],
    cloud: ['Cloud node', 'A GNS3 node that connects a port of the emulated switch with a real or virtual Windows network card.'],
    wireshark: ['Wireshark and tshark', 'Programs that capture the traffic of a cable and show each frame. tshark is the console version.'],
    pcapng: ['.pcapng', 'The file where a traffic capture is saved. It is opened with Wireshark.'],
    scapy: ['Scapy', 'A Python library for crafting and sending custom packets.'],
    dnsmasq: ['dnsmasq', 'A small DHCP and DNS server. Kali used it as a rogue DHCP server.'],
    yersinia: ['yersinia', 'A Layer 2 attack tool. It can pose as a switch and negotiate a trunk via DTP.'],
    macof: ['macof', 'A tool that sends thousands of frames with random source MACs to try to fill the MAC table.'],
    arpspoof: ['arpspoof', 'A classic ARP spoofing tool. It sends a fake reply every 2 seconds.'],
    macflood: ['MAC flooding', 'Filling the switch\'s MAC table with fake MACs. On hardware, the full switch starts copying traffic out of all ports.'],
    dtag: ['Double tagging', 'A frame with two 802.1Q tags. The first switch removes the outer one and the second delivers the frame in the VLAN of the inner tag.'],
    portsec: ['port-security', 'Limits how many MACs a switch port may use.'],
    restapi: ['REST API', 'A way to control a program over the network with web requests. GNS3 offers it to power nodes on and read their state.'],
    configreplace: ['configure replace', 'A switch command that returns to the saved configuration. This way each attack starts from the same baseline.'],
    ulm: ['Monitor Mode ULM', 'The mode in which VMware runs on top of the Windows hypervisor. In that mode it cannot offer VT-x to its VMs.'],
    arpspoofing: ['ARP spoofing', 'Sending fake ARP replies so a device records the attacker’s MAC instead of the gateway’s. From then on, its traffic passes through the attacker. Defense: DAI.'],
    dhcpspoofing: ['DHCP spoofing', 'Setting up a fake DHCP server that answers before the legitimate one. The victim gets its IP, gateway and DNS from the attacker. Defense: DHCP snooping.'],
    vlanhop: ['VLAN hopping', 'Reaching a VLAN you do not belong to without passing through the gateway or its ACL. It has two techniques: switch spoofing and double tagging.'],
    switchspoof: ['Switch spoofing', 'The attacker poses as a switch and negotiates over DTP for its port to become a trunk. With the trunk it sends frames tagged in any VLAN. Defense: switchport mode access + nonegotiate.'],
    dot1x: ['802.1X · port-based access control', 'Before letting any traffic through, the switch asks the device for credentials (user or certificate) and verifies them with an authentication server. It answers who connects, not only what is sent.'],
    packettracer: ['Cisco Packet Tracer', 'Cisco’s network simulator for learning and design. It imitates devices with its own model: it does not run the switch’s real system or connect to external machines like Kali.'],
    simulador: ['Simulator', 'A program that imitates the behavior of a device with its own model. What is not in the model does not happen.'],
    emulador: ['Emulator', 'A program that runs a device’s real software inside another machine. The emulated switch runs Cisco’s own operating system.'],
    vm: ['VM · virtual machine', 'A complete computer, with its own operating system, running as a program inside another.'],
    virtualbox: ['VirtualBox', 'A free Oracle program for running virtual machines. It is the usual alternative to VMware.'],
    python: ['Python', 'The programming language of the project’s scripts: they automate the lab and craft the attack packets with Scapy.'],
    git: ['Git', 'A version-control system: it saves each change of the project (commit) with its author and date.'],
    commit: ['Commit', 'A change saved in Git, with its description, author and date. The list of commits is the history of the work.'],
    readme: ['README', 'A repository’s entry file: it explains what is in it and how to use it.'],
    gi: ['Gi0/0 · Gi0/1 · Gi0/2', 'The names of the switch ports: GigabitEthernet 0/0, 0/1 and 0/2. PC1 is on Gi0/0, Kali on Gi0/1 and SRV20 on Gi0/2.'],
    pc1: ['PC1 · the victim', 'A VPCS on VLAN 10, port Gi0/0. It gets its IP via DHCP: 10.0.10.11, with gateway 10.0.10.1.'],
    srv20: ['SRV20 · the server', 'A VPCS on VLAN 20, port Gi0/2, with static IP 10.0.20.11. It is what the ACL protects.'],
    sw1: ['SW1 · the switch', 'A Cisco IOSvL2 15.2 emulated in GNS3. It separates VLANs 10 and 20, is the gateway of both (10.0.10.1 and 10.0.20.1) and is the legitimate DHCP server.'],
    ipfija: ['static IP', 'An IP written by hand on the device, not requested via DHCP. That is why it does not appear in the DHCP snooping binding, and DAI does not recognize it.'],
    firewall: ['Firewall', 'A device or program that filters traffic between networks with Layer 3 or higher rules. It does not see what happens inside a single local network.'],
    pfilt: ['Packet filtered', 'The gateway’s reply when an ACL drops a packet: the ping did not fail for lack of connection, but because a rule blocked it.'],
    dropped: ['Dropped', 'The switch counter of packets dropped by a defense, such as DAI or DHCP snooping.'],
    fase0: ['Phase 0', 'The prior validation: testing on the switch image the 13 features the attacks would use, before attacking.'],
    lbase: ['Baseline', 'The normal state of the network, verified before each attack. The effect of the attack and of the defense is measured against it.'],
    cisco: ['Cisco', 'The network-equipment manufacturer whose operating system (IOS) runs the lab switch. DTP is a Cisco-proprietary protocol.'],
  };

  /* ---------- theme ---------- */
  function setTheme(t) { root.dataset.theme = t; try { localStorage.setItem('l2-theme', t); } catch (e) {} }
  var saved = null; try { saved = localStorage.getItem('l2-theme'); } catch (e) {}
  root.dataset.theme = saved || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  function toggleTheme() { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); }

  /* ---------- tooltip ---------- */
  var tip = $('#tip');
  function tipHTML(t, body, src) { return '<b>' + t + '</b>' + body + (src ? '<span class="src">' + src + '</span>' : ''); }
  function showTip(html, x, y) {
    tip.innerHTML = html; tip.classList.add('on');
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var px = x + 18, py = y + 18;
    if (px + w > innerWidth - 10) px = x - w - 18; if (py + h > innerHeight - 10) py = y - h - 18;
    tip.style.left = Math.max(8, px) + 'px'; tip.style.top = Math.max(8, py) + 'px';
  }
  function hideTip() { tip.classList.remove('on'); }
  function tipFor(el) {
    if (el.dataset.g) { var g = G[el.dataset.g]; if (!g) { console.error('glossary entry missing', el.dataset.g); return null; } return tipHTML(g[0], g[1]); }
    var p = el.dataset.tip.split('|');
    var src = null, body = p.slice(1).filter(function (x) { if (x.indexOf('src:') === 0) { src = x.slice(4); return false; } return true; });
    return tipHTML(p[0], body.map(function (b) { return '<div>' + b + '</div>'; }).join(''), src);
  }
  document.addEventListener('mouseover', function (ev) {
    var el = ev.target.closest('[data-g],[data-tip]'); if (!el) return;
    var h = tipFor(el); if (h) showTip(h, ev.clientX, ev.clientY);
  });
  document.addEventListener('mousemove', function (ev) { if (tip.classList.contains('on') && ev.target.closest('[data-g],[data-tip]')) showTip(tip.innerHTML, ev.clientX, ev.clientY); });
  document.addEventListener('mouseout', function (ev) { var el = ev.target.closest('[data-g],[data-tip]'); if (el && !el.contains(ev.relatedTarget)) hideTip(); });
  addEventListener('scroll', hideTip, { passive: true });

  /* ---------- mapa base + escenarios ---------- */
  var P = {
    pcSvi: 'M180,446 C180,330 420,340 420,222 L428,148',
    sviPc: 'M428,148 L420,222 C420,340 180,330 180,446',
    pcKali: 'M180,446 C180,330 420,340 420,222 L500,222 C500,340 480,360 480,466',
    kaliPc: 'M480,466 C480,360 500,340 500,222 L420,222 C420,340 180,330 180,446',
    kaliSvi: 'M480,466 C480,360 500,340 500,222 L428,148',
    kaliSrv: 'M480,466 C480,360 500,340 500,222 L428,126 L572,126 L580,222 C580,340 830,330 830,446',
    pcSrv: 'M180,446 C180,330 420,340 420,222 L428,126 L572,126 L580,222 C580,340 830,330 830,446',
    srvPc: 'M830,446 C830,330 580,340 580,222 L572,126 L428,126 L420,222 C420,340 180,330 180,446',
    kaliAcl: 'M480,466 C480,360 500,340 500,222 L428,126 L494,126',
    kaliPort: 'M480,466 C480,360 500,340 500,250',
    kaliL2: 'M480,466 C480,360 500,340 500,222 L580,222 C580,340 830,330 830,446',
    trunk: 'M500,222 C500,340 480,360 480,466'
  };
  /* each packet: p path, c color, t start (s), d duration (s), lb label that travels with it; x = block cross; l = fixed label */
  var SC = {
    'red-acl': { it: [{ p: 'pcSrv', c: 'grn', t: 0, d: 2.4, lb: 'ping from PC1' }, { p: 'kaliAcl', c: 'cor', t: .6, d: 1.6, lb: 'ping from Kali' }], x: [[500, 126, 'cor']],
      l: [[690, 300, 'PC1 pasa', 'grn'], [210, 300, 'Kali blocked by the ACL', 'cor']],
      info: '<b>With the <dfn data-g="acl">ACL</dfn>.</b> <dfn data-g="pc1">PC1</dfn> (<dfn data-g="pool">pool</dfn> <dfn data-g="ip">IP</dfn>) reaches <dfn data-g="srv20">SRV20</dfn> through the <dfn data-g="gateway">gateway</dfn>. <dfn data-g="kali">Kali</dfn> (.66) is blocked by the <dfn data-g="acl">ACL</dfn>.' },
    'red-sin': { it: [{ p: 'pcSrv', c: 'grn', t: 0, d: 2.4, lb: 'ping from PC1' }, { p: 'kaliSrv', c: 'cor', t: .6, d: 2.4, lb: 'ping from Kali' }],
      info: '<b>If there were no <dfn data-g="acl">ACL</dfn>.</b> <dfn data-g="kali">Kali</dfn> would reach <dfn data-g="srv20">SRV20</dfn> simply through the <dfn data-g="gateway">gateway</dfn>. A successful <dfn data-g="ping">ping</dfn> would not prove any <dfn data-g="vlan">VLAN</dfn> hop: it would be a false positive.' },
    'arp-normal': { it: [{ p: 'pcSvi', c: 'amb', t: 0, d: 1.4, lb: 'ARP request' }, { p: 'pcKali', c: 'amb', t: 0, d: 1.8 }, { p: 'sviPc', c: 'grn', t: 1.9, d: 1.4, lb: 'ARP reply' }],
      info: '<b>Normal.</b> <dfn data-g="pc1">PC1</dfn> asks everyone (it reaches <dfn data-g="kali">Kali</dfn> too). The <dfn data-g="gateway">gateway</dfn> replies with its real <dfn data-g="mac">MAC</dfn>.' },
    'arp-ataque': { it: [{ p: 'kaliPc', c: 'cor', t: 0, d: 1.3, lb: 'fake ARP reply' }, { p: 'kaliSvi', c: 'cor', t: .3, d: 1 }, { p: 'kaliPc', c: 'cor', t: 1.4, d: 1.3 }, { p: 'pcKali', c: 'amb', t: 2.9, d: 1.6, lb: 'ping to SRV20' }, { p: 'kaliSrv', c: 'amb', t: 4.5, d: 2, lb: 'forwarded' }],
      info: '<b>Attack.</b> <dfn data-g="kali">Kali</dfn> tells <dfn data-g="pc1">PC1</dfn> that it is the <dfn data-g="gateway">gateway</dfn>, and tells the <dfn data-g="gateway">gateway</dfn> that it is <dfn data-g="pc1">PC1</dfn>. <dfn data-g="pc1">PC1</dfn>’s traffic passes through <dfn data-g="kali">Kali</dfn>.' },
    'arp-defensa': { it: [{ p: 'kaliPort', c: 'cor', t: 0, d: 1, lb: 'fake ARP' }, { p: 'kaliPort', c: 'cor', t: 1.2, d: 1 }, { p: 'pcSrv', c: 'grn', t: .4, d: 2.4, lb: 'direct ping' }], x: [[500, 258, 'grn']],
      l: [[540, 300, 'DAI drops', 'grn']],
      info: '<b>With <dfn data-g="dai">DAI</dfn>.</b> <dfn data-g="kali">Kali</dfn>’s fake replies die on its <dfn data-g="puerto">port</dfn>. <dfn data-g="pc1">PC1</dfn> talks directly to the <dfn data-g="gateway">gateway</dfn> again.' },
    'dhcp-normal': { it: [{ p: 'pcSvi', c: 'amb', t: 0, d: 1.4, lb: 'DISCOVER' }, { p: 'sviPc', c: 'grn', t: 1.6, d: 1.4, lb: 'OFFER .11' }],
      info: '<b>Normal.</b> <dfn data-g="pc1">PC1</dfn> asks the whole network for an <dfn data-g="ip">IP</dfn> and the <dfn data-g="switch">switch</dfn> offers it 10.0.10.11.' },
    'dhcp-ataque': { it: [{ p: 'pcSvi', c: 'amb', t: 0, d: 1.2, lb: 'DISCOVER' }, { p: 'pcKali', c: 'amb', t: 0, d: 1.2 }, { p: 'kaliPc', c: 'cor', t: 1.3, d: 1, lb: 'OFFER .113 · gw .66' }, { p: 'sviPc', c: 'grn', t: 2, d: 1.4, lb: 'OFFER .11, late' }],
      info: '<b>Attack.</b> <dfn data-g="kali">Kali</dfn>’s offer arrives first, and <dfn data-g="pc1">PC1</dfn> keeps the first one.' },
    'dhcp-defensa': { it: [{ p: 'pcSvi', c: 'amb', t: 0, d: 1.3, lb: 'DISCOVER' }, { p: 'sviPc', c: 'grn', t: 1.5, d: 1.3, lb: 'OFFER .11' }, { p: 'kaliPort', c: 'cor', t: .5, d: 1, lb: 'fake OFFER' }], x: [[500, 258, 'grn']],
      l: [[540, 300, 'untrusted port', 'grn']],
      info: '<b>With <dfn data-g="snooping">snooping</dfn>.</b> The request no longer reaches <dfn data-g="kali">Kali</dfn>, and its offer is dropped.' },
    'vlan-normal': { it: [{ p: 'kaliAcl', c: 'cor', t: 0, d: 1.6, lb: 'ping to 10.0.20.11' }], x: [[500, 126, 'cor']],
      l: [[230, 300, 'Packet filtered', 'cor']],
      info: '<b>Before.</b> <dfn data-g="kali">Kali</dfn> tries to reach <dfn data-g="srv20">SRV20</dfn> through the <dfn data-g="gateway">gateway</dfn> and the <dfn data-g="acl">ACL</dfn> blocks it.' },
    'vlan-ataque': { trunk: true, it: [{ p: 'kaliPort', c: 'cor', t: 0, d: .9, lb: 'DTP' }, { p: 'kaliL2', c: 'tur', t: 1.2, d: 2, lb: '802.1Q · VLAN 20' }, { p: 'kaliL2', c: 'tur', t: 2.2, d: 2 }],
      info: '<b>Attack.</b> <dfn data-g="kali">Kali</dfn>’s <dfn data-g="puerto">port</dfn> became a <dfn data-g="troncal">trunk</dfn>. <dfn data-g="kali">Kali</dfn> reaches <dfn data-g="srv20">SRV20</dfn> from inside the <dfn data-g="switch">switch</dfn>, without passing through the <dfn data-g="acl">ACL</dfn>.' },
    'vlan-defensa': { it: [{ p: 'kaliPort', c: 'cor', t: 0, d: 1, lb: 'DTP' }, { p: 'kaliPort', c: 'cor', t: 1.2, d: 1 }], x: [[500, 258, 'grn']],
      l: [[540, 300, 'no trunk', 'grn']],
      info: '<b>With <dfn data-g="access">access</dfn> + <dfn data-g="nonegotiate">nonegotiate</dfn>.</b> The <dfn data-g="puerto">port</dfn> no longer negotiates. <dfn data-g="kali">Kali</dfn> remains an ordinary PC on <dfn data-g="vlan">VLAN</dfn> 10.' }
  };
  var NODE = {
    pc: '<b><dfn data-g="pc1">PC1</dfn> · victim.</b> <dfn data-g="vpcs">VPCS</dfn>, <dfn data-g="dhcp">DHCP</dfn> client. <dfn data-g="ip">IP</dfn> 10.0.10.11, <dfn data-g="mac">MAC</dfn> 00:50:79:66:68:00, <dfn data-g="puerto">port</dfn> <dfn data-g="gi">Gi0/0</dfn>, <dfn data-g="vlan">VLAN</dfn> 10.',
    kali: '<b><dfn data-g="kali">Kali</dfn> · attacker.</b> <dfn data-g="vm">VM</dfn> in <dfn data-g="vmware">VMware</dfn> with a <dfn data-g="ipfija">static IP</dfn>. <dfn data-g="ip">IP</dfn> 10.0.10.66, <dfn data-g="mac">MAC</dfn> 00:50:56:00:10:66, <dfn data-g="puerto">port</dfn> <dfn data-g="gi">Gi0/1</dfn> in <dfn data-g="dynauto">dynamic auto</dfn>, <dfn data-g="vlan">VLAN</dfn> 10.',
    srv: '<b><dfn data-g="srv20">SRV20</dfn> · server.</b> <dfn data-g="vpcs">VPCS</dfn> with a <dfn data-g="ipfija">static IP</dfn>. <dfn data-g="ip">IP</dfn> 10.0.20.11, <dfn data-g="mac">MAC</dfn> 00:50:79:66:68:01, <dfn data-g="puerto">port</dfn> <dfn data-g="gi">Gi0/2</dfn>, <dfn data-g="vlan">VLAN</dfn> 20.',
    sw: '<b><dfn data-g="sw1">SW1</dfn> · <dfn data-g="cisco">Cisco</dfn> <dfn data-g="iosvl2">IOSvL2</dfn> 15.2.</b> <dfn data-g="gateway">Gateway</dfn> of <dfn data-g="vlan">VLAN</dfn> 10 (10.0.10.1, <dfn data-g="mac">MAC</dfn> 0c:e4:57:77:80:0a) and of <dfn data-g="vlan">VLAN</dfn> 20 (10.0.20.1). <dfn data-g="dhcp">DHCP</dfn> server from .11 to .63.',
    acl: '<b><dfn data-g="acl">ACL</dfn> POLITICA_VLAN10.</b> Only <dfn data-g="ip">IP</dfn>s from .0 to .63 reach <dfn data-g="vlan">VLAN</dfn> 20 routed. <dfn data-g="kali">Kali</dfn> (.66) is left out.'
  };
  var NS = 'http://www.w3.org/2000/svg';
  function mk(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  var COL = { amb: 'var(--amb)', cor: 'var(--cor)', grn: 'var(--grn)', tur: 'var(--tur)', ind: 'var(--ind)' };
  var running = [];
  function label(parent, txt, col, big) { var t = mk('text', { class: 'plb' + (big ? ' big' : ''), fill: col, opacity: 0 }, parent); t.textContent = txt; return t; }

  function drawScenario(m, id) {
    var sc = SC[id], cap = m.capa; cap.innerHTML = '';
    m.sc = id; m.pk = [];
    if (sc.trunk) {
      mk('path', { d: P.trunk, fill: 'none', stroke: COL.tur, 'stroke-width': 18, 'stroke-opacity': .3, 'stroke-linecap': 'round' }, cap);
      mk('path', { d: P.trunk, fill: 'none', stroke: COL.ind, 'stroke-width': 5, transform: 'translate(-7 0)' }, cap);
      mk('path', { d: P.trunk, fill: 'none', stroke: COL.tur, 'stroke-width': 5, transform: 'translate(7 0)' }, cap);
    }
    var seen = {};
    sc.it.forEach(function (it) {
      if (!seen[it.p + it.c]) { mk('path', { d: P[it.p], class: 'trace', stroke: COL[it.c] }, cap); seen[it.p + it.c] = 1; }
      var path = mk('path', { d: P[it.p], fill: 'none' }, cap);
      var c = mk('circle', { r: 13, class: 'pkt', fill: COL[it.c], style: 'color:' + COL[it.c], opacity: 0 }, cap);
      m.pk.push({ c: c, path: path, L: 0, t: it.t, d: it.d, tx: it.lb ? label(cap, it.lb, COL[it.c], true) : null });
    });
    (sc.x || []).forEach(function (x) {
      mk('line', { x1: x[0] - 14, y1: x[1] - 14, x2: x[0] + 14, y2: x[1] + 14, stroke: COL[x[2]], 'stroke-width': 7, 'stroke-linecap': 'round' }, cap);
      mk('line', { x1: x[0] + 14, y1: x[1] - 14, x2: x[0] - 14, y2: x[1] + 14, stroke: COL[x[2]], 'stroke-width': 7, 'stroke-linecap': 'round' }, cap);
    });
    (sc.l || []).forEach(function (l) { var t = mk('text', { x: l[0], y: l[1], class: 'lbl', fill: COL[l[3]] }, cap); t.textContent = l[2]; });
    if (m.info) m.info.innerHTML = sc.info;
    $$('.btn[data-sc]', m.box).forEach(function (b) { b.classList.toggle('on', b.dataset.sc === id); });
  }
  function play(m) {
    m.pk.forEach(function (k) { k.L = k.path.getTotalLength(); });
    m.end = Math.max.apply(null, m.pk.map(function (k) { return k.t + k.d; })) + (m.loop ? 1.2 : .5);
    m.t0 = performance.now(); m.loops = m.loop ? Infinity : (m.loops1 || 2);
    if (running.indexOf(m) < 0) running.push(m);
    loop();
  }
  function stop(m) { running = running.filter(function (x) { return x !== m; }); m.pk.forEach(function (k) { k.c.setAttribute('opacity', 0); if (k.tx) k.tx.setAttribute('opacity', 0); }); }
  var maps = [];
  $$('[data-mapa]').forEach(function (host) {
    host.innerHTML = $('#mapa-base').innerHTML;
    var cap = mk('svg', { viewBox: '0 0 1000 660', class: 'capa' }, host);
    var box = host.closest('.mapbox') || host.parentNode;
    var m = { host: host, capa: cap, box: box, info: $('.info', box) };
    maps.push(m);
    drawScenario(m, host.dataset.mapa);
    $$('.btn[data-sc]', box).forEach(function (b) { b.addEventListener('click', function () { drawScenario(m, b.dataset.sc); play(m); }); });
    $$('.nd,.acl', host).forEach(function (n) {
      n.addEventListener('click', function () { if (m.info) m.info.innerHTML = NODE[n.dataset.n]; $$('.nd', host).forEach(function (x) { x.classList.toggle('sel', x === n); }); });
    });
  });

  /* ---------- mini animations: looping while on screen, with synchronized caption ---------- */
  var minis = [];
  $$('[data-mini]').forEach(function (svg) {
    var pk = $$('.mpk', svg).map(function (c) {
      return { c: c, path: $('#' + c.dataset.path, svg), t: +(c.dataset.t || 0), d: +(c.dataset.d || 1.5), tx: c.dataset.lb ? label(svg, c.dataset.lb, c.getAttribute('fill')) : null };
    });
    var m = { pk: pk, mini: true, svg: svg, loop: svg.hasAttribute('data-loop'), lin: svg.hasAttribute('data-lin') };
    if (svg.dataset.caps) { m.caps = JSON.parse(svg.dataset.caps); m.capEl = svg.parentNode.querySelector('.cap'); if (m.capEl) m.capEl.textContent = m.caps[0][1]; }
    if (svg.dataset.stops) { m.stops = svg.dataset.stops.split(',').map(Number); m.steps = $$('.st0', svg); }
    minis.push(m);
    svg.addEventListener('click', function (ev) {
      if (m.steps) { if (ev.target.closest('.st0')) { m.held = true; stop(m); } return; }
      play(m);
    });
  });

  /* ---------- animation clock (runs only if something is playing) ---------- */
  var raf = 0;
  function loop() { if (!raf && !document.hidden && running.length) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0;
    running = running.filter(function (m) {
      var u = (now - m.t0) / 1000, cyc = Math.floor(u / m.end), t = u % m.end;
      if (cyc >= m.loops) { stop(m); return false; }
      m.pk.forEach(function (k) {
        if (!k.L) k.L = k.path.getTotalLength();
        var q = (t - k.t) / k.d;
        if (q < 0 || q > 1) { k.c.setAttribute('opacity', 0); if (k.tx) k.tx.setAttribute('opacity', 0); return; }
        var e = m.lin ? q : (q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2);
        var pt = k.path.getPointAtLength(e * k.L);
        k.c.setAttribute('cx', pt.x); k.c.setAttribute('cy', pt.y); k.c.setAttribute('opacity', 1);
        if (k.tx) { k.tx.setAttribute('x', pt.x + 16); k.tx.setAttribute('y', pt.y - 14); k.tx.setAttribute('opacity', 1); }
        if (m.stops) {
          var near = -1; m.stops.forEach(function (s, i) { if (Math.abs(e - s) < .05 || Math.abs(e - 1 - s) < .05) near = i; });
          if (near >= 0 && near !== m.cur) { m.cur = near; m.steps.forEach(function (g, i) { g.classList.toggle('act', i === near); }); $('#cycinfo').innerHTML = m.steps[near].dataset.d; }
        }
      });
      if (m.caps && m.capEl) { var c = m.caps[0][1]; m.caps.forEach(function (x) { if (t >= x[0]) c = x[1]; }); if (m.capEl.textContent !== c) { m.capEl.textContent = c; m.capEl.classList.remove('fl'); void m.capEl.offsetWidth; m.capEl.classList.add('fl'); } }
      return true;
    });
    loop();
  }
  document.addEventListener('visibilitychange', function () {
    root.classList.toggle('paused', document.hidden);
    if (!document.hidden) { var now = performance.now(); running.forEach(function (m) { m.t0 = now; }); loop(); }
  });
  /* maps: play by themselves once on entry; minis loop: run while visible */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var mm = minis.filter(function (x) { return x.svg === e.target; })[0];
      if (mm && mm.loop) { if (e.isIntersecting) { if (!mm.held && running.indexOf(mm) < 0) play(mm); } else { stop(mm); mm.held = false; } return; }
      if (!e.isIntersecting || e.target.dataset.played) return;
      e.target.dataset.played = 1;
      var m = maps.filter(function (x) { return x.host === e.target; })[0] || mm;
      if (m) play(m);
    });
  }, { threshold: .4 });
  maps.forEach(function (m) { io.observe(m.host); });
  minis.forEach(function (m) { io.observe(m.svg); });

  /* reveal on scroll (and it stays); the section 4 funnel repeats each time it enters */
  var funnel = $('#funnel');
  function runFunnel() { funnel.classList.remove('go'); void funnel.offsetWidth; funnel.classList.add('go'); }
  var rv = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      if (e.target === funnel) runFunnel(); else e.target.classList.add('in');
    });
  }, { threshold: .2 });
  $$('.rv').forEach(function (el) { rv.observe(el); });
  if (funnel) { rv.observe(funnel); $('#funnelbtn').addEventListener('click', runFunnel); }

  /* ---------- flip cards ---------- */
  $$('.flip').forEach(function (f) { f.addEventListener('click', function (ev) { if (ev.target.closest('dfn')) return; f.classList.toggle('on'); }); });

  /* ---------- the switch learns (Layer 2) ---------- */
  var lab = $('#lab2');
  if (lab) {
    var learned = {}, tb = $('#mt tbody'), msg = $('#labmsg'), ft = 'uni';
    var H = { a: { mac: '02:00:00:00:00:0a', port: 1 }, b: { mac: '02:00:00:00:00:0b', port: 2 }, c: { mac: '02:00:00:00:00:0c', port: 3 } };
    var sel = null;
    function row() {
      tb.innerHTML = '';
      var ks = Object.keys(learned);
      if (!ks.length) { tb.innerHTML = '<tr class="empty"><td colspan="2">empty, the switch has not seen any frame yet</td></tr>'; return; }
      ks.forEach(function (k) { var tr = document.createElement('tr'); if (learned[k] === 'new') tr.className = 'new'; tr.innerHTML = '<td>' + H[k].mac + '</td><td>' + H[k].port + '</td>'; tb.appendChild(tr); learned[k] = 1; });
    }
    function hdr(dst, src, typ) {
      $('#h-dst').textContent = dst; $('#h-src').textContent = src; $('#h-typ').textContent = typ;
      var h = $('#labhdr'); h.classList.remove('fl'); void h.offsetWidth; h.classList.add('fl');
    }
    function send(from, to) {
      var bc = !to, known = !bc && !!learned[to];
      var m = { pk: [], loops1: 1 };
      var add = function (p, t, d) { var c = mk('circle', { r: 11, class: 'pkt', fill: 'var(--amb)', style: 'color:var(--amb)', opacity: 0 }, $('#labsvg')); m.pk.push({ c: c, path: p, t: t, d: d }); };
      add($('#up-' + from, lab), 0, 1);
      if (known) add($('#dn-' + to, lab), 1, 1);
      else Object.keys(H).forEach(function (k) { if (k !== from) add($('#dn-' + k, lab), 1, 1); });
      play(m);
      hdr(bc ? 'ff:ff:ff:ff:ff:ff' : H[to].mac, H[from].mac, bc ? '0x0806 · ARP' : '0x0800 · IPv4');
      var wasNew = !learned[from]; learned[from] = wasNew ? 'new' : 1;
      setTimeout(row, 900);
      var learned = wasNew ? 'Records <b>…' + H[from].mac.slice(-2) + '</b> on port ' + H[from].port + '. ' : '';
      msg.innerHTML = learned + (bc ? 'It is for everyone: <b>goes out all ports</b>.'
        : known ? 'Knows the destination: <b>only to port ' + H[to].port + '</b>.'
          : 'Does not know the destination: <b>goes out all ports</b>.');
    }
    $$('[data-ft]', lab).forEach(function (b) {
      b.addEventListener('click', function () {
        ft = b.dataset.ft; sel = null;
        $$('[data-ft]', lab).forEach(function (x) { x.classList.toggle('on', x === b); });
        $$('.hostbtn', lab).forEach(function (x) { x.classList.remove('sel'); });
        msg.innerHTML = 'Click the device that sends.';
      });
    });
    $$('.hostbtn', lab).forEach(function (h) {
      h.addEventListener('click', function () {
        var k = h.dataset.h;
        if (ft === 'bc') { send(k, null); return; }
        if (!sel) { sel = k; msg.innerHTML = 'Now click the destination.'; h.classList.add('sel'); return; }
        if (sel === k) return;
        $$('.hostbtn', lab).forEach(function (x) { x.classList.remove('sel'); });
        send(sel, k); sel = null;
      });
    });
    $('#labreset').addEventListener('click', function () { learned = {}; sel = null; row(); msg.innerHTML = 'Click the device that sends.'; });
    row();
  }

  /* ---------- 6-step cycle ---------- */
  $$('.cyc .st0').forEach(function (g) {
    g.addEventListener('click', function () {
      $$('.cyc .st0').forEach(function (x) { x.classList.toggle('act', x === g); });
      $('#cycinfo').innerHTML = g.dataset.d;
    });
  });

  /* ---------- architecture: focus on one piece ---------- */
  var arch = $('.arch');
  $$('[data-part]').forEach(function (el) {
    el.addEventListener('click', function () {
      var id = el.dataset.part, same = arch.classList.contains('focus') && $('.part.sel', arch) && $('.part.sel', arch).dataset.part === id;
      arch.classList.toggle('focus', !same);
      $$('[data-part]').forEach(function (x) { x.classList.toggle('sel', !same && x.dataset.part === id); });
    });
  });

  /* ---------- results: without / with defense ---------- */
  $$('[data-res]').forEach(function (b) {
    b.addEventListener('click', function () {
      var mode = b.dataset.res;
      $$('[data-res]').forEach(function (x) { x.classList.toggle('on', x === b); });
      $$('.fill[data-sin]').forEach(function (f) {
        f.style.width = '0%';
        setTimeout(function () { f.style.width = (mode === 'sin' ? f.dataset.sin : f.dataset.con) + '%'; }, 60);
      });
      $$('[data-vsin]').forEach(function (v) { v.textContent = mode === 'sin' ? v.dataset.vsin : v.dataset.vcon; });
    });
  });

  /* ---------- backup: opens the real repo file, complete, with the key lines marked ---------- */
  var EV = {}; try { EV = JSON.parse(document.getElementById('evdata').textContent); } catch (e) { console.error('no evidence data', e); }
  function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('.ev'); if (!b) return;
    ev.stopPropagation(); ev.preventDefault();
    var k = b.dataset.ev, d = EV[k]; if (!d) { console.error('evidence missing for', k); return; }
    var lbx = $('#lb'); lbx.innerHTML = '';
    if (d.img) { var im = document.createElement('img'); im.src = d.img; lbx.appendChild(im); }
    else {
      var re = b.dataset.hl ? new RegExp(b.dataset.hl, 'i') : null;
      var lines = d.t.split('\n').map(function (l) { return re && l.trim() && re.test(l) ? '<span class="h">' + esc(l) + '</span>' : esc(l); });
      var box = document.createElement('div'); box.className = 'term evv';
      box.innerHTML = '<div class="tb"><i></i><i></i><i></i><span>' + esc(k) + ' · click to close</span></div><pre>' + lines.join('\n') + '</pre>';
      lbx.appendChild(box);
      var h = $('pre .h', box); if (h) setTimeout(function () { box.scrollTop = h.offsetTop - box.clientHeight / 3; }, 20);
    }
    lbx.classList.add('on');
  }, true);

  /* ---------- magnifier over the captures: the detail reads without opening it ---------- */
  var lens = document.createElement('div'); lens.className = 'lens'; document.body.appendChild(lens);
  document.addEventListener('mousemove', function (ev) {
    var im = ev.target.closest && ev.target.closest('img.shot');
    if (!im || im.closest('.fan') || im.closest('#lb')) { lens.style.display = 'none'; return; }
    var r = im.getBoundingClientRect(), z = 2.6, fx = (ev.clientX - r.left) / r.width, fy = (ev.clientY - r.top) / r.height;
    var lw = lens.offsetWidth || 352, lh = lens.offsetHeight || 208, W = r.width * z, H = r.height * z;
    lens.style.display = 'block';
    lens.style.backgroundImage = 'url("' + im.src + '")';
    lens.style.backgroundSize = W + 'px ' + H + 'px';
    lens.style.backgroundPosition = (-(fx * W - lw / 2)) + 'px ' + (-(fy * H - lh / 2)) + 'px';
    var x = ev.clientX + 24, y = ev.clientY - lh - 16;
    if (x + lw > innerWidth - 8) x = ev.clientX - lw - 24; if (y < 8) y = ev.clientY + 24;
    lens.style.left = x + 'px'; lens.style.top = y + 'px';
  });
  /* ---------- enlarge outputs and captures ---------- */
  var lb = $('#lb'), ix = $('#ix');
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('.term,.shot'); if (!el || el.closest('#lb')) return;
    lb.innerHTML = ''; lb.appendChild(el.cloneNode(true)); lb.classList.add('on');
  });
  lb.addEventListener('click', function () { lb.classList.remove('on'); });

  /* ---------- navigation: clicker, keyboard, index, dots ---------- */
  var secs = $$('section'), dots = $('#dots'), box = $('.box', ix);
  secs.forEach(function (s, i) {
    var d = document.createElement('a'); d.title = s.dataset.title; d.addEventListener('click', function () { s.scrollIntoView(); }); dots.appendChild(d);
    var a = document.createElement('a');
    a.innerHTML = '<span class="k">' + String(i + 1).padStart(2, '0') + '</span>' + s.dataset.title;
    a.addEventListener('click', function () { ix.classList.remove('on'); s.scrollIntoView(); });
    box.appendChild(a);
  });
  // stops: each screen (.scr) of a long section, or the whole section
  var stops = $$('section:not(.multi), section.multi > .scr');

  /* ---------- one screen per step: each screen fits the window;
     Ctrl + / Ctrl - / Ctrl + wheel enlarge or shrink the text (Ctrl 0 resets) ---------- */
  var UZ = 1; localStorage.removeItem('uz');
  function fit() {
    // 1) scale that fits the fullest screen (the same font size on all); 2) the user zoom multiplies on top
    var root = document.documentElement;
    root.classList.remove('zoomed');
    var k = Math.min(1, innerHeight / 860, innerWidth / 1460);
    function measure(cb) {
      stops.forEach(function (s) {
        var el = $(':scope > .in', s); if (!el) return;
        var cs = getComputedStyle(s), av = innerHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        cb(el, el.getBoundingClientRect().height, av, s);
      });
    }
    stops.forEach(function (s) { var el = $(':scope > .in', s); if (el) el.style.zoom = 1; });
    root.style.fontSize = (20 * k).toFixed(2) + 'px';
    for (var i = 0; i < 3; i++) {
      var w = 1; measure(function (el, h, av) { if (h > av) w = Math.min(w, av / h); });
      if (w >= 0.999) break;
      k = k * w * 0.995; root.style.fontSize = (20 * k).toFixed(2) + 'px';
    }
    if (Math.abs(UZ - 1) > 0.001) {
      root.style.fontSize = (20 * k * UZ).toFixed(2) + 'px';
      root.classList.toggle('zoomed', UZ > 1);
      return;
    }
    measure(function (el, h, av, s) { if (h > av + 1) { el.style.zoom = (av / h).toFixed(3); console.warn('screen does not fit', s.closest('section').id); } });
  }
  var zt = 0;
  function setZ(z) {
    UZ = Math.max(.6, Math.min(2, Math.round(z * 1000) / 1000));
    cancelAnimationFrame(zt);
    zt = requestAnimationFrame(function () { var s = stops[idxAt(stops)]; fit(); if (s) s.scrollIntoView({ behavior: 'instant' }); });
  }
  addEventListener('keydown', function (ev) {
    if (!(ev.ctrlKey || ev.metaKey)) return;
    if (ev.key === '+' || ev.key === '=') { ev.preventDefault(); setZ(UZ * 1.1); }
    else if (ev.key === '-') { ev.preventDefault(); setZ(UZ / 1.1); }
    else if (ev.key === '0') { ev.preventDefault(); setZ(1); }
  });
  // Ctrl + wheel and the touchpad pinch: proportional to the turn, not a fixed jump per event
  addEventListener('wheel', function (ev) { if (!ev.ctrlKey) return; ev.preventDefault(); setZ(UZ * Math.exp(-Math.max(-100, Math.min(100, ev.deltaY)) * 0.0015)); }, { passive: false });
  addEventListener('resize', fit);
  if (document.fonts) document.fonts.ready.then(fit);
  addEventListener('load', fit); fit();
  function idxAt(list) { var y = scrollY + innerHeight * .35, c = 0; list.forEach(function (s, i) { if (s.getBoundingClientRect().top + scrollY <= y) c = i; }); return c; }
  function current() { return idxAt(secs); }
  function mark() { var c = current(); $$('a', dots).forEach(function (d, i) { d.classList.toggle('on', i === c); }); }
  addEventListener('scroll', mark, { passive: true }); mark();
  /* step by step: inside a screen, the arrow reveals the next item before moving to the next screen */
  function pend(s) { return []; } // everything shows from the start: no step-by-step reveal
  function hint() { var s = stops[idxAt(stops)]; $('#next').classList.toggle('on', !!s && pend(s).length > 0); }
  function showAll(s) { $$('.si', s).forEach(function (x) { x.classList.add('on'); }); }
  addEventListener('scroll', hint, { passive: true });
  function goSec(d) {
    var c = idxAt(stops), s = stops[c], top = s.getBoundingClientRect().top + scrollY;
    var q = pend(s);
    if (d > 0 && q.length) { q[0].classList.add('on'); hint(); return; }
    // if the screen is taller than the window, it scrolls inside first
    if (d > 0 && top + s.offsetHeight > scrollY + innerHeight + 8) { scrollBy(0, innerHeight * .8); return; }
    if (d < 0 && scrollY > top + 8) { scrollBy(0, -Math.min(innerHeight * .8, scrollY - top)); return; }
    var n = stops[Math.max(0, Math.min(stops.length - 1, c + d))];
    if (d < 0) showAll(n);
    n.scrollIntoView(); setTimeout(hint, 400);
  }
  addEventListener('keydown', function (ev) {
    if (ev.ctrlKey || ev.altKey || ev.metaKey) return;
    var k = ev.key;
    if (k === 'Escape') { lb.classList.remove('on'); ix.classList.remove('on'); return; }
    if (k === 'o' || k === 'O') { ix.classList.toggle('on'); return; }
    if (k === 't' || k === 'T') { toggleTheme(); return; }
    if (lb.classList.contains('on') || ix.classList.contains('on')) return;
    if (k === 'PageDown' || k === 'ArrowRight' || k === ' ') { ev.preventDefault(); goSec(1); }
    else if (k === 'PageUp' || k === 'ArrowLeft') { ev.preventDefault(); goSec(-1); }
  });
  ix.addEventListener('click', function (ev) { if (ev.target === ix) ix.classList.remove('on'); });
  document.addEventListener('click', function (ev) { if (ev.target.closest('button,.flip,.ev,.term,.shot,.mapa,svg,a,#lb,#ix,dfn,[data-tip]')) return; var s = stops[idxAt(stops)]; if (s && pend(s).length) { pend(s)[0].classList.add('on'); hint(); } });
  $('#b-theme').addEventListener('click', toggleTheme);
  $('#b-index').addEventListener('click', function () { ix.classList.toggle('on'); });

  /* check: every marked term exists in the glossary */
  $$('[data-g]').forEach(function (el) { if (!G[el.dataset.g]) console.error('glossary entry missing', el.dataset.g); });
  window.__deck = { sections: secs.length, stops: stops.length, glossary: Object.keys(G) };
})();
