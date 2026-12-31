import sys, time; sys.path.insert(0, '.')
from sw import *
import kali
s = SW(); pc1 = VP('PC1')
A = block('show version (extracto)', s.show('show version | include IOS|uptime|Version'))
A += block('show vlan brief', s.show('show vlan brief'))
A += block('show interfaces Gi0/0 switchport', s.show('show interfaces GigabitEthernet0/0 switchport'))
A += block('show interfaces Gi0/1 switchport', s.show('show interfaces GigabitEthernet0/1 switchport'))
save_text('evidence/phase0/01_show_version.txt', block('show version', s.show('show version')))
save_text('evidence/phase0/02_vlan_and_ports.txt', A)

B = block('Kali: ping to SRV20 (must be filtered by the ACL)', kali.run('ping -c3 -W2 10.0.20.11'))
B += block('PC1: ping to SRV20 (authorized)', pc1.run('ping 10.0.20.11 -c 3'))
B += block('show ip route connected', s.show('show ip route connected'))
B += block('show ip access-lists POLITICA_VLAN10', s.show('show ip access-lists POLITICA_VLAN10'))
B += block('show ip dhcp binding', s.show('show ip dhcp binding'))
save_text('evidence/phase0/03_routing_acl_dhcp.txt', B)

C = block('Temporary activation of snooping + DAI', '\n'.join(f'{a} -> {b}' for a, b in s.config([
    'ip dhcp snooping', 'ip dhcp snooping vlan 10', 'no ip dhcp snooping information option', 'ip arp inspection vlan 10'])) or 'no errors')
C += block('PC1: clear ip', pc1.run('clear ip'))
C += block('PC1: ip dhcp', pc1.run('ip dhcp', timeout=120))
time.sleep(3)
C += block('show ip dhcp snooping', s.show('show ip dhcp snooping'))
C += block('show ip dhcp snooping binding', s.show('show ip dhcp snooping binding'))
C += block('show ip arp inspection vlan 10', s.show('show ip arp inspection vlan 10'))
save_text('evidence/phase0/04_snooping_dai.txt', C)

D = block('show port-security', s.show('show port-security'))
D += block('show mac address-table count', s.show('show mac address-table count'))
save_text('evidence/phase0/05_portsecurity_mac.txt', D)

s.c.s.sendall(b'configure replace nvram:startup-config force\r')
R = clean(s.c.until(r'SW1#\s*$', timeout=180))
R += '\n' + s.show('show running-config | include snooping|inspection')
save_text('evidence/phase0/06_configure_replace.txt', block('configure replace nvram:startup-config force', R))
print(open(REPO + r'\evidence\phase0\04_snooping_dai.txt', encoding='utf-8').read())
print(R[-1500:])
