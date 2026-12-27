"""Pack the site's SVGs, part controls and palettes into one offline editor."""
import json
import re
import sys
from pathlib import Path
from xml.etree import ElementTree

here, out = map(Path, sys.argv[1:])
sys.path.insert(0, str(here))
from settings import PALETTE, DEFAULTS, PRESETS

layers = {
    "mantle": "Body", "head": "Head", "raised-arm": "Waving tentacle",
    "left-arm": "Left tentacle", "right-arm": "Right tentacle",
    "inner-left": "Inner left tentacle", "inner-right": "Inner right tentacle",
    "inner-right-tip": "Inner right tip", "left-curl": "Left curl", "right-curl": "Right curl",
}
labels = {
    "lens": ["Left lens", "Right lens"], "brow": ["Left eyebrow", "Right eyebrow"],
    "eye": ["Left pupil", "Right pupil"], "band": ["Headphone band"],
    "cup": ["Left ear cup", "Right ear cup"], "glint": ["Lens highlights"],
    "frame": ["Glasses bridge", "Left rim", "Right rim"], "badge": ["Badge bar", "Badge centre"],
}

def describe(path):
    layer, kind, n = path.attrib["data-piece"].rsplit("-", 2)
    channels = ["fill", "stroke"]
    if kind in ("line", "glint", "frame"):
        channels = ["stroke"]
    elif kind in ("eye", "lens", "skin"):
        channels = ["fill"]
    item = dict(part="body" if kind == "skin" else kind, channels=channels)
    if kind in labels:
        name = labels[kind][int(n) - 1]
    elif layer.startswith("key-"):
        key = layer[4:]
        row, col = map(int, key.split("-"))
        name = f"Row {row+1} · key {col+1} " + ("side" if kind == "face" else "top")
        item.update(key=key, long="data-long" in path.attrib)
    elif kind == "line":
        name = "Lines behind lenses" if layer == "glasses" else layers[layer] + " outline"
    else:
        name = layers[layer] + (f" · sucker {n}" if kind == "sucker" else "")
    return dict(item, name=name)

svgs, pieces, ids = {}, {}, {}
for pose in ("basis", "surprise", "thinking", "wave", "head"):
    svg = out.with_name(pose + ".svg").read_text(encoding="utf-8")
    svgs[pose] = re.sub(r"<style>.*?</style>", "", svg, flags=re.S)
    ids[pose] = []
    for path in ElementTree.fromstring(svg).iter("{http://www.w3.org/2000/svg}path"):
        key = path.attrib["data-piece"]
        description = describe(path)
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
