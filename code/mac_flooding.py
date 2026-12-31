import sys, time; sys.path.insert(0, '.')
from sw import *
import kali
s = SW(); s.quiet()
O = block('SW1# show mac address-table count (before)', s.show('show mac address-table count'))
kali.background('timeout 15 macof -i eth0', '/tmp/macof.log'); time.sleep(17)
O += block('kali$ timeout 15 macof -i eth0 (lines generated)', kali.run('wc -l < /tmp/macof.log; head -3 /tmp/macof.log'))
for i in (1, 2):
    O += block(f'SW1# show mac address-table count (after, reading {i})', s.show('show mac address-table count', timeout=180))
    time.sleep(10)
O += block('SW1# show processes cpu | include CPU', s.show('show processes cpu | include CPU'))
s.show('clear mac address-table dynamic', timeout=180)
O += block('SW1# clear mac address-table dynamic -> show mac address-table count', s.show('show mac address-table count', timeout=180))
save_text('evidence/extensions/mac_flooding_cam_measurement.txt', O)
print(O)
