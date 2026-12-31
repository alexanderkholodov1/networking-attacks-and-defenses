import sys, time, subprocess, os; sys.path.insert(0, '.')
from sw import *
from lab import start_capture, stop_capture, TSHARK
import kali

CAP = 'ataques/dhcp_spoofing/capturas/'
s = SW(); s.quiet()
kali.to_guest(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'offer.py'), '/tmp/offer.py')


def offers_on_pc1(pcap):
    return subprocess.run([TSHARK, '-r', pcap, '-Y', 'dhcp.option.dhcp == 2', '-T', 'fields', '-E', 'header=y',
                           '-e', 'frame.number', '-e', 'eth.src', '-e', 'dhcp.ip.your', '-e', 'dhcp.option.router'],
                          capture_output=True, text=True).stdout


T = ''
# Control: no snooping
start_capture('SW1', 'PC1', 'offer_without.pcap'); time.sleep(2)
T += block('kali$ python3 offer.py  (WITHOUT snooping)', kali.run('python3 /tmp/offer.py'))
time.sleep(3); p = stop_capture('SW1', 'PC1')
T += block('tshark: OFFERs reaching the PC1 cable (WITHOUT snooping)', offers_on_pc1(p))
# Con snooping
s.config(['ip dhcp snooping', 'ip dhcp snooping vlan 10', 'no ip dhcp snooping information option'])
s.show('clear ip dhcp snooping statistics')
T += block('SW1# show ip dhcp snooping statistics (before)', s.show('show ip dhcp snooping statistics'))
start_capture('SW1', 'PC1', 'offer_with.pcap'); time.sleep(2)
T += block('kali$ python3 offer.py  (WITH snooping)', kali.run('python3 /tmp/offer.py'))
time.sleep(3); p2 = stop_capture('SW1', 'PC1')
T += block('tshark: OFFERs reaching the PC1 cable (WITH snooping; header only = none)', offers_on_pc1(p2))
T += block('SW1# show ip dhcp snooping statistics (after)', s.show('show ip dhcp snooping statistics'))
lg = [l for l in s.show('show logging | include DHCP_SNOOPING').splitlines() if 'DHCP_SNOOPING' in l]
T += block(f'SW1# show logging | include DHCP_SNOOPING (last 5 of {len(lg)})', '\n'.join(lg[-5:]))
T += block('SW1# configure replace (restore baseline)', s.replace_base())
save_text(CAP + '07_unsolicited_offer_test.txt', T)
print(T)
