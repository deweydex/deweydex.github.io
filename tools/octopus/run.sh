#!/usr/bin/env bash
# Rebuild the vector assets and standalone palette editor with Node and Python 3.
# Use "builder" to repack the checked-in assets after a template or palette edit.
# Check all five poses with node tools/octopus/check.mjs.
# Keep site settings intact. The original JPG tracing experiments are separate.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$here/../../content/assets/octopus"
if [ "${1:-}" != builder ]; then
  node "$here/draw.mjs" "$out"
fi
python3 -I "$here/make_builder.py" "$here" "$out/index.html"
[ -f "$out/settings.json" ] || cp "$here/octo-settings.json" "$out/settings.json"
