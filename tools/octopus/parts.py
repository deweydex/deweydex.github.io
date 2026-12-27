"""Path metadata shared by the standalone studio and the site builder."""
from xml.etree import ElementTree

# The body and lenses have separate paths for their contours. Preserve
# original IDs so existing designs can still edit the two independently.
SOURCES = {
    "mantle-line-1": "mantle-skin-1",
    "inner-right-line-1": "inner-right-body-1",
    "glasses-frame-2": "glasses-lens-1",
    "glasses-frame-3": "glasses-lens-2",
}

def paths(svg):
    items = list(ElementTree.fromstring(svg).iter("{http://www.w3.org/2000/svg}path"))
    space = next((p.attrib["data-key"] for p in items if "data-long" in p.attrib), None)
    for path in items:
        yield path.attrib["data-piece"], describe(path, space)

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

def describe(path, space):
    layer, kind, n = path.attrib["data-piece"].rsplit("-", 2)
    channels = ["fill", "stroke"]
    if kind in ("line", "glint", "frame"):
        channels = ["stroke"]
    elif kind in ("lens", "skin"):
        channels = ["fill"]
    item = dict(part="body" if kind == "skin" else kind, channels=channels)
    source = SOURCES.get(path.attrib["data-piece"])
    if source:
        item["source"] = source
    if "stroke" in channels and kind not in ("frame", "glint", "eye"):
        item["contour"] = True
    if kind in labels:
        name = labels[kind][int(n) - 1]
    elif layer.startswith("key-"):
        key = layer[4:]
        row, col = map(int, key.split("-"))
        name = f"Row {row+1} · key {col+1} " + ("side" if kind == "face" else "top")
        if key == space:
            name = "Space bar" if kind == "key" else "Space bar side"
        item.update(key=key, long="data-long" in path.attrib)
    elif kind == "line":
        name = "Lines behind lenses" if layer == "glasses" else layers[layer] + " outline"
    else:
        name = layers[layer] + (f" · sucker {n}" if kind == "sucker" else "")
    return dict(item, name=name)
