"""Create a deterministic, allow-listed GLPI release ZIP from this checkout."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
KEY = "opsdiskdisplay"
PROJECT = "glpi-disk-display"
VERSION = "1.0.2"
FILES = (
    "ajax/disks.php",
    "hook.php",
    "inc/drives.php",
    "public/css/disks.css",
    "public/js/disks.js",
    "setup.php",
    "LICENSE",
    "README.md",
    "README.tr.md",
    "CHANGELOG.md",
    "SECURITY.md",
)

def build():
    setup = (ROOT / "setup.php").read_text(encoding="utf-8")
    if f"function plugin_version_{KEY}(" not in setup or f"'{VERSION}'" not in setup:
        raise ValueError("Plugin metadata does not match this release")
    out = ROOT / "dist"
    out.mkdir(exist_ok=True)
    path = out / f"{PROJECT}-{VERSION}.zip"
    with ZipFile(path, "w") as archive:
        for name in FILES:
            file = ROOT / name
            if not file.is_file() or file.resolve() != file:
                raise ValueError(f"Missing file or symbolic link: {name}")
            data = file.read_bytes().replace(b"\r\n", b"\n")
            if name.endswith(".ps1"):
                data = data.replace(b"\n", b"\r\n")
            info = ZipInfo(f"{KEY}/{name}", (1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with ZipFile(path) as archive:
        if archive.testzip() or archive.namelist() != [f"{KEY}/{name}" for name in FILES]:
            raise RuntimeError("Unexpected archive content")
    checksum = sha256(path.read_bytes()).hexdigest() + "  " + path.name + "\n"
    path.with_suffix(".zip.sha256").write_bytes(checksum.encode("ascii"))
    print(checksum, end="")

if __name__ == "__main__":
    build()
