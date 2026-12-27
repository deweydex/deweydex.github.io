# Trace each layer of each drawing with potrace and write one SVG per pose, plus a small head for the mark.
# Every part is a path with its own class, so a stylesheet can colour it; every key is its own path
# with data-key="row-column", so a keyboard pattern can be applied to it.
import sys, re, math, subprocess, numpy as np
from PIL import Image
from scipy import ndimage as nd
o = sys.argv[1]
exec(open(f"{o}/masks.py").read())
PARTS = [(5, "o-face"), (1, "o-body"), (2, "o-sucker"), (3, "o-lens"), (6, "o-band"), (7, "o-cup"), (8, "o-badge")]
def trace(mask, tol=0.6, turd=40):
    Image.fromarray(np.where(mask, 0, 255).astype(np.uint8)).convert("1").save(f"{o}/t.pbm")
    subprocess.run(["potrace", "-s", "--flat", "-u", "1", "-t", str(turd), "-a", "1.0", "-O", str(tol), "-o", f"{o}/t.svg", f"{o}/t.pbm"], check=True)
    s = open(f"{o}/t.svg").read()
    tr = re.search(r'<g transform="([^"]+)"', s).group(1)
    d = " ".join(re.findall(r' d="([^"]+)"', s))
    return tr, re.sub(r"\s+", " ", d)
LABEL = {"basis": "An octopus in round glasses, one eyebrow raised, typing on a keyboard",
         "surprise": "The octopus in headphones, both eyebrows shot up in surprise",
         "thinking": "The octopus in headphones, one eyebrow raised, thinking",
         "wave": "The octopus waving one tentacle, a badge on its chest",
         "head": "An octopus head in round glasses"}
style = open(f"{o}/octo.css").read()
def build(name, M, crop=None):
    ink = M["ink"]
    if crop:
        x0, y0, x1, y1 = crop
        M = {k: (v[y0:y1, x0:x1] if isinstance(v, np.ndarray) and v.shape == ink.shape else v) for k, v in M.items()}
        ink = M["ink"]; ox, oy = x0, y0
    else:
        any_ = ink | (M["part"] > 0)
        ys, xs = np.nonzero(any_); x0, y0, x1, y1 = xs.min() - 14, ys.min() - 14, xs.max() + 14, ys.max() + 14
        ox, oy = 0, 0
    part, keys = M["part"], M["keys"]
    layers, tr = [], None
    for k, cls in PARTS:
        m = part == k
        if not m.any(): continue
        # reach a little under the lines so no hairline shows, but never past them into the page
        m = m | (nd.binary_dilation(m, structure=disk(7)) & ink & ~(M["keymask"] > 0))
        tr, d = trace(m); layers.append(f'<path class="{cls}" d="{d}"/>')
    # a glint on each lens, under the outline and the eyes
    for cx, cy, r in M["fits"]:
        a0, a1, rr = math.radians(200), math.radians(245), r * 0.77
        p0 = (cx + rr * math.cos(a0) - ox, cy + rr * math.sin(a0) - oy); p1 = (cx + rr * math.cos(a1) - ox, cy + rr * math.sin(a1) - oy)
        layers.append(f'</g><path class="o-glint" d="M{p0[0]:.0f} {p0[1]:.0f} A{rr:.0f} {rr:.0f} 0 0 1 {p1[0]:.0f} {p1[1]:.0f}"/><g transform="{tr}">')
    widths = {i: (np.ptp(np.nonzero((keys == i).any(0))[0]) if (keys == i).any() else 0) for i in range(1, len(M["keyrc"]) + 1)}
    longest = max(widths, key=widths.get)
    for i, (r, c) in enumerate(M["keyrc"], 1):
        m = keys == i
        if m.sum() < 200: continue
        tr, d = trace(m, turd=200); layers.append(f'<path class="o-key" data-key="{r}-{c}"{" data-long=\"1\"" if i == longest else ""} d="{d}"/>')
    for cls, tol in [("o-line", 0.4), ("o-frame", 0.4), ("o-eye", 0.4), ("o-brow", 0.4)]:
        m = M[cls[2:]]
        if m.any(): tr, d = trace(m, tol=tol); layers.append(f'<path class="{cls}" d="{d}"/>')
    body = f'<g transform="{tr}">{"".join(layers)}</g>'.replace(f'<g transform="{tr}"></g>', "")
    vb = f"0 0 {x1 - x0} {y1 - y0}" if crop else f"{x0} {y0} {x1 - x0} {y1 - y0}"
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" class="octo octo-{name}" role="img" aria-label="{LABEL[name]}"><style>{style}</style>{body}</svg>'
    open(f"{o}/octo-{name}.svg", "w").write(svg)
    print(name, vb, len(svg) // 1024, "KB")
for name in ["basis", "surprise", "thinking", "wave"]:
    M = masks(o, name)
    build(name, M)
    if name == "basis": build("head", M, crop=(585, 425, 1515, 1000))
