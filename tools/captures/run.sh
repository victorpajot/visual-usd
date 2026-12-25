#!/usr/bin/env bash
# Refait les captures de usdview des leçons (public/captures/*.png).
#
# usdview n'est pas dans le paquet pip usd-core : il vient ici de conda-forge.
#   micromamba create -n usdview -c conda-forge python=3.12 openusd=26.05 pyside6 pyopengl
# Sans écran, lancer sous Xvfb, en rendu logiciel :
#   LIBGL_ALWAYS_SOFTWARE=1 xvfb-run -a -s "-screen 0 1600x1000x24" micromamba run -n usdview tools/captures/run.sh
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
export CAPTURE_OUT="$root/public/captures"
# Deux pixels par point : les captures restent nettes sur un écran de téléphone.
export QT_SCALE_FACTOR=2
mkdir -p "$CAPTURE_OUT"

for lesson in stage attributes paths schemas transforms; do
  # Le fichier de la leçon, tel que le mini moteur l'écrit pour les réglages par défaut.
  python - "$root/fixtures/lecons.json" "$lesson" "$work/$lesson.usda" <<'PY'
import json, sys
fixtures, lesson, target = sys.argv[1:]
open(target, "w").write(json.load(open(fixtures))["lessons"][lesson]["default"]["usda"])
PY
  # Le prim sélectionné à l'ouverture : celui que la leçon regarde, à sa place dans son fichier.
  select=/Set/Props/Ball
  [ "$lesson" = attributes ] && select=/Set/Ball
  [ "$lesson" = schemas ] && select=/Set/Props/Crate
  [ "$lesson" = transforms ] && select=/Set/Pole
  CAPTURE_LESSON="$lesson" testusdview --defaultsettings --complexity high --select "$select" \
    --testScript "$root/tools/captures/shots.py" "$work/$lesson.usda"
done
