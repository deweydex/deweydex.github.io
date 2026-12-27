# The site's octopus colours, its palette and the builder's presets, in one place.
P = {  # name: (mid, soft, deep, night tint)
    "Tangerine": ("#EEAE82", "#F5E2D6", "#7F4D28", "#3B2A1E"),
    "Sky": ("#9CC3E0", "#D7E9F6", "#266186", "#1F303C"),
    "Lilac": ("#C6B5DC", "#EAE2F5", "#664E81", "#312A3B"),
    "Sage": ("#9ECAB1", "#D8ECE0", "#27694A", "#1F3328"),
    "Straw": ("#EDD670", "#F8EEC0", "#755411", "#382C11"),
    "Rose": ("#E0AFB6", "#F7DFE3", "#834552", "#3C272B"),
}
BODY = "#EEA275"
PALETTE = [["Octopus orange", BODY]] + [[f"{n}", v[0]] for n, v in P.items()] + [[f"Pale {n.lower()}", v[1]] for n, v in P.items()] + \
    [[f"Deep {n.lower()}", v[2]] for n, v in P.items()] + [["Plum ink", "#261D31"], ["Paper", "#EEE7ED"], ["Card", "#F7F2F6"],
    ["Night", "#1E1726"], ["Night card", "#292133"], ["Cream", "#F2EBE7"], ["White", "#FFFFFF"], ["Black", "#000000"]]
LIGHT = dict(outlineMode="theme", page="#EEE7ED", line="#261D31", frame=P["Sky"][2], lens=P["Sky"][1], glint="#FFFFFF", glintOn=True,
             eye="#261D31", brow="#261D31", browRim="#F2EBE7", browRimOn=False, body=BODY, sucker=P["Tangerine"][1], suckerMode="own",
             band=P["Sky"][0], cup=P["Straw"][0], badge=P["Straw"][0], key=P["Sky"][0], keyEdge="#261D31", keyEdgeMode="line",
             face="#E2D8E1", spaceBar=P["Tangerine"][0], k1=P["Tangerine"][0], k2=P["Lilac"][0], k3=P["Sage"][0], k4=P["Rose"][0])
DARK = dict(LIGHT, page="#1E1726", line="#F2EBE7", frame=P["Sky"][0], browRimOn=True, browRim="#F2EBE7", keyEdge="#F2EBE7", face="#3A2F48")
# The site uses the same illustration on both backgrounds. Keep the two
# editable palettes independent and leave the other Studio presets intact.
SITE_LOGO = dict(LIGHT, spaceBar=LIGHT["key"])
DEFAULTS = {"v": 1, "light": SITE_LOGO, "dark": dict(SITE_LOGO, page=DARK["page"]),
            "keys": {"pattern": "space", "paint": {}}}
def variant(**kw):
    l, d = dict(LIGHT), dict(DARK)
    for k, v in kw.items():
        if isinstance(v, tuple): l[k], d[k] = v
        else: l[k] = d[k] = v
    return {"light": l, "dark": d}
PRESETS = {
    "Site colours": DEFAULTS,
    "Lilac octopus": variant(body=P["Lilac"][0], sucker=P["Lilac"][1], frame=(P["Straw"][2], P["Straw"][0]), band=P["Tangerine"][0], cup=P["Sky"][0], key=P["Lilac"][1]),
    "Sage octopus": variant(body=P["Sage"][0], sucker=P["Sage"][1], frame=(P["Rose"][2], P["Rose"][0]), band=P["Rose"][0], cup=P["Lilac"][0], key=P["Straw"][0]),
    "Ink only": variant(body=("#FFFFFF", "#1E1726"), sucker=("#FFFFFF", "#1E1726"), lens=("#FFFFFF", "#1E1726"), frame=("#261D31", "#F2EBE7"),
                        band=("#FFFFFF", "#1E1726"), cup=("#FFFFFF", "#1E1726"), badge=("#FFFFFF", "#1E1726"), key=("#261D31", "#F2EBE7"),
                        face=("#FFFFFF", "#1E1726"), eye=("#261D31", "#F2EBE7"), brow=("#261D31", "#F2EBE7"), browRimOn=False, glintOn=False,
                        page=("#FFFFFF", "#1E1726")),
    "Brighter": variant(body="#F29A5C", sucker="#FAD3B4", lens="#D7EAF8", band="#93C6EE", cup="#F0CF70", badge="#F0CF70", key="#93C6EE",
                        spaceBar="#F29A5C", k1="#F29A5C", k2="#C9A8F0", k3="#8ED6B2", k4="#F2A7BA"),
}
# Retaining a pattern must never introduce a coloured key in Ink only.
for theme in PRESETS["Ink only"].values():
    for part in ("spaceBar", "k1", "k2", "k3", "k4"):
        theme[part] = theme["key"]
