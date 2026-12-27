# Sort every pixel of a drawing into a part (body, sucker, lens, key...) and save a coloured check image.
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage as nd
o, name = sys.argv[1], sys.argv[2]
over = json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}
g = np.asarray(Image.open(f"{o}/src/{name}.jpg").convert("L")); H, W = g.shape
ink = g < 140
yy, xx = np.mgrid[0:H, 0:W]
def disk(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]; return x * x + y * y <= r * r
KY = 1625                                # top of the key tops
lenses = [(802, 769, 228), (1287, 779, 228)]
# pupils: deepest ink point near each guess
pupils = []
for gx, gy in [(948, 775), (1141, 775)]:
    best = None
    for dy in range(-24, 25, 2):
        for dx in range(-24, 25, 2):
            m = ((xx[gy-60:gy+60, gx-60:gx+60] - gx - dx) ** 2 + (yy[gy-60:gy+60, gx-60:gx+60] - gy - dy) ** 2 <= 40 ** 2)
            s = ink[gy-60:gy+60, gx-60:gx+60][m].mean()
            if best is None or s > best[0] + 1e-9: best = (s, gx + dx, gy + dy)
    pupils.append((best[1], best[2], 42.0))
# silhouette: close the gaps between keys, fill what is enclosed
closed = nd.binary_closing(ink, structure=disk(16), iterations=1)
sil = nd.binary_fill_holes(closed)
thick0 = nd.binary_opening(ink, structure=disk(14))
tl0, _ = nd.label(thick0)
low = np.zeros_like(ink)
for j, sl in enumerate(nd.find_objects(tl0), 1):
    if sl is not None and (sl[0].start + sl[0].stop) / 2 > KY - 20 and (tl0[sl] == j).sum() > 1500: low[sl] |= tl0[sl] == j
seal = nd.binary_closing(low, structure=disk(15)) & (yy > KY - 40)
# the drawing leaves the right tentacle's inner strip open where it crosses a gap between keys
from PIL import ImageDraw
cut = Image.new("1", (W, H), 0); ImageDraw.Draw(cut).line([(1752, 1590), (1638, 1792)], fill=1, width=7)
seal |= np.asarray(cut)
lab, _ = nd.label(~(ink | seal))
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
cls = np.full((H, W), "", dtype=object)
part = np.zeros((H, W), np.uint8)       # 0 none, 1 body, 2 sucker, 3 lens-in, 4 lens-out, 5 keyside, 6 band, 7 cup, 8 badge
n = lab.max()
objs = nd.find_objects(lab)
auto = {}
for i in range(1, n + 1):
    sl = objs[i - 1]
    if sl is None: continue
    m = lab[sl] == i; a = int(m.sum())
    if i in border or a < 150: continue
    ys, xs = np.nonzero(m); ys = ys + sl[0].start; xs = xs + sl[1].start
    cy, cx = ys.mean(), xs.mean(); h = sl[0].stop - sl[0].start; w = sl[1].stop - sl[1].start
    k = 1
    inl = [((xs - lx) ** 2 + (ys - ly) ** 2 <= r * r).mean() for lx, ly, r in lenses]
    if max(inl) > 0.9: k = 3
    elif cy > KY - 10 and w > 1.25 * h and a < 12000: k = 5
    elif cy > KY + 20 and 470 < cx < 1830 and a < 12000: k = 5
    elif a < 7000: k = 2
    auto[i] = k
for i, k in auto.items():
    k = over.get(str(i), k)
    part[lab == i] = k
# body: border-connected white inside the silhouette, above the keys
bc = np.isin(lab, list(border))
part[bc & sil & (yy < KY) & (part == 0) & ~ink & ~seal] = over.get("open", 1)
for rid in over.get("clear", []): part[lab == rid] = 0
# each gap: a point, and a box that the pocket must stay inside
GAPS = [((850, 1520), (780, 1400, 940, 1700)), ((1255, 1608), (1170, 1530, 1320, 1660)), ((150, 1770), (60, 1680, 240, 1860)),
        ((306, 1302), (250, 940, 400, 1660))]   # the strip inside the big left tentacle
