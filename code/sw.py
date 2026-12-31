"""Switch helpers: privileged session, config push, show capture."""
import re, time, os
from lab import console, log

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
RAW = os.path.join(os.path.dirname(__file__), "raw")
PROMPT = r"^(SW1|Switch)(\([\w\-]+\))?[#>] ?$"


class SW:
    def __init__(self):
        self.c = console("SW1")
        self.c.s.sendall(b"\x1e")  # Ctrl+Shift+6: abort any pending DNS lookup
        self.c.read(2)
        for _ in range(10):
            out = self.c.send("", 2).rstrip()
            if out.endswith(">"):
                self.c.send("enable", 2)
            elif out.endswith(")#"):
                self.c.send("\x1a", 2)  # Ctrl+Z back to privileged
            elif out.endswith("#"):
                break
        self.c.cmd("terminal length 0", prompt=PROMPT)
        self.c.cmd("terminal width 0", prompt=PROMPT)

    def quiet(self):
        """Mute console logs (they stay in the 'show logging' buffer)."""
        self.config(["no logging console"])

    def replace_base(self):
        self.c.s.sendall(b"configure replace nvram:startup-config force\r")
        out = clean(self.c.until(r"(?m)Rollback Done|Rollback aborted|^SW1#", timeout=400)); time.sleep(3); out += clean(self.c.read(2))
        self.quiet()
        out += ("\n\n### show archive config differences nvram:startup-config system:running-config\n"
                + self.show("show archive config differences nvram:startup-config system:running-config"))
        return out

    def show(self, cmd, timeout=90):
        out = self.c.cmd(cmd, prompt=PROMPT, timeout=timeout)
        return clean(out)

    def config(self, lines, delay=0.25):
        """Push config lines, return list of (line, error_text)."""
        errors = []
        self.c.cmd("configure terminal", prompt=PROMPT)
        for ln in lines:
            ln = ln.rstrip()
            if not ln.strip() or ln.strip().startswith("!"):
                continue
            out = self.c.cmd(ln, prompt=PROMPT, timeout=60)
            if "% " in out:
                errors.append((ln, clean(out)))
        self.c.cmd("end", prompt=PROMPT)
        return errors


def clean(txt):
    txt = txt.replace("\r\n", "\n").replace("\r", "")
    txt = re.sub(r"\x1b\[[0-9;]*[A-Za-z]", "", txt)
    return txt.strip("\n")


def save_text(rel_path, text):
    """Save evidence file relative to the deliverable root (REPO), overwriting it."""
    p = os.path.join(REPO, rel_path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, "w", encoding="utf-8", newline="\n") as f:
        f.write(text.rstrip("\n") + "\n")
    return p


class VP:
    """VPCS console (PC1 / SRV20)."""
    def __init__(self, name):
        self.name = name
        self.c = console(name)
        self.c.send("", 1)

    def run(self, cmd, timeout=90):
        return clean(self.c.cmd(cmd, prompt=r"\S+> ?$", timeout=timeout))


def block(title, text):
    return f"### {title}\n{text.strip()}\n\n"
