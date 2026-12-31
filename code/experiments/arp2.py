import sys, time, re, subprocess, os; sys.path.insert(0, '.')
from sw import *
from lab import start_capture, stop_capture, TSHARK
import kali

CAP = 'ataques/arp_spoofing/capturas/'
EDIT = r"C:\Program Files\Wireshark\editcap.exe"
KALI_MAC = '00:50:56:00:10:66'
s = SW(); s.quiet(); pc1 = VP('PC1')
kali.to_guest(os.path.join(REPO, 'ataques', 'arp_spoofing', 'arp_mitm.py'), '/home/kali/arp_mitm.py')
log = []


def note(t):
    t = time.strftime('%H:%M:%S ') + t; print(t, flush=True); log.append(t)


def pcap_to_repo(src, rel):
    subprocess.run([EDIT, '-F', 'pcapng', src, os.path.join(REPO, rel)], check=True)


def icmp_table(pcap):
    return subprocess.run([TSHARK, '-r', pcap, '-Y', 'icmp', '-T', 'fields', '-E', 'header=y',
                           '-e', 'frame.number', '-e', 'eth.src', '-e', 'eth.dst', '-e', 'ip.src',
                           '-e', 'ip.dst', '-e', 'icmp.type', '-e', 'icmp.seq'], capture_output=True, text=True).stdout


def gw_mac():
    a = pc1.run('show arp')
    m = re.search(r'([0-9a-f:]{17})\s+10\.0\.10\.1\b', a)
    return (m.group(1) if m else None), a


def start_attack():
    kali.run('echo 1 > /proc/sys/net/ipv4/ip_forward; sysctl -qw net.ipv4.conf.all.send_redirects=0 net.ipv4.conf.eth0.send_redirects=0')
    kali.background('python3 -u /home/kali/arp_mitm.py', '/tmp/arp_mitm.log')


def stop_attack():
    kali.run('pkill -INT -f arp_mitm.py; sleep 4; pkill -f arp_mitm.py; true')


# ---------- Step 1 ----------
pc1.run('ping 10.0.10.1 -c 1')
B = block('PC1> show ip', pc1.run('show ip'))
B += block('PC1> show arp (before)', gw_mac()[1])
B += block('SW1# show ip arp 10.0.10.11 (before)', s.show('show ip arp 10.0.10.11'))
B += block('SW1# show interfaces Vlan10 | include bia (MAC del gateway)', s.show('show interfaces Vlan10 | include bia'))
B += block('kali$ ip link show eth0 (MAC de Kali)', kali.run('ip link show eth0', sudo=False))
save_text(CAP + '01_baseline_arp.txt', B)

# ---------- Step 2-3: attempt 1, WITHOUT flushing PC1 cache (natural expiry) ----------
start_attack(); t0 = time.time(); mac = None
while time.time() - t0 < 200:
    time.sleep(10)
    mac, a = gw_mac()
    if mac == KALI_MAC:
        break
note(f'attempt 1 (natural expiry): gw on PC1 = {mac} after {int(time.time() - t0)} s')
start_capture('SW1', 'KALI', 'arp_mitm.pcap'); time.sleep(2)
ping = pc1.run('ping 10.0.20.11 -c 5', timeout=120)
mac1, arp1 = gw_mac()
swarp1 = s.show('show ip arp 10.0.10.11')
time.sleep(2); p = stop_capture('SW1', 'KALI')
E = block('kali: arp_mitm.py log', kali.run('cat /tmp/arp_mitm.log'))
E += block(f'Time to poison PC1 without intervention: {int(time.time() - t0)} s (the VPCS ARP entry expires at 120 s)', '')
E += block('PC1> ping 10.0.20.11 -c 5 (during the MITM)', ping)
E += block('PC1> show arp (during the attack)', arp1)
E += block('SW1# show ip arp 10.0.10.11 (during the attack)', swarp1)
save_text(CAP + '03_poisoned_tables.txt', E)
pcap_to_repo(p, 'evidencia/arp_mitm.pcapng')
save_text(CAP + '02_mitm_icmp_tshark.txt', block('tshark -r arp_mitm.pcapng -Y icmp (SW1 Gi0/1 <-> KALI link)', icmp_table(p)))
res_sin = [mac1 == KALI_MAC]
stop_attack(); time.sleep(3); pc1.run('clear arp'); s.show('clear arp-cache')

