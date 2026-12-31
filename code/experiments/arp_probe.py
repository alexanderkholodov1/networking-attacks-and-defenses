import sys, time, re; sys.path.insert(0, '.')
from sw import *
import kali
pc1 = VP('PC1')

def gw():
    a = pc1.run('show arp'); m = re.search(r'([0-9a-f:]{17})\s+10\.0\.10\.1\b', a); return m.group(1) if m else None

# Technique B: forged ARP *request* (sender = 10.0.10.1 with Kali MAC), every 0.2 s
kali.to_guest(__file__.replace('arp_probe.py', 'req.py'), '/tmp/req.py')
for tec, script in [('request', '/tmp/req.py request'), ('reply-rapido', '/tmp/req.py reply')]:
    pc1.run('clear arp')
    kali.background(f'python3 {script}', f'/tmp/{tec}.log')
    time.sleep(3)
    pc1.run('ping 10.0.10.1 -c 2')
    r1 = gw(); time.sleep(5); r2 = gw()
    kali.run('pkill -f /tmp/req.py; true')
    print(tec, 'gw en PC1:', r1, r2)
    time.sleep(3)
pc1.run('clear arp')
