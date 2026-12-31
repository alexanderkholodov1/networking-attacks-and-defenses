"""Helpers to drive the GNS3 lab: REST API + telnet consoles (IOS / VPCS)."""
import os, re, socket, time, json, configparser
import requests

INI = os.path.join(os.environ["APPDATA"], "GNS3", "2.2", "gns3_server.ini")
_cfg = configparser.ConfigParser(); _cfg.read(INI)
AUTH = (_cfg["Server"]["user"], _cfg["Server"]["password"])
API = "http://localhost:3080/v2"
PROJECT_NAME = "proyecto_redes_202610"


def api(method, path, **kw):
    r = requests.request(method, API + path, auth=AUTH, timeout=kw.pop("timeout", 120), **kw)
    if r.status_code >= 400:
        raise RuntimeError(f"{method} {path} -> {r.status_code}: {r.text[:500]}")
    return r.json() if r.text.strip() else None


def project():
    for p in api("GET", "/projects"):
        if p["name"] == PROJECT_NAME:
            return p
    raise RuntimeError("project not found")


def pid():
    return project()["project_id"]


def nodes():
    return {n["name"]: n for n in api("GET", f"/projects/{pid()}/nodes")}


def links():
    return api("GET", f"/projects/{pid()}/links")


IAC = 255


class Console:
    """Minimal telnet client (handles IAC negotiation by refusing everything)."""

    def __init__(self, port, host="127.0.0.1"):
        self.s = socket.create_connection((host, port), timeout=5)
        self.s.settimeout(0.3)
        self.buf = b""

    def _recv(self):
        out = b""
        try:
            while True:
                d = self.s.recv(65536)
                if not d:
                    break
                out += d
        except socket.timeout:
            pass
        # strip / answer telnet negotiation
        clean = bytearray(); i = 0
        while i < len(out):
            b = out[i]
            if b == IAC and i + 1 < len(out):
                cmd = out[i + 1]
                if cmd in (251, 252, 253, 254) and i + 2 < len(out):
                    opt = out[i + 2]
                    resp = {253: 252, 254: 252, 251: 254, 252: 254}[cmd]
                    try:
                        self.s.sendall(bytes([IAC, resp, opt]))
                    except OSError:
                        pass
                    i += 3; continue
                if cmd == 250:  # subnegotiation
                    j = out.find(bytes([IAC, 240]), i)
                    i = j + 2 if j >= 0 else len(out); continue
                i += 2; continue
            clean.append(b); i += 1
        return clean.decode("utf-8", "replace")

    def read(self, wait=1.0):
        end = time.time() + wait; txt = ""
        while time.time() < end:
            txt += self._recv()
        return txt

    def send(self, line, wait=1.0):
        self.s.sendall(line.encode() + b"\r")
        return self.read(wait)

    def until(self, pattern, timeout=60, poke=None):
        txt = ""; end = time.time() + timeout; rx = re.compile(pattern)
        last_poke = 0
        while time.time() < end:
            txt += self._recv()
            if rx.search(txt):
                return txt
            if poke is not None and time.time() - last_poke > 5:
                self.s.sendall(poke.encode() + b"\r"); last_poke = time.time()
        raise TimeoutError(f"pattern {pattern!r} not seen. Last output:\n{txt[-1500:]}")

    def cmd(self, line, prompt=r"[\w\-\(\)]+[#>] ?$", timeout=60):
        """Send a command and return its output up to the next prompt."""
        self._recv()
        self.s.sendall(line.encode() + b"\r")
        txt = ""; end = time.time() + timeout
        while time.time() < end:
            txt += self._recv()
            lines = [l.strip() for l in txt.replace("\r", "\n").split("\n")]
            if len(lines) > 1 and any(re.search(prompt, l) for l in lines[1:]) \
                    and re.search(prompt, txt.rstrip(" \r\n").split("\n")[-1].strip()) is not None:
                return txt
            if len(lines) > 1 and any(re.search(prompt, l) for l in lines[1:]) and time.time() > end - timeout + 3:
                return txt
            if txt.rstrip().endswith("--More--"):
                self.s.sendall(b" ")
        raise TimeoutError(f"no prompt after {line!r}:\n{txt[-1500:]}")

    def close(self):
        self.s.close()


def console(name):
    n = nodes()[name]
    return Console(n["console"], n.get("console_host") or "127.0.0.1")


def log(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "a", encoding="utf-8", newline="\n") as f:
        f.write(text.replace("\r\n", "\n").replace("\r", ""))


TSHARK = r"C:\Program Files\Wireshark\tshark.exe"


def link_between(a, b):
    N = nodes(); ida, idb = N[a]["node_id"], N[b]["node_id"]
    for l in links():
        ids = {x["node_id"] for x in l["nodes"]}
        if ids == {ida, idb}:
            return l
    raise KeyError(f"no link {a}-{b}")


def start_capture(a, b, name):
    l = link_between(a, b)
    return api("POST", f"/projects/{pid()}/links/{l['link_id']}/start_capture",
               json={"capture_file_name": name, "data_link_type": "DLT_EN10MB"})


def stop_capture(a, b):
    l = link_between(a, b)
    api("POST", f"/projects/{pid()}/links/{l['link_id']}/stop_capture")
    l = link_between(a, b)
    return l.get("capture_file_path")


def capture_path(name):
    return os.path.join(project()["path"], "project-files", "captures", name)
