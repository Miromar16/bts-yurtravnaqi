"""Install a pinned official portable k6 in ignored .cache; no global changes."""
import hashlib
import json
import platform
import urllib.request
import zipfile
from pathlib import Path

if platform.system() != "Windows" or platform.machine().lower() not in ("amd64", "x86_64"):
    raise SystemExit("This portable installer targets Windows x64. Install k6 for your platform from Grafana's official documentation.")

root = Path(__file__).resolve().parent.parent
folder = root / ".cache" / "k6"
folder.mkdir(parents=True, exist_ok=True)
version = "v2.4.0"
with urllib.request.urlopen(f"https://api.github.com/repos/grafana/k6/releases/tags/{version}", timeout=30) as response:
    release = json.load(response)
asset = next(a for a in release["assets"] if a["name"] == f"k6-{version}-windows-amd64.zip")
checksums = next(a for a in release["assets"] if a["name"] == f"k6-{version}-checksums.txt")
with urllib.request.urlopen(checksums["browser_download_url"], timeout=30) as response:
    checksum_text = response.read().decode()
expected = next(line.split()[0] for line in checksum_text.splitlines() if line.split()[-1].lstrip("*") == asset["name"])
archive = folder / asset["name"]
with urllib.request.urlopen(asset["browser_download_url"], timeout=120) as response:
    archive.write_bytes(response.read())
if hashlib.sha256(archive.read_bytes()).hexdigest() != expected:
    raise SystemExit("k6 checksum mismatch; executable was not installed")
with zipfile.ZipFile(archive) as contents:
    for member in contents.namelist():
        if not (folder / member).resolve().is_relative_to(folder.resolve()):
            raise SystemExit("Unsafe archive path")
    contents.extractall(folder)
executable = folder / f"k6-{version}-windows-amd64" / "k6.exe"
if not executable.is_file():
    raise SystemExit("Expected k6 executable missing from archive")
(root / ".cache" / "k6-executable.txt").write_text(str(executable), encoding="utf-8")
print(f"Official k6 {version} verified and installed locally in .cache; no global installation.")
