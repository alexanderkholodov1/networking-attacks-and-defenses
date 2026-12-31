(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ================= glossary: every term that appears, explained ================= */
  var G = {
    osi: ['Modelo OSI', 'Una forma de ordenar el trabajo de una red en 7 capas. Cada capa resuelve un problema y le pasa el resultado a la de arriba.'],
    capa2: ['Capa 2 · enlace de datos', 'La capa que lleva datos de un equipo a otro dentro de la misma red local, por cable o por el switch. Sus direcciones son las MAC.'],
    capa3: ['Capa 3 · red', 'La capa de las direcciones IP. Lleva datos entre redes distintas, pasando por routers.'],
    mac: ['Dirección MAC', 'El identificador de una tarjeta de red, por ejemplo 00:50:79:66:68:00. Viene de fábrica y solo sirve dentro de la red local.'],
    nic: ['Tarjeta de red', 'La pieza de un equipo que se conecta al cable o a la red virtual. Cada una tiene su MAC.'],
    trama: ['Trama', 'El paquete de la capa 2. Lleva la MAC de origen, la MAC de destino y los datos.'],
    switch: ['Switch', 'El aparato que conecta los equipos de una red local. Recibe tramas por un puerto y las entrega por el puerto donde vive la MAC de destino.'],
    tablamac: ['Tabla MAC', 'La lista que arma el switch: qué MAC vive detrás de cada puerto. La aprende mirando la MAC de origen de cada trama que recibe.'],
    puerto: ['Puerto', 'Cada conector del switch. A cada puerto va un equipo, otro switch o, en este laboratorio, una máquina virtual.'],
    broadcast: ['Broadcast', 'Una trama dirigida a todos. El switch la copia por todos sus puertos de la misma red.'],
    ip: ['Dirección IP', 'La dirección de un equipo en la red, como 10.0.10.11. Sirve para llegar también a otras redes.'],
    gateway: ['Gateway', 'La puerta de salida de una red. Cuando un equipo quiere hablar con otra red, le entrega el tráfico al gateway. En este laboratorio es el switch, 10.0.10.1.'],
    dns: ['DNS', 'El servicio que traduce nombres, como usfq.edu.ec, a direcciones IP.'],
    arp: ['ARP · Address Resolution Protocol', 'Traduce una IP a una MAC. El equipo pregunta a toda la red «¿quién tiene esta IP?» y anota la MAC de quien responde. No comprueba que la respuesta sea verdad.'],
    dhcp: ['DHCP · Dynamic Host Configuration Protocol', 'Le da a cada equipo que llega su IP, su gateway y su DNS. El equipo pide a toda la red y acepta la primera oferta que recibe.'],
    dora: ['DISCOVER, OFFER, REQUEST, ACK', 'Los 4 mensajes de DHCP. El equipo busca un servidor, el servidor ofrece una IP, el equipo la pide y el servidor confirma.'],
    lease: ['Lease', 'El préstamo de una IP por DHCP. Dura un tiempo y luego se renueva.'],
    pool: ['Pool', 'El rango de IPs que reparte un servidor DHCP. El legítimo va de 10.0.10.11 a 10.0.10.63.'],
    dtp: ['DTP · Dynamic Trunking Protocol', 'Un protocolo de Cisco con el que dos switches acuerdan solos convertir un puerto en troncal. Un puerto en dynamic auto acepta si el otro lado lo pide.'],
    vlan: ['VLAN · red local virtual', 'Separa un mismo switch en varias redes que no se ven entre sí. Para pasar de una VLAN a otra hay que atravesar el gateway.'],
    troncal: ['Troncal', 'Un puerto que lleva varias VLAN por el mismo cable. Cada trama va marcada con una etiqueta 802.1Q que dice a qué VLAN pertenece. Se usa entre switches, no hacia un PC.'],
    dot1q: ['802.1Q', 'El estándar de la etiqueta que se pone dentro de una trama para decir a qué VLAN pertenece.'],
    nativa: ['VLAN nativa', 'La VLAN cuyas tramas viajan por el troncal sin etiqueta. Por defecto es la VLAN 1.'],
    dynauto: ['dynamic auto', 'Un modo del puerto en que no pide ser troncal, pero acepta si el otro lado se lo pide por DTP.'],
    acl: ['ACL · lista de control de acceso', 'Reglas en el gateway que dicen qué tráfico puede pasar de una red a otra. La de este laboratorio solo deja ir a la VLAN 20 a las IP del pool.'],
    svi: ['SVI · interfaz VLAN', 'La interfaz virtual del switch en cada VLAN. Es su IP de gateway en esa red (Vlan10 es 10.0.10.1).'],
    ping: ['Ping', 'Un mensaje de prueba (ICMP). Si el destino contesta, hay conexión. 5/5 significa 5 enviados y 5 respondidos.'],
    ttl: ['TTL', 'Un contador dentro de cada paquete IP. Cada router por el que pasa le resta 1, así que el TTL que llega dice por cuántos routers pasó.'],
    ipfwd: ['ip_forward', 'Un ajuste de Linux. En 1, el equipo reenvía los paquetes que no son para él, como un router. Así la víctima no pierde la conexión y no sospecha.'],
    mitm: ['MITM · hombre en el medio', 'Cuando un atacante se pone entre dos equipos y todo su tráfico pasa por él, sin que lo noten.'],
    dai: ['DAI · Dynamic ARP Inspection', 'El switch revisa cada respuesta ARP que entra por un puerto de usuario: ¿esta IP pertenece a esta MAC, en este puerto? La compara con el binding de DHCP snooping. Si no cuadra, la descarta y la registra (%SW_DAI). Se activa con ip arp inspection vlan 10.'],
    snooping: ['DHCP snooping', 'Divide los puertos del switch en confiables y no confiables. Por uno no confiable solo pueden entrar mensajes de cliente (DISCOVER, REQUEST); una oferta (OFFER, ACK) se descarta. Al ver un ACK legítimo, anota IP, MAC y puerto: el binding. Se activa con ip dhcp snooping vlan 10.'],
    binding: ['Binding de snooping', 'La lista que arma DHCP snooping: qué IP recibió qué MAC, en qué puerto. DAI la usa como fuente de verdad.'],
    nonegotiate: ['switchport nonegotiate', 'Apaga DTP en el puerto: el switch deja de enviar y de atender propuestas de troncal. Con switchport mode access, el puerto nunca se vuelve troncal, pida lo que pida el equipo conectado.'],
    access: ['switchport mode access', 'Fija el puerto como el de un equipo final, en una sola VLAN. Ya no depende de lo que negocie el otro lado.'],
    stp: ['STP · Spanning Tree', 'El protocolo que evita bucles entre switches. Un troncal nuevo pasa por fases de espera antes de reenviar tráfico.'],
    gns3: ['GNS3', 'Un programa que emula redes. Ejecuta el sistema operativo real de un switch Cisco dentro de la PC.'],
    iosvl2: ['IOSvL2', 'La versión virtual del sistema operativo de los switches Cisco. El laboratorio corre la 15.2.'],
    qemu: ['QEMU', 'El emulador que GNS3 usa para correr el switch. Sin aceleración por hardware, la CPU se emula por software: más lento, pero funciona.'],
    vpcs: ['VPCS', 'PCs virtuales muy livianas de GNS3. Piden IP por DHCP, hacen ping y muestran su tabla ARP.'],
    kali: ['Kali Linux', 'Un sistema operativo con herramientas de seguridad ya instaladas. Es el atacante en este laboratorio.'],
    vmware: ['VMware Workstation', 'El programa que corre máquinas virtuales en Windows. Aquí corre Kali.'],
    hiper: ['Hipervisor', 'El software que reparte el procesador entre máquinas virtuales. Windows activa el suyo (Hyper-V) cuando se usa WSL2.'],
    wsl2: ['WSL2', 'Linux dentro de Windows. Para funcionar, deja encendido el hipervisor de Windows.'],
    vtx: ['VT-x / EPT', 'Las funciones del procesador Intel que aceleran las máquinas virtuales: VT-x para la CPU y EPT para la memoria. Pasárselas a una VM dentro de otra se llama virtualización anidada.'],
    anidada: ['Virtualización anidada', 'Correr una máquina virtual dentro de otra máquina virtual, con aceleración. Aquí no estuvo disponible.'],
    gns3vm: ['GNS3 VM', 'Una máquina virtual que GNS3 ofrece para correr los equipos emulados con aceleración.'],
    vmnet1: ['VMnet1 · host-only', 'Una red virtual de VMware que solo conecta la VM con la propia PC. Sin DHCP y sin salida a Internet: el laboratorio queda aislado.'],
    cloud: ['Nodo Cloud', 'Un nodo de GNS3 que conecta un puerto del switch emulado con una tarjeta de red real o virtual de Windows.'],
    wireshark: ['Wireshark y tshark', 'Programas que capturan el tráfico de un cable y muestran cada trama. tshark es la versión de consola.'],
    pcapng: ['.pcapng', 'El archivo donde se guarda una captura de tráfico. Se abre con Wireshark.'],
    scapy: ['Scapy', 'Una biblioteca de Python para fabricar y enviar paquetes a medida.'],
    dnsmasq: ['dnsmasq', 'Un servidor DHCP y DNS pequeño. Kali lo usó como servidor DHCP falso.'],
    yersinia: ['yersinia', 'Una herramienta de ataques de capa 2. Puede hacerse pasar por un switch y negociar un troncal por DTP.'],
    macof: ['macof', 'Una herramienta que envía miles de tramas con MAC de origen al azar para intentar llenar la tabla MAC.'],
    arpspoof: ['arpspoof', 'Una herramienta clásica de ARP spoofing. Envía una respuesta falsa cada 2 segundos.'],
    macflood: ['MAC flooding', 'Llenar la tabla MAC del switch con MAC falsas. En hardware, el switch lleno empieza a copiar el tráfico por todos los puertos.'],
    dtag: ['Double tagging', 'Una trama con dos etiquetas 802.1Q. El primer switch quita la de afuera y el segundo entrega la trama en la VLAN de la etiqueta de adentro.'],
    portsec: ['port-security', 'Limita cuántas MAC puede usar un puerto del switch.'],
    restapi: ['API REST', 'Una forma de controlar un programa por la red con peticiones web. GNS3 la ofrece para encender nodos y leer su estado.'],
    configreplace: ['configure replace', 'Un comando del switch que vuelve a la configuración guardada. Así cada ataque empieza desde la misma base.'],
    ulm: ['Monitor Mode ULM', 'El modo en que VMware corre encima del hipervisor de Windows. En ese modo no puede ofrecer VT-x a sus VMs.'],
    arpspoofing: ['ARP spoofing', 'Enviar respuestas ARP falsas para que un equipo anote la MAC del atacante en lugar de la del gateway. Desde ahí, su tráfico pasa por el atacante. Defensa: DAI.'],
    dhcpspoofing: ['DHCP spoofing', 'Montar un servidor DHCP falso que responde antes que el legítimo. La víctima recibe del atacante su IP, su gateway y su DNS. Defensa: DHCP snooping.'],
    vlanhop: ['VLAN hopping · salto de VLAN', 'Llegar a una VLAN a la que no se pertenece sin pasar por el gateway ni por su ACL. Tiene dos técnicas: switch spoofing y double tagging.'],
    switchspoof: ['Switch spoofing', 'El atacante se hace pasar por un switch y negocia por DTP que su puerto se vuelva troncal. Con el troncal envía tramas etiquetadas en cualquier VLAN. Defensa: switchport mode access + nonegotiate.'],
    dot1x: ['802.1X · control de acceso por puerto', 'Antes de dejar pasar tráfico, el switch le pide credenciales al equipo (usuario o certificado) y las verifica con un servidor de autenticación. Responde a quién se conecta, no solo a qué envía.'],
    packettracer: ['Cisco Packet Tracer', 'El simulador de redes de Cisco para aprender y diseñar. Imita los equipos con su propio modelo: no corre el sistema real del switch ni se conecta con máquinas externas como Kali.'],
    simulador: ['Simulador', 'Un programa que imita el comportamiento de un equipo con un modelo propio. Lo que no está en el modelo, no ocurre.'],
    emulador: ['Emulador', 'Un programa que ejecuta el software real de un equipo dentro de otra máquina. El switch emulado corre el sistema operativo propio de Cisco.'],
    vm: ['VM · máquina virtual', 'Una computadora completa, con su propio sistema operativo, que corre como un programa dentro de otra.'],
    virtualbox: ['VirtualBox', 'Un programa gratuito de Oracle para correr máquinas virtuales. Es la alternativa habitual a VMware.'],
    python: ['Python', 'El lenguaje de programación de los scripts del proyecto: automatizan el laboratorio y fabrican los paquetes de los ataques con Scapy.'],
    git: ['Git', 'Un sistema de control de versiones: guarda cada cambio del proyecto (commit) con su autor y su fecha.'],
    commit: ['Commit', 'Un cambio guardado en Git, con su descripción, su autor y su fecha. La lista de commits es la historia del trabajo.'],
    readme: ['README', 'El archivo de entrada de un repositorio: explica qué hay en él y cómo usarlo.'],
    gi: ['Gi0/0 · Gi0/1 · Gi0/2', 'Los nombres de los puertos del switch: GigabitEthernet 0/0, 0/1 y 0/2. PC1 está en Gi0/0, Kali en Gi0/1 y SRV20 en Gi0/2.'],
    pc1: ['PC1 · la víctima', 'Una VPCS en la VLAN 10, puerto Gi0/0. Recibe su IP por DHCP: 10.0.10.11, con gateway 10.0.10.1.'],
    srv20: ['SRV20 · el servidor', 'Una VPCS en la VLAN 20, puerto Gi0/2, con IP fija 10.0.20.11. Es lo que la ACL protege.'],
    sw1: ['SW1 · el switch', 'Un Cisco IOSvL2 15.2 emulado en GNS3. Separa las VLAN 10 y 20, es el gateway de ambas (10.0.10.1 y 10.0.20.1) y es el servidor DHCP legítimo.'],
    ipfija: ['IP fija', 'Una IP escrita a mano en el equipo, sin pedirla por DHCP. Por eso no aparece en el binding de DHCP snooping, y DAI no la reconoce.'],
    firewall: ['Firewall', 'Un equipo o programa que filtra el tráfico entre redes con reglas de capa 3 o superiores. No ve lo que pasa dentro de una misma red local.'],
    pfilt: ['Packet filtered', 'La respuesta del gateway cuando una ACL descarta un paquete: el ping no falló por falta de conexión, sino porque una regla lo bloqueó.'],
    dropped: ['Dropped', 'El contador del switch de paquetes descartados por una defensa, como DAI o DHCP snooping.'],
    fase0: ['Fase 0', 'La validación previa: probar en la imagen del switch las 13 funciones que usarían los ataques, antes de atacar.'],
    lbase: ['Línea base', 'El estado normal de la red, comprobado antes de cada ataque. Contra él se mide el efecto del ataque y de la defensa.'],
    cisco: ['Cisco', 'El fabricante de equipos de red cuyo sistema operativo (IOS) corre el switch del laboratorio. DTP es un protocolo propio de Cisco.']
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
    'red-acl': { it: [{ p: 'pcSrv', c: 'grn', t: 0, d: 2.4, lb: 'ping de PC1' }, { p: 'kaliAcl', c: 'cor', t: .6, d: 1.6, lb: 'ping de Kali' }], x: [[500, 126, 'cor']],
      l: [[690, 300, 'PC1 pasa', 'grn'], [210, 300, 'Kali queda en la ACL', 'cor']],
      info: '<b>Con la <dfn data-g="acl">ACL</dfn>.</b> <dfn data-g="pc1">PC1</dfn> (<dfn data-g="ip">IP</dfn> del <dfn data-g="pool">pool</dfn>) llega a <dfn data-g="srv20">SRV20</dfn> pasando por el <dfn data-g="gateway">gateway</dfn>. <dfn data-g="kali">Kali</dfn> (.66) es bloqueada en la <dfn data-g="acl">ACL</dfn>.' },
    'red-sin': { it: [{ p: 'pcSrv', c: 'grn', t: 0, d: 2.4, lb: 'ping de PC1' }, { p: 'kaliSrv', c: 'cor', t: .6, d: 2.4, lb: 'ping de Kali' }],
      info: '<b>Si no hubiera <dfn data-g="acl">ACL</dfn>.</b> <dfn data-g="kali">Kali</dfn> llegaría a <dfn data-g="srv20">SRV20</dfn> simplemente por el <dfn data-g="gateway">gateway</dfn>. Un <dfn data-g="ping">ping</dfn> exitoso no probaría ningún salto de <dfn data-g="vlan">VLAN</dfn>: sería un falso positivo.' },
    'arp-normal': { it: [{ p: 'pcSvi', c: 'amb', t: 0, d: 1.4, lb: 'ARP request' }, { p: 'pcKali', c: 'amb', t: 0, d: 1.8 }, { p: 'sviPc', c: 'grn', t: 1.9, d: 1.4, lb: 'ARP reply' }],
      info: '<b>Normal.</b> <dfn data-g="pc1">PC1</dfn> pregunta a todos (llega también a <dfn data-g="kali">Kali</dfn>). Responde el <dfn data-g="gateway">gateway</dfn> con su <dfn data-g="mac">MAC</dfn> real.' },
    'arp-ataque': { it: [{ p: 'kaliPc', c: 'cor', t: 0, d: 1.3, lb: 'ARP reply falso' }, { p: 'kaliSvi', c: 'cor', t: .3, d: 1 }, { p: 'kaliPc', c: 'cor', t: 1.4, d: 1.3 }, { p: 'pcKali', c: 'amb', t: 2.9, d: 1.6, lb: 'ping a SRV20' }, { p: 'kaliSrv', c: 'amb', t: 4.5, d: 2, lb: 'reenviado' }],
      info: '<b>Ataque.</b> <dfn data-g="kali">Kali</dfn> le dice a <dfn data-g="pc1">PC1</dfn> que ella es el <dfn data-g="gateway">gateway</dfn>, y al <dfn data-g="gateway">gateway</dfn> que ella es <dfn data-g="pc1">PC1</dfn>. El tráfico de <dfn data-g="pc1">PC1</dfn> pasa por <dfn data-g="kali">Kali</dfn>.' },
    'arp-defensa': { it: [{ p: 'kaliPort', c: 'cor', t: 0, d: 1, lb: 'ARP falso' }, { p: 'kaliPort', c: 'cor', t: 1.2, d: 1 }, { p: 'pcSrv', c: 'grn', t: .4, d: 2.4, lb: 'ping directo' }], x: [[500, 258, 'grn']],
      l: [[540, 300, 'DAI descarta', 'grn']],
      info: '<b>Con <dfn data-g="dai">DAI</dfn>.</b> Las respuestas falsas de <dfn data-g="kali">Kali</dfn> mueren en su <dfn data-g="puerto">puerto</dfn>. <dfn data-g="pc1">PC1</dfn> vuelve a hablar directo con el <dfn data-g="gateway">gateway</dfn>.' },
    'dhcp-normal': { it: [{ p: 'pcSvi', c: 'amb', t: 0, d: 1.4, lb: 'DISCOVER' }, { p: 'sviPc', c: 'grn', t: 1.6, d: 1.4, lb: 'OFFER .11' }],
      info: '<b>Normal.</b> <dfn data-g="pc1">PC1</dfn> pide una <dfn data-g="ip">IP</dfn> a toda la red y el <dfn data-g="switch">switch</dfn> le ofrece 10.0.10.11.' },
    'dhcp-ataque': { it: [{ p: 'pcSvi', c: 'amb', t: 0, d: 1.2, lb: 'DISCOVER' }, { p: 'pcKali', c: 'amb', t: 0, d: 1.2 }, { p: 'kaliPc', c: 'cor', t: 1.3, d: 1, lb: 'OFFER .113 · gw .66' }, { p: 'sviPc', c: 'grn', t: 2, d: 1.4, lb: 'OFFER .11, tarde' }],
      info: '<b>Ataque.</b> La oferta de <dfn data-g="kali">Kali</dfn> llega antes, y <dfn data-g="pc1">PC1</dfn> se queda con la primera.' },
    'dhcp-defensa': { it: [{ p: 'pcSvi', c: 'amb', t: 0, d: 1.3, lb: 'DISCOVER' }, { p: 'sviPc', c: 'grn', t: 1.5, d: 1.3, lb: 'OFFER .11' }, { p: 'kaliPort', c: 'cor', t: .5, d: 1, lb: 'OFFER falsa' }], x: [[500, 258, 'grn']],
      l: [[540, 300, 'puerto no confiable', 'grn']],
      info: '<b>Con <dfn data-g="snooping">snooping</dfn>.</b> La petición ya no llega a <dfn data-g="kali">Kali</dfn>, y su oferta se descarta.' },
    'vlan-normal': { it: [{ p: 'kaliAcl', c: 'cor', t: 0, d: 1.6, lb: 'ping a 10.0.20.11' }], x: [[500, 126, 'cor']],
      l: [[230, 300, 'Packet filtered', 'cor']],
      info: '<b>Antes.</b> <dfn data-g="kali">Kali</dfn> intenta llegar a <dfn data-g="srv20">SRV20</dfn> por el <dfn data-g="gateway">gateway</dfn> y la <dfn data-g="acl">ACL</dfn> la bloquea.' },
    'vlan-ataque': { trunk: true, it: [{ p: 'kaliPort', c: 'cor', t: 0, d: .9, lb: 'DTP' }, { p: 'kaliL2', c: 'tur', t: 1.2, d: 2, lb: '802.1Q · VLAN 20' }, { p: 'kaliL2', c: 'tur', t: 2.2, d: 2 }],
      info: '<b>Ataque.</b> El <dfn data-g="puerto">puerto</dfn> de <dfn data-g="kali">Kali</dfn> se volvió <dfn data-g="troncal">troncal</dfn>. <dfn data-g="kali">Kali</dfn> llega a <dfn data-g="srv20">SRV20</dfn> por dentro del <dfn data-g="switch">switch</dfn>, sin pasar por la <dfn data-g="acl">ACL</dfn>.' },
    'vlan-defensa': { it: [{ p: 'kaliPort', c: 'cor', t: 0, d: 1, lb: 'DTP' }, { p: 'kaliPort', c: 'cor', t: 1.2, d: 1 }], x: [[500, 258, 'grn']],
      l: [[540, 300, 'sin troncal', 'grn']],
      info: '<b>Con <dfn data-g="access">access</dfn> + <dfn data-g="nonegotiate">nonegotiate</dfn>.</b> El <dfn data-g="puerto">puerto</dfn> ya no negocia. <dfn data-g="kali">Kali</dfn> sigue siendo un PC normal de la <dfn data-g="vlan">VLAN</dfn> 10.' }
  };
  var NODE = {
    pc: '<b><dfn data-g="pc1">PC1</dfn> · víctima.</b> <dfn data-g="vpcs">VPCS</dfn>, cliente <dfn data-g="dhcp">DHCP</dfn>. <dfn data-g="ip">IP</dfn> 10.0.10.11, <dfn data-g="mac">MAC</dfn> 00:50:79:66:68:00, <dfn data-g="puerto">puerto</dfn> <dfn data-g="gi">Gi0/0</dfn>, <dfn data-g="vlan">VLAN</dfn> 10.',
    kali: '<b><dfn data-g="kali">Kali</dfn> · atacante.</b> <dfn data-g="vm">VM</dfn> en <dfn data-g="vmware">VMware</dfn> con <dfn data-g="ipfija">IP fija</dfn>. <dfn data-g="ip">IP</dfn> 10.0.10.66, <dfn data-g="mac">MAC</dfn> 00:50:56:00:10:66, <dfn data-g="puerto">puerto</dfn> <dfn data-g="gi">Gi0/1</dfn> en <dfn data-g="dynauto">dynamic auto</dfn>, <dfn data-g="vlan">VLAN</dfn> 10.',
    srv: '<b><dfn data-g="srv20">SRV20</dfn> · servidor.</b> <dfn data-g="vpcs">VPCS</dfn> con <dfn data-g="ipfija">IP fija</dfn>. <dfn data-g="ip">IP</dfn> 10.0.20.11, <dfn data-g="mac">MAC</dfn> 00:50:79:66:68:01, <dfn data-g="puerto">puerto</dfn> <dfn data-g="gi">Gi0/2</dfn>, <dfn data-g="vlan">VLAN</dfn> 20.',
    sw: '<b><dfn data-g="sw1">SW1</dfn> · <dfn data-g="cisco">Cisco</dfn> <dfn data-g="iosvl2">IOSvL2</dfn> 15.2.</b> <dfn data-g="gateway">Gateway</dfn> de la <dfn data-g="vlan">VLAN</dfn> 10 (10.0.10.1, <dfn data-g="mac">MAC</dfn> 0c:e4:57:77:80:0a) y de la <dfn data-g="vlan">VLAN</dfn> 20 (10.0.20.1). Servidor <dfn data-g="dhcp">DHCP</dfn> de .11 a .63.',
    acl: '<b><dfn data-g="acl">ACL</dfn> POLITICA_VLAN10.</b> Solo las <dfn data-g="ip">IP</dfn> de .0 a .63 llegan enrutadas a la <dfn data-g="vlan">VLAN</dfn> 20. <dfn data-g="kali">Kali</dfn> (.66) queda fuera.'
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
      if (!ks.length) { tb.innerHTML = '<tr class="empty"><td colspan="2">vacía, el switch aún no vio ninguna trama</td></tr>'; return; }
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
      var learned = wasNew ? 'Anota <b>…' + H[from].mac.slice(-2) + '</b> en el puerto ' + H[from].port + '. ' : '';
      msg.innerHTML = learned + (bc ? 'Es para todos: <b>sale por todos los puertos</b>.'
        : known ? 'Conoce el destino: <b>solo al puerto ' + H[to].port + '</b>.'
          : 'No conoce el destino: <b>sale por todos los puertos</b>.');
    }
    $$('[data-ft]', lab).forEach(function (b) {
      b.addEventListener('click', function () {
        ft = b.dataset.ft; sel = null;
        $$('[data-ft]', lab).forEach(function (x) { x.classList.toggle('on', x === b); });
        $$('.hostbtn', lab).forEach(function (x) { x.classList.remove('sel'); });
        msg.innerHTML = 'Haz clic en el equipo que envía.';
      });
    });
    $$('.hostbtn', lab).forEach(function (h) {
      h.addEventListener('click', function () {
        var k = h.dataset.h;
        if (ft === 'bc') { send(k, null); return; }
        if (!sel) { sel = k; msg.innerHTML = 'Ahora haz clic en el destino.'; h.classList.add('sel'); return; }
        if (sel === k) return;
        $$('.hostbtn', lab).forEach(function (x) { x.classList.remove('sel'); });
        send(sel, k); sel = null;
      });
    });
    $('#labreset').addEventListener('click', function () { learned = {}; sel = null; row(); msg.innerHTML = 'Haz clic en el equipo que envía.'; });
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
      box.innerHTML = '<div class="tb"><i></i><i></i><i></i><span>' + esc(k) + ' · clic para cerrar</span></div><pre>' + lines.join('\n') + '</pre>';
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
