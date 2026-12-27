#!/usr/bin/env bash
# Rebuild the octopus from the four drawings in src/: sort each drawing's pixels into parts, trace
# every part with potrace, and write the SVGs, the colour builder and the site's colour settings to
# content/assets/octopus/. Needs python3 with numpy, scipy and pillow, and potrace.
#
#   tools/octopus/run.sh            retrace everything and rebuild the builder
#   tools/octopus/run.sh builder    only rebuild the builder (after changing builder.tpl.html or settings.py)
#
# The site's colours live in content/assets/octopus/settings.json. The builder page's "Copy settings"
# gives that file's contents; paste them over it and rebuild the site to change the octopus everywhere.
# This script writes settings.json only when it does not exist yet, so a pasted version is kept.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$here/../../content/assets/octopus"
mkdir -p "$here/maps" "$out"
if [ "${1:-}" != "builder" ]; then
  # Which shape is which differs a little between drawings: these numbers name the regions that the
  # general rules get wrong in each one (see the check images that classify.py writes to maps/).
  python3 -I "$here/classify.py" "$here" basis '{}' &
  python3 -I "$here/classify.py" "$here" surprise '{"2":6,"3":0,"14":7,"10":7}' &
  python3 -I "$here/classify.py" "$here" thinking '{"2":6,"3":0,"15":7,"11":7}' &
  python3 -I "$here/classify.py" "$here" wave '{"17":8,"20":8,"21":8,"gaps":[[[1550,700],[1100,100,1900,1600]]]}' &
  wait
  python3 -I "$here/trace.py" "$here"
  for n in basis surprise thinking wave head; do cp "$here/octo-$n.svg" "$out/$n.svg"; done
fi
python3 -I "$here/make_builder.py" "$here" "$out/index.html"
[ -f "$out/settings.json" ] || cp "$here/octo-settings.json" "$out/settings.json"
rm -f "$here/t.pbm" "$here/t.svg"
