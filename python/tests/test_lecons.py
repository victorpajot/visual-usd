"""Parité entre l'API USD de Pixar (pxr, paquet usd-core) et le mini moteur TypeScript du site.

fixtures/lecons.json est produit par le mini moteur (tests/fixtures.test.ts). Pour chaque leçon :
 - le script python/lecons/*.py affiché dans l'app doit donner les mêmes prims, le même default prim et le
   même texte .usda ;
 - chaque texte .usda écrit par le mini moteur, pour toutes les combinaisons de réglages, doit être lu
   par pxr et donner les mêmes prims, puis être réécrit par pxr à l'identique.
"""

import json
import runpy
from pathlib import Path

import pytest
from pxr import Sdf, Usd

ROOT = Path(__file__).resolve().parents[2]
LESSONS = json.loads((ROOT / "fixtures" / "lecons.json").read_text())["lessons"]
VARIANTS = [(lesson_id, k) for lesson_id, ref in sorted(LESSONS.items()) for k in range(len(ref["variants"]))]


@pytest.mark.parametrize("lesson_id", sorted(LESSONS))
def test_script_identique_au_moteur(lesson_id, capsys):
    ref = LESSONS[lesson_id]
    env = runpy.run_path(str(ROOT / ref["script"]))
    assert env["results"] == ref["default"]["prims"]
    # Une leçon qui ne désigne pas de default prim n'a pas à définir la variable.
    assert env.get("default_prim", "") == ref["default"]["defaultPrim"]
    assert env["usda"] == ref["default"]["usda"]


@pytest.mark.parametrize("lesson_id,k", VARIANTS)
def test_usda_du_moteur_lu_par_pxr(lesson_id, k):
    variant = LESSONS[lesson_id]["variants"][k]
    layer = Sdf.Layer.CreateAnonymous(".usda")
    assert layer.ImportFromString(variant["usda"]), variant["values"]
    stage = Usd.Stage.Open(layer)
    prims = [[str(prim.GetPath()), prim.GetTypeName()] for prim in stage.Traverse()]
    assert prims == variant["prims"], variant["values"]
    default_prim = stage.GetDefaultPrim()
    assert (str(default_prim.GetPath()) if default_prim else "") == variant["defaultPrim"], variant["values"]
    assert layer.ExportToString() == variant["usda"], variant["values"]