# ---------- attempts 2 and 3 no defense ----------
for i in (2, 3):
    start_attack(); time.sleep(6)
    pc1.run('clear arp'); time.sleep(3)
    pc1.run('ping 10.0.10.1 -c 1'); m, _ = gw_mac(); res_sin.append(m == KALI_MAC)
    note(f'attempt {i} no defense: gw on PC1 = {m}')
    stop_attack(); time.sleep(3); pc1.run('clear arp'); s.show('clear arp-cache')

# ---------- Step 4: defense with the attack running ----------
start_attack(); time.sleep(8)
errs = s.config(['ip dhcp snooping', 'ip dhcp snooping vlan 10', 'no ip dhcp snooping information option',
                 'ip arp inspection vlan 10'])
D = block('DAI configuration applied (errors)', str(errs or 'none'))
D += block('PC1> clear ip', pc1.run('clear ip'))
D += block('PC1> ip dhcp', pc1.run('ip dhcp', timeout=120))
s.show('clear arp-cache'); time.sleep(3)
D += block('SW1# show ip dhcp snooping binding', s.show('show ip dhcp snooping binding'))
D += block('SW1# show ip arp inspection vlan 10', s.show('show ip arp inspection vlan 10'))
save_text(CAP + '04_defense_config.txt', D)
s.show('clear ip arp inspection statistics')

# ---------- Step 5: repeat the same test ----------
res_con = []
for i in (1, 2, 3):
    pc1.run('clear arp'); time.sleep(3)
    pc1.run('ping 10.0.10.1 -c 1'); m, _ = gw_mac(); res_con.append(m == KALI_MAC)
    note(f'attempt {i} with defense: gw on PC1 = {m}')
start_capture('SW1', 'KALI', 'arp_post_defense.pcap'); time.sleep(2)
ping2 = pc1.run('ping 10.0.20.11 -c 5', timeout=120)
mac2, arp2 = gw_mac()
time.sleep(2); p2 = stop_capture('SW1', 'KALI')
P5 = block('PC1> ping 10.0.20.11 -c 5 (con DAI)', ping2)
P5 += block('PC1> show arp (con DAI)', arp2)
P5 += block('SW1# show ip arp 10.0.10.11 (con DAI)', s.show('show ip arp 10.0.10.11'))
t = icmp_table(p2)
P5 += block('tshark -Y icmp on Kali link with DAI (header only = no PC1 ICMP passed through Kali)', t)
P5 += block('kali$ ping -c3 10.0.10.1 (side effect: Kali has a static IP, no binding)', kali.run('ping -c3 -W2 10.0.10.1'))
save_text(CAP + '06_post_defense.txt', P5)
pcap_to_repo(p2, 'evidencia/arp_post_defense.pcapng')
S = block('SW1# show ip arp inspection statistics vlan 10', s.show('show ip arp inspection statistics vlan 10'))
lg = [l for l in s.show('show logging | include SW_DAI').splitlines() if 'SW_DAI' in l]
S += block(f'SW1# show logging | include SW_DAI  (total lines: {len(lg)}; showing the last 8)', '\n'.join(lg[-8:]))
save_text(CAP + '05_dai_stats_drop.txt', S)

# ---------- Step 6 ----------
sent = kali.run("grep -o '[0-9]* fake ARP replies' /tmp/arp_mitm.log | tail -1")
stop_attack(); kali.run('echo 0 > /proc/sys/net/ipv4/ip_forward')
rr = s.replace_base(); s.show('clear arp-cache'); pc1.run('clear arp')
R = block('SW1# configure replace nvram:startup-config force', rr)
R += block('SW1# show running-config | include snooping|inspection (empty = baseline)', s.show('show running-config | include snooping|inspection'))
R += block('PC1> ping 10.0.20.11 -c 5 (baseline restored)', pc1.run('ping 10.0.20.11 -c 5', timeout=120))
R += block('kali$ ping -c3 10.0.10.1 (Kali recupera conectividad)', kali.run('ping -c3 -W2 10.0.10.1'))
save_text(CAP + '07_restore.txt', R)
note(f'METRICS: no defense {sum(res_sin)}/3 PC1 poisonings; with defense {sum(res_con)}/3')
note(f'last arp_mitm.py counter: {sent.strip()}')
save_text(CAP + '00_run_summary.txt', '\n'.join(log))
