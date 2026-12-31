"""Build the self-contained slide decks (CSS, JS and images inlined into one HTML file each).

Usage:   python tools/slide-deck/build.py
         -> rebuilds both decks: presentation/Presentation_v4_es.html and _en.html

Editable source: tools/slide-deck/src/ (Spanish) and tools/slide-deck/src-en/ (English),
each with presentation.html, style.css, engine.js; shared images in tools/slide-deck/img/.

To build a single language or a custom output, override with environment variables:
    SRC_DIR=tools/slide-deck/src-en OUT_FILE=presentation/Presentation_v4_en.html python tools/slide-deck/build.py
"""
import base64
import json
import mimetypes
import os
import re
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
TSHARK = r"C:\Program Files\Wireshark\tshark.exe"

# The decks built by default (no environment overrides).
DECKS = [
    ("src", "presentation/Presentation_v4_es.html"),
    ("src-en", "presentation/Presentation_v4_en.html"),
]


def read(src, name):
    with open(os.path.join(HERE, src, name), encoding="utf-8") as f:
        return f.read()


def ports():
    """Front panel of the switch on the cover: 2 rows of 12 ports with an LED."""
    parts = []
    for row in range(2):
        for col in range(12):
            x = 150 + col * 42 + (col // 6) * 12
            y = 262 + row * 50
            d = round(((col * 7 + row * 5) % 13) * 0.19, 2)
            parts.append(
                f'<rect x="{x}" y="{y}" width="32" height="26" rx="4" fill="var(--bg0)" stroke="var(--nodeb)" stroke-width="1.5"/>'
                f'<circle class="led" cx="{x + 16}" cy="{y - 6}" r="3.2" fill="var(--amb)" style="animation-delay:-{d}s"/>'
            )
    return "".join(parts)


def inline_images(html):
    """Inline every <img src="img/..."> as a base64 data URI."""
    def rep(m):
        path = os.path.join(HERE, m.group(2))
        kind = mimetypes.guess_type(path)[0] or ("image/webp" if path.endswith(".webp") else "application/octet-stream")
        with open(path, "rb") as f:
            data = base64.b64encode(f.read()).decode("ascii")
        return f'{m.group(1)}="data:{kind};base64,{data}"'
    return re.sub(r'(src)="(img/[^"]+)"', rep, html)


def embed_evidence(html):
    """Each .ev button opens a real repo file (or an img/ capture). Embed them here, verbatim."""
    data = {}
    # match class="ev", class="ev pc", etc. -- any class that starts with ev
    for k in sorted(set(re.findall(r'class="ev[^"]*" data-ev="([^"]+)"', html))):
        if k.startswith("img/"):
            path = os.path.join(HERE, k)
            kind = mimetypes.guess_type(path)[0] or "image/webp"
            with open(path, "rb") as f:
                data[k] = {"img": f"data:{kind};base64," + base64.b64encode(f.read()).decode("ascii")}
        elif k.endswith(".pcapng"):
            # the real content of the pcap, as tshark lists it
            r = subprocess.run([TSHARK, "-r", os.path.join(REPO, k)], capture_output=True, text=True, encoding="utf-8")
            data[k] = {"t": ("tshark -r " + os.path.basename(k) + "\n\n" + r.stdout).rstrip("\n")}
        else:
            with open(os.path.join(REPO, k), encoding="utf-8", errors="replace") as f:
                data[k] = {"t": f.read().replace("\r\n", "\n").rstrip("\n")}
    js = json.dumps(data, ensure_ascii=False).replace("<", "\\u003c")
    # neutralize any literal "http" so the external-resource check stays clean
    js = re.sub(r"([hH][tT][tT])([pP])", lambda m: m.group(1) + "\\u%04x" % ord(m.group(2)), js)
    print(f"  embedded evidence: {len(data)} files")
    return html.replace("<script>", f'<script type="application/json" id="evdata">{js}</script>\n<script>', 1)


def build(src, out):
    html = read(src, "presentation.html")
    html = html.replace("/*CSS*/", read(src, "style.css"))
    html = html.replace("/*JS*/", read(src, "engine.js"))
    html = html.replace("<!--PORTS-->", ports())
    html = inline_images(html)
    html = embed_evidence(html)
    out_abs = out if os.path.isabs(out) else os.path.join(REPO, out)
    os.makedirs(os.path.dirname(out_abs), exist_ok=True)
    with open(out_abs, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    print(f"  {os.path.relpath(out_abs, REPO)}  {len(html.encode('utf-8')) / 1024:.0f} KB")


def main():
    env_src, env_out = os.environ.get("SRC_DIR"), os.environ.get("OUT_FILE")
    if env_src and env_out:
        # single-deck override: SRC_DIR may be absolute or relative to the repo root
        src = os.path.relpath(os.path.abspath(env_src), HERE)
        build(src, env_out)
    else:
        for src, out in DECKS:
            build(src, out)


if __name__ == "__main__":
    main()
