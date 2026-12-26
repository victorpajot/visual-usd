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

# CAPTURE_ONLY="layer" ne refait que les captures des leçons nommées.
for lesson in ${CAPTURE_ONLY:-stage attributes paths schemas transforms animation layer sublayers specifiers session references payloads variants inherits specializes livrps kinds purpose primvars instances pointinstancer collections materials lights render hydra}; do
  # Le fichier de la leçon, tel que le mini moteur l'écrit pour les réglages par défaut.
  # Il s'appelle shot.usda, comme dans les leçons : usdview affiche le nom du layer.
  mkdir -p "$work/$lesson"
  # Les autres fichiers du plan (sublayers, assets) sont écrits à côté de lui.
  python - "$root/fixtures/lecons.json" "$lesson" "$work/$lesson" <<'PY'
import json, os, sys
fixtures, lesson, folder = sys.argv[1:]
default = json.load(open(fixtures))["lessons"][lesson]["default"]
for name, text in {"shot.usda": default["usda"], **default["layers"]}.items():
    os.makedirs(os.path.dirname(os.path.join(folder, name)), exist_ok=True)
    open(os.path.join(folder, name), "w").write(text)
PY
  # Le prim sélectionné à l'ouverture : celui que la leçon regarde, à sa place dans son fichier.
  select=/Set/Props/Ball
  [ "$lesson" = schemas ] && select=/Set/Props/Crate
  [ "$lesson" = transforms ] && select=/Set/Pole
  [ "$lesson" = layer ] && select=/Set/Props/Crate
  [ "$lesson" = sublayers ] && select=/Set/Pole
  [ "$lesson" = specifiers ] && select=/Set/Props/Cone
  [ "$lesson" = session ] && select=/Set/Pole
  [ "$lesson" = references ] && select=/Set/Props/Barrel1
  [ "$lesson" = payloads ] && select=/Set/Tree1
  [ "$lesson" = variants ] && select=/Set/Tree1
  [ "$lesson" = inherits ] && select=/Set/Props/Cone
  [ "$lesson" = specializes ] && select=/Set/Props/Barrel3/Body
  [ "$lesson" = livrps ] && select=/Set/Props/Sign
  [ "$lesson" = kinds ] && select=/Set/Props/Barrel1
  [ "$lesson" = purpose ] && select=/Set/Tree1/Proxy
  [ "$lesson" = primvars ] && select=/Set/Ground
  [ "$lesson" = instances ] && select=/Set/Lights
  [ "$lesson" = pointinstancer ] && select=/Set/Rocks
  [ "$lesson" = collections ] && select=/Set
  [ "$lesson" = materials ] && select=/Set/Looks/Wood/Surface
  [ "$lesson" = lights ] && select=/Set/Lights/Fill
  [ "$lesson" = render ] && select=/Render/Settings
  [ "$lesson" = hydra ] && select=/Set/Looks/Wood
  CAPTURE_LESSON="$lesson" testusdview --defaultsettings --complexity high --select "$select" \
    --testScript "$root/tools/captures/shots.py" "$work/$lesson/shot.usda"
done
