"""Run commands inside the Kali VM through vmrun guest operations."""
import subprocess, tempfile, os, uuid, time

VMRUN = r"C:\Program Files\VMware\VMware Workstation\vmrun.exe"
def _find_vmx():
    if os.environ.get("KALI_VMX"):
        return os.environ["KALI_VMX"]
    base = os.path.join(os.path.expanduser("~"), "Documents", "Virtual Machines")
    for root, dirs, files in os.walk(base):
        for f in files:
            if f.lower().endswith(".vmx") and "kali" in f.lower():
                return os.path.join(root, f)
    raise FileNotFoundError("Cannot find the Kali VM: set the KALI_VMX variable to the path of the .vmx")


VMX = _find_vmx()
CRED = ["-gu", "kali", "-gp", "kali"]


def _vm(*args, check=True, timeout=600):
    p = subprocess.run([VMRUN, "-T", "ws", *CRED, *args], capture_output=True, text=True, timeout=timeout)
    if check and p.returncode != 0:
        raise RuntimeError(f"vmrun {args[0]} failed: {p.stdout} {p.stderr}")
    return p


def run(cmd, sudo=True, timeout=600):
    """Run a bash command in Kali, return combined stdout/stderr."""
    tag = uuid.uuid4().hex[:8]
    gout = f"/tmp/lab_{tag}.out"
    gsh = f"/tmp/lab_{tag}.sh"
    lsh = os.path.join(tempfile.gettempdir(), f"lab_{tag}.sh")
    with open(lsh, "w", encoding="utf-8", newline="\n") as f:
        f.write("#!/bin/bash\n{\n" + cmd + "\n} > " + gout + " 2>&1\necho \"[rc=$?]\" >> " + gout + "\nchmod 644 " + gout + "\n")
    to_guest(lsh, gsh)
    os.remove(lsh)
    runner = f"echo kali | sudo -S bash {gsh}" if sudo else f"bash {gsh}"
    _vm("runProgramInGuest", VMX, "/bin/bash", "-c", runner, timeout=timeout)
    _vm("deleteFileInGuest", VMX, gsh, check=False)
    local = os.path.join(tempfile.gettempdir(), f"lab_{tag}.out")
    _vm("copyFileFromGuestToHost", VMX, gout, local)
    with open(local, encoding="utf-8", errors="replace") as f:
        out = f.read()
    os.remove(local)
    _vm("deleteFileInGuest", VMX, gout, check=False)
    return out


def background(cmd, logfile):
    """Start a long-running command in Kali (returns immediately)."""
    # setsid + nohup: the process survives the end of the script; output goes to logfile
    run(f"setsid nohup bash -c {sh_quote(cmd)} > {logfile} 2>&1 < /dev/null &\nsleep 1")


def to_guest(local, remote):
    _vm("CopyFileFromHostToGuest", VMX, local, remote)


def from_guest(remote, local):
    _vm("copyFileFromGuestToHost", VMX, remote, local)


def sh_quote(s):
    return "'" + s.replace("'", "'\"'\"'") + "'"
