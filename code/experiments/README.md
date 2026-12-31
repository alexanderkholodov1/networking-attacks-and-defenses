# Trials: how the final scripts were reached

Intermediate versions and one-off tests of the automation. **No need to run them:** the complete
experiments are in the scripts under `code/`. They are kept because they show how the result was reached and because each one
produced evidence that the report cites ([Unexpected results](../../docs/1_report.md#unexpected-results)).

| File | What it tested | Evidence produced |
|---|---|---|
| `arp.py` | ARP, **first attempt** with `arpspoof`: poisoned the switch but never PC1 | `evidence/arp_spoofing/arpspoof_attempt/` |
| `arp2.py` | ARP, test of the VPCS cache expiring naturally, without flushing it | result in `evidence/arp_spoofing/00_run_summary.txt` |
| `arp_probe.py`, `arp_probe2.py`, `req.py` | Diagnosis of why VPCS did not accept `arpspoof`'s replies (it only learns when the entry expires and keeps the first reply) | `evidence/arp_spoofing/arpspoof_attempt/vpcs_diagnosis.txt` |
| `dhcp2.py`, `offer.py` | DHCP, sending unsolicited OFFERs with and without snooping | `evidence/dhcp_spoofing/07_unsolicited_offer_test.txt` |

The sequence `arp.py` → `arp2.py` → `code/arp_spoofing.py` is the project's main anomaly: `arpspoof`
was not enough against VPCS and `scenarios/arp_spoofing/arp_mitm.py` had to be written with Scapy.

`offer.py` and `req.py` are Scapy packets that run inside Kali; the others run on Windows. The latter use the
paths of the repository at the time (`entrega/...`) and the `lab.py`, `sw.py` and
`kali.py` libraries from `code/`; to run one again, copy it to `code/` and adjust the output path.
