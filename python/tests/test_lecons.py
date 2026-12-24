"""Parité entre l'API USD de Pixar (pxr, paquet usd-core) et le mini moteur TypeScript du site.

fixtures/lecons.json est produit par le mini moteur (tests/fixtures.test.ts).
 - La table des schémas du mini moteur (attributs, types de valeurs, fallbacks) doit être celle de pxr.
 - Les fonctions de path du mini moteur doivent rendre ce que rend `Sdf.Path`.
 - Pour chaque leçon, le script python/lecons/*.py affiché dans l'app doit donner les mêmes prims, les mêmes
   valeurs écrites, le même default prim, les mêmes `results` et le même texte .usda.
 - Chaque texte .usda écrit par le mini moteur, pour toutes les combinaisons de réglages, doit être lu par
   pxr et donner les mêmes prims et les mêmes valeurs, puis être réécrit par pxr à l'identique.
"""

import json
import runpy
from pathlib import Path

import pytest
from pxr import Sdf, Usd

ROOT = Path(__file__).resolve().parents[2]
FIXTURES = json.loads((ROOT / "fixtures" / "lecons.json").read_text())
LESSONS = FIXTURES["lessons"]
SCHEMAS = FIXTURES["schemas"]
VARIANTS = [(lesson_id, k) for lesson_id, ref in sorted(LESSONS.items()) for k in range(len(ref["variants"]))]


def plain(value):
    """Une valeur de pxr ou du JSON, ramenée à des types Python simples et comparables.

    Les nombres deviennent des float (le JSON écrit 2 là où pxr rend 2.0), les booléens restent à part
    (sinon False == 0), les vecteurs et les tableaux deviennent des listes.
    """
    if value is None or isinstance(value, str):
        return value
    if isinstance(value, bool):
        return ("bool", value)
    if isinstance(value, (int, float)):
        return float(value)
    return [plain(item) for item in value]


def prims_of(stage):
    return [[str(prim.GetPath()), prim.GetTypeName()] for prim in stage.Traverse()]


def authored_of(stage):
    return [
        [str(attribute.GetPath()), str(attribute.GetTypeName()), plain(attribute.Get())]
        for prim in stage.Traverse()
        for attribute in prim.GetAuthoredAttributes()
    ]


def default_prim_of(stage):
    prim = stage.GetDefaultPrim()
    return str(prim.GetPath()) if prim else ""


@pytest.mark.parametrize("type_name", sorted(SCHEMAS))
def test_schema_identique_a_pxr(type_name):
    stage = Usd.Stage.CreateInMemory()
    prim = stage.DefinePrim("/Prim", type_name)
    found = [
        [
            attribute.GetName(),
            str(attribute.GetTypeName()),
            attribute.Get(),
            attribute.GetVariability() == Sdf.VariabilityUniform,
            attribute.GetMetadata("allowedTokens"),
        ]
        for attribute in prim.GetAttributes()
    ]
    assert plain(found) == plain(SCHEMAS[type_name])


@pytest.mark.parametrize("row", FIXTURES["paths"], ids=lambda row: row[0])
def test_path_identique_a_sdf_path(row):
    path = Sdf.Path(row[0])
    found = [
        str(path),
        path.name,
        str(path.GetParentPath()),
        str(path.GetPrimPath()),
        path.pathElementCount,
        path.IsPrimPath(),
        path.IsPropertyPath(),
        [str(prefix) for prefix in path.GetPrefixes()],
    ]
    assert found == row


def test_operations_sur_les_paths():
    for path, name, result in FIXTURES["appendChild"]:
        assert str(Sdf.Path(path).AppendChild(name)) == result
    for path, name, result in FIXTURES["appendProperty"]:
        assert str(Sdf.Path(path).AppendProperty(name)) == result
    for path, prefix, result in FIXTURES["hasPrefix"]:
        assert Sdf.Path(path).HasPrefix(prefix) == result, (path, prefix)


@pytest.mark.parametrize("lesson_id", sorted(LESSONS))
def test_script_identique_au_moteur(lesson_id, capsys):
    ref = LESSONS[lesson_id]
    env = runpy.run_path(str(ROOT / ref["script"]))
    stage = env["stage"]
    assert prims_of(stage) == ref["default"]["prims"]
    assert authored_of(stage) == plain(ref["default"]["authored"])
    assert default_prim_of(stage) == ref["default"]["defaultPrim"]
    assert plain(env["results"]) == plain(ref["default"]["results"])
    assert env["usda"] == ref["default"]["usda"]


@pytest.mark.parametrize("lesson_id,k", VARIANTS)
def test_usda_du_moteur_lu_par_pxr(lesson_id, k):
    variant = LESSONS[lesson_id]["variants"][k]
    layer = Sdf.Layer.CreateAnonymous(".usda")
    assert layer.ImportFromString(variant["usda"]), variant["values"]
    stage = Usd.Stage.Open(layer)
    assert prims_of(stage) == variant["prims"], variant["values"]
    assert authored_of(stage) == plain(variant["authored"]), variant["values"]
    assert default_prim_of(stage) == variant["defaultPrim"], variant["values"]
    assert layer.ExportToString() == variant["usda"], variant["values"]
