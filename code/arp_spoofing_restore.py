import sys, time; sys.path.insert(0, '.')
from sw import *
import kali
s = SW(); s.quiet(); pc1 = VP('PC1')
CAP = 'evidence/arp_spoofing/'
kali.run('pkill -f arp_mitm.py; echo 0 > /proc/sys/net/ipv4/ip_forward; true')
rr = s.replace_base(); s.quiet(); s.show('clear arp-cache'); pc1.run('clear arp')
R = block('SW1# configure replace nvram:startup-config force', rr)
R += block('SW1# show running-config | include snooping|inspection (empty = baseline)', s.show('show running-config | include snooping|inspection'))
R += block('PC1> ping 10.0.20.11 -c 5 (baseline restored)', pc1.run('ping 10.0.20.11 -c 5', timeout=120))
R += block('PC1> show arp', pc1.run('show arp'))
R += block('SW1# show ip arp 10.0.10.11', s.show('show ip arp 10.0.10.11'))
R += block('kali$ ping -c3 10.0.10.1 (Kali regains connectivity)', kali.run('ping -c3 -W2 10.0.10.1'))
save_text(CAP + '07_restore.txt', R)
print(R)
