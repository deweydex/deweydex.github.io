"""Pack the site's SVGs, part controls and palettes into one offline editor."""
import json
import re
import sys
from pathlib import Path

here, out = map(Path, sys.argv[1:])
sys.path.insert(0, str(here))
from settings import PALETTE, DEFAULTS, PRESETS

from parts import paths

svgs, pieces, ids = {}, {}, {}
for pose in ("basis", "surprise", "thinking", "wave", "head"):
    svg = out.with_name(pose + ".svg").read_text(encoding="utf-8")
    svgs[pose] = re.sub(r"<style>.*?</style>", "", svg, flags=re.S)
    ids[pose] = []
    for key, description in paths(svg):
        if key in ids[pose] or pieces.setdefault(key, description) != description:
            raise ValueError(f"Inconsistent part {key} in {pose}")
        ids[pose].append(key)

page = (here / "builder.tpl.html").read_text(encoding="utf-8")
page = page.replace("__OCTO_CSS__", (here / "octo.css").read_text())
for name, data in dict(SVGS=svgs, PIECES=pieces, IDS=ids, PALETTE=PALETTE,
                       DEFAULTS=DEFAULTS, PRESETS=PRESETS).items():
    page = page.replace(f"__{name}__", json.dumps(data, separators=(",", ":")))
out.write_text(page, encoding="utf-8")
(here / "octo-settings.json").write_text(json.dumps(DEFAULTS, indent=1))
print(len(pieces), "individual parts,", len(page) // 1024, "KB")
