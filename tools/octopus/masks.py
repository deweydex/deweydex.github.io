# The layers of one drawing as boolean masks: outline, glasses, pupils, eyebrows, parts and each key.
import numpy as np
from scipy import ndimage as nd
def disk(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]; return x * x + y * y <= r * r
def masks(o, name):
    z = np.load(f"{o}/maps/{name}-parts.npz")
    part, keymask, ink = z["part"], z["keymask"], z["ink"]
    keyid, keyrc = z["keyid"], z["keyrc"]
    H, W = ink.shape
    yy, xx = np.mgrid[0:H, 0:W]
    line = (ink | (part == 9)) & ~(keymask > 0)
    # pupils and eyebrows: the solid shapes in the face. Seeds survive a wide opening (lines do not);
    # a narrower opening then gives back their corners, and a short dilation the antialiased rim.
    face = (yy > 200) & (yy < 1050) & (xx > 560) & (xx < 1560)
    seeds = nd.binary_opening(ink & face, structure=disk(17))
    sl_, _ = nd.label(seeds)
    keep = np.zeros_like(ink)
    for j, s in enumerate(nd.find_objects(sl_), 1):
        if (sl_[s] == j).sum() > 2500: keep |= sl_ == j
    # eyebrows are rounded bars 60-90px thick and pupils discs 82px across. An opening of radius 24
    # keeps them whole (rounding the corners a little more than drawn) and drops the outline, the
    # glasses and the thick knots where those cross an eyebrow, which are narrower than 48px.
    wide = nd.binary_opening(ink & face, structure=disk(24))
    nl, _ = nd.label(wide)
    ids = np.unique(nl[keep]); ids = ids[ids > 0]
    feat = np.isin(nl, ids)
    # pupils are discs about 41px in radius: their thickest part is a small spot, where an
    # eyebrow's (a bar some 90px across) is a long ridge
    edt = nd.distance_transform_edt(feat)
    pl, pn = nd.label(edt > 34)
    eye = np.zeros_like(ink)
    for j, s in enumerate(nd.find_objects(pl), 1):
        if (pl[s] == j).sum() > 600: continue
        sub = np.where(pl[s] == j, edt[s], 0); iy, ix = np.unravel_index(sub.argmax(), sub.shape)
        cy, cx, r = iy + s[0].start, ix + s[1].start, sub.max()
        eye |= ((yy - cy) ** 2 + (xx - cx) ** 2 <= (r + 4) ** 2) & feat
    brow = feat & ~eye
    # an eyebrow drawn as a straight bar that the outline and glasses run into picks up their knots;
    # square it off: find the bar's long axis, take the median top and bottom edge along it, and
    # keep the ink inside that rounded rectangle
    bl, bn = nd.label(brow)
    for j, s in enumerate(nd.find_objects(bl), 1):
        m = bl == j
        ys, xs = np.nonzero(m); cyx = np.array([ys.mean(), xs.mean()])
        w, v = np.linalg.eigh(np.cov(np.c_[ys, xs].T)); u = v[:, 1]; n = v[:, 0]
        sp = (ys - cyx[0]) * u[0] + (xs - cyx[1]) * u[1]; tp = (ys - cyx[0]) * n[0] + (xs - cyx[1]) * n[1]
        bins = np.round(sp / 6).astype(int); lo, hi = [], []
        for b in np.unique(bins):
            sel = bins == b
            if sel.sum() > 20: lo.append(tp[sel].min()); hi.append(tp[sel].max())
        k = len(lo); lo, hi = np.array(lo[k // 10: k - k // 10]), np.array(hi[k // 10: k - k // 10])
        t0, t1 = np.median(lo), np.median(hi)
        inbar = (tp > t0 + 4) & (tp < t1 - 4)
        s0, s1 = sp[inbar].min(), sp[inbar].max()
        fill = m.sum() / ((s1 - s0) * (t1 - t0))
        straight = np.mean(np.abs(lo - t0) < 6) > 0.7 and np.mean(np.abs(hi - t1) < 6) > 0.7
        touches = (nd.binary_dilation(m, structure=disk(4)) & ink & ~m & ~eye).sum() > 50
        if not (straight and touches): continue
        Y, X = np.mgrid[s[0].start - 40:s[0].stop + 40, s[1].start - 40:s[1].stop + 40]
        S = (Y - cyx[0]) * u[0] + (X - cyx[1]) * u[1]; T = (Y - cyx[0]) * n[0] + (X - cyx[1]) * n[1]
        rr = 14
        dx = np.maximum(np.abs(S - (s0 + s1) / 2) - ((s1 - s0) / 2 - rr), 0); dy = np.maximum(np.abs(T - (t0 + t1) / 2) - ((t1 - t0) / 2 - rr), 0)
        rect = np.hypot(dx, dy) <= rr
        new = np.zeros_like(ink); new[Y.min():Y.max() + 1, X.min():X.max() + 1] = rect
        brow &= ~m; brow |= new & ink & ~eye
        print("  squared an eyebrow", name, round(float(fill), 2))
    # glasses: fit a circle to each rim, take the ink on that ring, and the bridge between
    frame = np.zeros_like(ink); fits = []
    for cx, cy, r in [(802, 769, 220), (1287, 779, 220)]:
        for it in range(4):
            d = np.hypot(xx - cx, yy - cy)
            sel = ink & (np.abs(d - r) < (40 if it == 0 else 16)) & ~feat
            ys_, xs_ = np.nonzero(sel)
            A = np.c_[2 * xs_, 2 * ys_, np.ones(len(xs_))]; b = xs_ ** 2 + ys_ ** 2
            (cx, cy, c), *_ = np.linalg.lstsq(A, b, rcond=None); r = float(np.sqrt(c + cx * cx + cy * cy))
        fits.append((cx, cy, r))
        frame |= ink & (np.abs(np.hypot(xx - cx, yy - cy) - r) < 15)
    (ax, ay, ar), (bx, by, br) = fits
    y0b, y1b, x0b, x1b = int(min(ay, by)) - 45, int(max(ay, by)) + 25, int(ax + ar) - 6, int(bx - br) + 6
    frame[y0b:y1b, x0b:x1b] |= ink[y0b:y1b, x0b:x1b]
    feat = eye | brow
    frame &= ~feat
    line &= ~frame & ~feat
    hole = np.zeros_like(ink)
    return dict(part=part, keys=keyid, keyrc=keyrc, hole=hole, keymask=keymask, ink=ink, line=line, frame=frame, eye=eye, brow=brow, fits=fits)
