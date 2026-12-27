import sys, re, json, pathlib
o, out = sys.argv[1], sys.argv[2]
sys.path.insert(0, o); from settings import PALETTE, DEFAULTS, PRESETS
css = open(f"{o}/octo.css").read()
svgs = {n: re.sub(r"<style>.*?</style>", "", open(pathlib.Path(out).with_name(n + ".svg")).read(), flags=re.S) for n in ["basis", "surprise", "thinking", "wave", "head"]}
t = open(f"{o}/builder.tpl.html").read()
t = t.replace("__OCTO_CSS__", css).replace("__SVGS__", json.dumps(svgs)).replace("__PALETTE__", json.dumps(PALETTE)).replace("__DEFAULTS__", json.dumps(DEFAULTS)).replace("__PRESETS__", json.dumps(PRESETS))
open(out, "w").write(t)
json.dump(DEFAULTS, open(f"{o}/octo-settings.json", "w"), indent=1)
print(len(t) // 1024, "KB")
