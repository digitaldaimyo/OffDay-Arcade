"""Import the prepared Meadow Bee bundle into the arcade.

The staging archive is intentionally accepted only on a review branch.
Validate every path and file before writing anything.
"""
from pathlib import Path
from zipfile import ZipFile
import json
import stat

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / "meadow-bee-import.zip"
PREFIX = "games/meadow-bee/"
MODULES = "ambience bee cat core firefly fish frog game mole rabbit snail sparrow squirrel weather world".split()
EXPECTED = {PREFIX + p for p in (
    ["index.html", "game.json", "media/README.md", "media/poster.webp", "media/trailer.mp4"]
    + ["js/" + m + ".js" for m in MODULES]
)}

def main():
    if not ARCHIVE.is_file():
        raise SystemExit("Upload meadow-bee-import.zip to the integration branch first.")
    with ZipFile(ARCHIVE) as z:
        entries = z.infolist()
        if len(entries) != len(EXPECTED) or {i.filename for i in entries} != EXPECTED:
            raise ValueError("Unexpected, duplicate or missing archive paths")
        if sum(i.file_size for i in entries) > 24 * 1024 * 1024:
            raise ValueError("Archive exceeds expected size")
        for i in entries:
            if stat.S_ISLNK(i.external_attr >> 16) or i.is_dir():
                raise ValueError("Only regular files are allowed")
        if z.testzip() is not None:
            raise ValueError("Corrupted archive")
        data = json.loads(z.read(PREFIX + "game.json"))
        assert data["entry"] == "index.html"
        assert data["poster"] == "media/poster.webp"
        assert data["trailers"][0]["src"] == "media/trailer.mp4"
        assert b'data-arcade-exit href="../../index.html#arcade"' in z.read(PREFIX + "index.html")
        poster = z.read(PREFIX + "media/poster.webp")
        assert poster[:4] == b"RIFF" and poster[8:12] == b"WEBP"
        assert z.read(PREFIX + "media/trailer.mp4")[4:8] == b"ftyp"
        if (ROOT / PREFIX).exists():
            raise ValueError("Meadow Bee directory already exists; refusing overwrite")
        for i in entries:
            path = ROOT / i.filename
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(z.read(i))
    print(f"Imported {len(EXPECTED)} files into {PREFIX}")

if __name__ == "__main__":
    main()
