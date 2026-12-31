"""Check the built slide decks against the repository.

Per deck (both are checked by default):
- Every .ev button's data-ev key is embedded in #evdata and non-empty.
- Every data-hl value (the whole value is ONE case-insensitive regex, as engine.js uses it:
  new RegExp(value, 'i')) matches at least one line of its evidence text.
- No external resources (http) in the generated file.
- No colon in titles (h1, h2, data-title).

Across the two languages (only in the default, two-deck run):
- The Spanish and English sources have the same tag skeleton (same structure, text aside).
- They reference the same evidence, in the same order (same data-ev sequence).

Usage:  python tools/slide-deck/check.py          # both decks + the ES/EN structure comparison
        OUT_FILE=presentation/Presentation_v4_en.html python tools/slide-deck/check.py   # one deck only
"""
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", ".."))

DECKS = ["presentation/Presentation_v4_es.html", "presentation/Presentation_v4_en.html"]
SOURCES = [os.path.join(HERE, "src", "presentation.html"), os.path.join(HERE, "src-en", "presentation.html")]


def check_deck(path):
    """Evidence, highlight, external-resource and title checks for one built deck. Returns errors."""
    with open(path, encoding="utf-8") as f:
        doc = f.read()
    errors = []

    m = re.search(r'<script type="application/json" id="evdata">(.*?)</script>', doc, re.S)
    if not m:
        return [f"{os.path.relpath(path, REPO)}: no #evdata block"]
    ev = json.loads(m.group(1).replace("\\u003c", "<"))

    buttons = []
    for tag in re.findall(r'<[^>]*\bclass="ev(?: [^"]*)?"[^>]*>', doc):
        km = re.search(r'data-ev="([^"]+)"', tag)
        if not km:
            errors.append("an .ev button has no data-ev"); continue
        hm = re.search(r'data-hl="([^"]*)"', tag)
        buttons.append((km.group(1), hm.group(1) if hm else None))

    n_ev = n_hl = 0
    for key, hl in buttons:
        d = ev.get(key)
        if d is None:
            errors.append(f"evidence not embedded: {key}"); continue
        text = d.get("t", "")
        if "img" not in d and not text.strip():
            errors.append(f"evidence embedded empty: {key}")
        n_ev += 1
        if hl and "img" not in d:
            try:
                rx = re.compile(hl, re.I)
            except re.error as e:
                errors.append(f"bad data-hl regex on {key}: {hl!r} ({e})"); continue
            if not any(rx.search(line) for line in text.split("\n")):
                errors.append(f"data-hl matches no line of {key}: {hl!r}")
            n_hl += 1

    stripped = re.sub(r"data:[a-z/+-]+;base64,[A-Za-z0-9+/=]+", "", doc)
    if "http" in stripped.lower().replace("http://www.w3.org/2000/svg", ""):
        errors.append("the file contains 'http' (external resource or link)")

    titles = re.findall(r"<h[12][^>]*>(.*?)</h[12]>", doc, re.S) + re.findall(r'data-title="([^"]*)"', doc)
    for t in titles:
        if ":" in re.sub(r"<[^>]+>", "", t):
            errors.append(f"title with a colon: {t!r}")

    print(f"{os.path.relpath(path, REPO)}: {n_ev} evidence buttons, {n_hl} highlight patterns checked")
    return errors


def skeleton(html):
    """Ordered tag names, comments stripped -- the structure with the text removed."""
    html = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    return re.findall(r"</?([a-zA-Z][\w-]*)", html)


def compare_sources():
    """The Spanish and English sources must share structure and evidence references."""
    errors = []
    es = open(SOURCES[0], encoding="utf-8").read()
    en = open(SOURCES[1], encoding="utf-8").read()
    sk_es, sk_en = skeleton(es), skeleton(en)
    if sk_es != sk_en:
        n = next((i for i in range(min(len(sk_es), len(sk_en))) if sk_es[i] != sk_en[i]), min(len(sk_es), len(sk_en)))
        errors.append(f"ES/EN structure diverges at tag #{n}: es={sk_es[n:n+4]} en={sk_en[n:n+4]} "
                      f"(es has {len(sk_es)} tags, en has {len(sk_en)})")
    ev_es = re.findall(r'data-ev="([^"]+)"', es)
    ev_en = re.findall(r'data-ev="([^"]+)"', en)
    if ev_es != ev_en:
        errors.append(f"ES/EN reference different evidence: es={len(ev_es)} refs, en={len(ev_en)} refs; "
                      f"first difference {next((p for p in zip(ev_es, ev_en) if p[0] != p[1]), '(length)')}")
    if not errors:
        print(f"ES/EN sources: same structure ({len(sk_es)} tags) and same {len(ev_es)} evidence references")
    return errors


def main():
    env_out = os.environ.get("OUT_FILE")
    errors = []
    if env_out:
        errors += check_deck(os.path.abspath(env_out) if os.path.isabs(env_out) else os.path.join(REPO, env_out))
    else:
        for d in DECKS:
            errors += check_deck(os.path.join(REPO, d))
        errors += compare_sources()
    for e in errors:
        print("  ERROR", e)
    print("OK" if not errors else f"{len(errors)} errors")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