GAPS += [(tuple(g[0]), tuple(g[1])) for g in over.get("gaps", [])]
for (x, y), (bx0, by0, bx1, by1) in GAPS:
    box = np.zeros_like(ink); box[by0:by1, bx0:bx1] = True
    pl, _ = nd.label(~ink & ~seal & box)
    rid = pl[y, x]
    if not rid: print("  gap point on a line", (x, y)); continue
    m = pl == rid
    part[m] = 0; print("  gap at", (x, y), "area", int(m.sum()))
for i in range(1, n + 1):
    sl = objs[i - 1]
    if sl is None or i in border: continue
    m = lab[sl] == i
    thin = nd.distance_transform_edt(np.pad(m, 1)).max()
    cyy, cxx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
    # the crescent between the two inner lines of the big right tentacle: the page shows through
    if 1690 < cxx < 1960 and 1100 < cyy < 1720 and m.sum() < 8000 and thin < 9: part[sl][m] = 0; continue
    if m.sum() < 2500 and thin < 5.5: part[sl][m] = 9
# below the key line: small open pockets that sit right under the body belong to it (tentacle tips over the keys)
band = (yy >= KY) & ~ink & ~seal & (part == 0)
bl, bn = nd.label(band)
for j, sl in enumerate(nd.find_objects(bl), 1):
    if sl is None or sl[0].start > KY + 2: continue
    m = bl[sl] == j
    if m.sum() > 25000: continue
    top = np.nonzero(m[0])[0] + sl[1].start
    if (part[KY - 3, top] == 1).mean() > 0.6: part[bl == j] = 1
# pupils sit in lens-in
pupils = []
# keys: thick blobs below the key line
thick = nd.binary_opening(ink, structure=disk(19))
tl, tn = nd.label(thick)
keys = []
for j, sl in enumerate(nd.find_objects(tl), 1):
    m = tl[sl] == j; a = int(m.sum())
    ys, xs = np.nonzero(m)
    cy = ys.mean() + sl[0].start; cx = xs.mean() + sl[1].start
    if cy > KY - 20 and a > 1500: keys.append((cy, cx, j))
keys.sort()
rows = []
for cy, cx, j in keys:
    if rows and abs(rows[-1][0][0] - cy) < 60: rows[-1].append((cy, cx, j))
    else: rows.append([(cy, cx, j)])
keymask = np.zeros((H, W), np.uint16)
keyid = np.zeros((H, W), np.uint8); keyrc = []
for r, row in enumerate(rows):
    for c, (cy, cx, j) in enumerate(sorted(row, key=lambda t: t[1])):
        km = nd.binary_dilation(tl == j, structure=disk(6)) & ink
        keymask[km] = 1 + (c + 2 * r) % 5
        keyrc.append((r, c)); keyid[km] = len(keyrc)
np.savez_compressed(f"{o}/maps/{name}-parts.npz", part=part, keymask=keymask, keyid=keyid, keyrc=np.array(keyrc), ink=ink)
# check image
col = {0: (236, 232, 240), 1: (242, 154, 92), 2: (250, 205, 170), 3: (205, 228, 245), 4: (170, 205, 235), 5: (110, 95, 130), 6: (147, 198, 238), 7: (240, 207, 112), 8: (240, 207, 112)}
kc = [(0, 0, 0), (242, 154, 92), (147, 198, 238), (201, 168, 240), (142, 214, 178), (240, 207, 112)]
img = np.zeros((H, W, 3), np.uint8)
for k, c in col.items(): img[part == k] = c
img[ink] = (38, 28, 50)
for k in range(1, 6): img[keymask == k] = kc[k]
img[part == 9] = (38, 28, 50)
Image.fromarray(img).resize((1000, 1000)).save(f"{o}/maps/{name}-check.png")
from PIL import ImageDraw, ImageFont
im = Image.open(f"{o}/maps/{name}-check.png"); d = ImageDraw.Draw(im); f = ImageFont.load_default(size=15)
for i, k in auto.items():
    sl = objs[i - 1]
    if (sl[0].stop - sl[0].start) * (sl[1].stop - sl[1].start) > 1500:
        d.text(((sl[1].start + sl[1].stop) / 4.166 - 6, (sl[0].start + sl[0].stop) / 4.166 - 8), str(i), fill=(0, 0, 0), font=f)
im.save(f"{o}/maps/{name}-check.png")
print(name, "pupils", [(int(a), int(b), round(c)) for a, b, c in pupils], "rows", [len(r) for r in rows],
      "auto", {k: v for k, v in auto.items() if v != 1})
