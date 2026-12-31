import sys, time, re, subprocess, os; sys.path.insert(0, '.')
from sw import *
from lab import start_capture, stop_capture, TSHARK
import kali

CAP = 'evidence/dhcp_spoofing/'
EDIT = r"C:\Program Files\Wireshark\editcap.exe"
s = SW(); s.quiet(); pc1 = VP('PC1')
kali.to_guest(os.path.join(REPO, 'scenarios', 'dhcp_spoofing', 'rogue-dnsmasq.conf'), '/home/kali/rogue-dnsmasq.conf')
log = []


def note(t):
    t = time.strftime('%H:%M:%S ') + t; print(t, flush=True); log.append(t)


def pcap_to_repo(src, rel):
    subprocess.run([EDIT, '-F', 'pcapng', src, os.path.join(REPO, rel)], check=True)


def dhcp_table(pcap):
    return subprocess.run([TSHARK, '-r', pcap, '-Y', 'dhcp', '-T', 'fields', '-E', 'header=y',
                           '-e', 'frame.number', '-e', 'eth.src', '-e', 'dhcp.option.dhcp',
                           '-e', 'dhcp.ip.your', '-e', 'dhcp.option.router', '-e', 'dhcp.option.dhcp_server_id'],
                          capture_output=True, text=True).stdout


def attempt(tag):
    pc1.run('clear ip')
    d = pc1.run('ip dhcp', timeout=120)
    sh = pc1.run('show ip')
    ip = re.search(r'IP/MASK\s*:\s*(\S+)', sh).group(1)
    srv = re.search(r'DHCP SERVER\s*:\s*(\S+)', sh)
    gwy = re.search(r'GATEWAY\s*:\s*(\S+)', sh).group(1)
    srv = srv.group(1) if srv else '-'
    who = 'rogue (Kali)' if srv == '10.0.10.66' else ('legitimate (SW1)' if srv == '10.0.10.1' and not ip.startswith('0.') else 'none')
    note(f'{tag}: ip dhcp -> {d.splitlines()[1] if len(d.splitlines()) > 1 else d} | IP {ip} GW {gwy} DHCP SERVER {srv} => {who}')
    return who, f'{d}\n{sh}'


# ---------- Step 1 ----------
save_text(CAP + '01_legitimate_lease.txt', block('PC1> show ip (legitimate lease)', pc1.run('show ip')))

# ---------- Step 2: illegitimate server ----------
test = kali.run('dnsmasq --test -C /home/kali/rogue-dnsmasq.conf')
kali.background('dnsmasq -C /home/kali/rogue-dnsmasq.conf -d', '/tmp/dnsmasq.log'); time.sleep(4)
note('dnsmasq --test: ' + test.strip().splitlines()[0])
start_capture('SW1', 'PC1', 'dhcp_rogue.pcap'); time.sleep(2)
G = ''
res_a = []
for i in range(1, 6):
    w, txt = attempt(f'2a attempt {i} (both servers)'); res_a.append(w); G += block(f'2a - attempt {i}: {w}', txt)
used_2b = False
res_b = []
if res_a.count('rogue (Kali)') == 0:
    used_2b = True
    s.config(['no service dhcp'])
    for i in range(1, 6):
        w, txt = attempt(f'2b attempt {i} (legitimate DHCP off)'); res_b.append(w); G += block(f'2b - attempt {i}: {w}', txt)

# ---------- Step 3: effect ----------
eff = block('PC1> show ip (attacker lease)', pc1.run('show ip'))
eff += block('PC1> ping 10.0.20.11 -c 3 (the fake gateway does not forward)', pc1.run('ping 10.0.20.11 -c 3', timeout=90))
time.sleep(2); p = stop_capture('SW1', 'PC1')
save_text(CAP + '03_pc1_fake_gateway.txt', G + eff)
save_text(CAP + '02_dnsmasq_log.txt', block('kali: dnsmasq -C rogue-dnsmasq.conf -d (log)', kali.run('cat /tmp/dnsmasq.log')))
pcap_to_repo(p, 'evidence/dhcp_spoofing/dhcp_rogue.pcapng')
save_text(CAP + '02b_dora_tshark.txt', block('tshark -r dhcp_rogue.pcapng -Y dhcp (SW1 Gi0/0 <-> PC1 link); type 1=DISCOVER 2=OFFER 3=REQUEST 5=ACK', dhcp_table(p)))

# ---------- Step 4: defense ----------
rr = s.replace_base()
errs = s.config(['ip dhcp snooping', 'ip dhcp snooping vlan 10', 'no ip dhcp snooping information option',
                 'interface GigabitEthernet0/1', 'ip dhcp snooping limit rate 10', 'exit'])
D = block('configure replace (service dhcp back) + snooping (errors)', str(errs or 'none'))
D += block('SW1# show ip dhcp snooping', s.show('show ip dhcp snooping'))

# ---------- Step 5: repeat ----------
start_capture('SW1', 'PC1', 'dhcp_post_defense.pcap'); start_capture('SW1', 'KALI', 'dhcp_kali_post.pcap'); time.sleep(2)
H = ''; res_d = []
for i in range(1, 6):
    w, txt = attempt(f'5 attempt {i} (with DHCP snooping)'); res_d.append(w); H += block(f'with defense - attempt {i}: {w}', txt)
H += block('PC1> ping 10.0.20.11 -c 5 (legitimate connectivity with the defense)', pc1.run('ping 10.0.20.11 -c 5', timeout=120))
time.sleep(2); p1 = stop_capture('SW1', 'PC1'); p2 = stop_capture('SW1', 'KALI')
save_text(CAP + '05_lease_recovered.txt', H)
lg = [l for l in s.show('show logging | include DHCP_SNOOPING').splitlines() if 'DHCP_SNOOPING' in l]
D += block(f'SW1# show logging | include DHCP_SNOOPING (total {len(lg)}; last 6)', '\n'.join(lg[-6:]))
D += block('SW1# show ip dhcp snooping statistics', s.show('show ip dhcp snooping statistics'))
D += block('SW1# show ip dhcp snooping binding', s.show('show ip dhcp snooping binding'))
D += block('kali: dnsmasq still offering (last log lines)', kali.run('tail -8 /tmp/dnsmasq.log'))
D += block('tshark DHCP on PC1 link with the defense (only the switch should appear)', dhcp_table(p1))
D += block('tshark DHCP on Kali link with the defense (Kali keeps sending OFFER)', dhcp_table(p2))
save_text(CAP + '04_snooping_drop.txt', D)
pcap_to_repo(p1, 'evidence/dhcp_spoofing/dhcp_post_defense.pcapng')

# ---------- Step 6 ----------
kali.run('pkill dnsmasq; true')
rr = s.replace_base()
R = block('SW1# configure replace nvram:startup-config force', rr)
w, txt = attempt('restore')
R += block('PC1 lease after restore', txt)
R += block('SW1# show running-config | include snooping|service dhcp', s.show('show running-config | include snooping|service dhcp'))
save_text(CAP + '06_restore.txt', R)
note(f'METRICS 2a (both): {res_a}')
note(f'METRICS 2b used={used_2b}: {res_b}')
note(f'METRICS with defense: {res_d}')
save_text(CAP + '00_run_summary.txt', '\n'.join(log))
