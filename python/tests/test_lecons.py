"""Parité entre l'API USD de Pixar (pxr, paquet usd-core) et le mini moteur TypeScript du site.

fixtures/lecons.json est produit par le mini moteur (tests/fixtures.test.ts).
 - La table des schémas du mini moteur (attributs, types de valeurs, fallbacks) doit être celle de pxr.
 - L'arbre des classes de schémas (parent, module, concret ou non, attributs de chaque étage) et les
   API schemas du mini moteur doivent être ceux de pxr.
 - Les fonctions de path du mini moteur doivent rendre ce que rend `Sdf.Path`.
 - Les matrices du mini moteur (xformOps, ordre, ancêtres) doivent être celles de `UsdGeom.Xformable`,
   à l'arrondi du calcul près.
 - Les valeurs animées : la plage du plan, les time samples, et ce que rend `attr.Get(time)` avant, entre
   et après eux, interpolé ou tenu, doivent être ceux de pxr.
 - Pour chaque leçon, le script python/lecons/*.py affiché dans l'app doit donner les mêmes prims, les mêmes
   valeurs écrites, le même default prim, les mêmes `results` et le même texte .usda.
 - La scène fil rouge : chaque script ouvre le shot.usda que la leçon précédente enregistre, et les scripts
   lancés à la suite donnent, à chaque étape, les fichiers que le mini moteur attend.
 - La composition : pour un stage de plusieurs layers, les prims, les valeurs retenues et les layers qui
   écrivent chaque prim et chaque attribut (`GetPrimStack`, `GetPropertyStack`) doivent être ceux de pxr.
 - Chaque texte .usda écrit par le mini moteur, pour toutes les combinaisons de réglages, doit être lu par
   pxr et donner les mêmes prims et les mêmes valeurs, puis être réécrit par pxr à l'identique.
"""

import json
import math
import runpy
from pathlib import Path

import pytest
from pxr import Gf, Pcp, Sdf, Usd, UsdGeom, UsdLux, UsdRender, UsdShade

ROOT = Path(__file__).resolve().parents[2]
FIXTURES = json.loads((ROOT / "fixtures" / "lecons.json").read_text())
LESSONS = FIXTURES["lessons"]
SCHEMAS = FIXTURES["schemas"]
# Les leçons dans l'ordre du parcours (le numéro en tête du nom du script), et pour chacune celle d'avant.
ORDERED = sorted(LESSONS, key=lambda lesson_id: LESSONS[lesson_id]["script"])
PREVIOUS = dict(zip(ORDERED, [None, *ORDERED]))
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


def close(found, expected, tolerance=1e-9):
    """Comme ==, à l'arrondi près pour les nombres : un sinus de 90 degrés ne tombe pas sur 1 au même bit partout."""
    if isinstance(found, float) and isinstance(expected, float):
        return abs(found - expected) <= tolerance
    if isinstance(found, list) and isinstance(expected, list):
        return len(found) == len(expected) and all(close(a, b, tolerance) for a, b in zip(found, expected))
    return found == expected


def matrix_of(matrix):
    """Les seize nombres d'un Gf.Matrix4d, ligne par ligne."""
    return [matrix[row][column] for row in range(4) for column in range(4)]


def xforms_of(stage):
    """[path, matrice locale, matrice monde] pour chaque prim d'un stage qui porte des xformOps."""
    xformables = [UsdGeom.Xformable(prim) for prim in stage.Traverse()]
    if not any(prim.GetAttribute("xformOpOrder").HasAuthoredValue() for prim in stage.Traverse()):
        return []
    time = Usd.TimeCode.Default()
    return [
        [str(x.GetPrim().GetPath()), matrix_of(x.GetLocalTransformation()), matrix_of(x.ComputeLocalToWorldTransform(time))]
        for x in xformables
    ]


def time_range_of(stage):
    """La plage du plan et sa cadence, puis si le fichier écrit le début et la fin."""
    return [stage.GetStartTimeCode(), stage.GetEndTimeCode(), stage.GetTimeCodesPerSecond(), stage.GetFramesPerSecond(), stage.HasAuthoredTimeCodeRange()]


def sampled_attributes(stage):
    return [attribute for prim in stage.Traverse() for attribute in prim.GetAuthoredAttributes() if attribute.GetNumTimeSamples()]


def probe_times(stage):
    """Les time codes d'essai : de un avant le premier time sample du stage à un après le dernier, par demi-pas."""
    times = [time for attribute in sampled_attributes(stage) for time in attribute.GetTimeSamples()]
    if not times:
        return []
    first, last = math.floor(min(times)) - 1, math.ceil(max(times)) + 1
    return [first + k / 2 for k in range(2 * (last - first) + 1)]


def samples_of(stage):
    """[path, time codes, [time code, valeur interpolée, valeur tenue]…] pour chaque attribut animé."""
    probes = probe_times(stage)
    found = []
    for attribute in sampled_attributes(stage):
        linear = [attribute.Get(time) for time in probes]
        stage.SetInterpolationType(Usd.InterpolationTypeHeld)
        held = [attribute.Get(time) for time in probes]
        stage.SetInterpolationType(Usd.InterpolationTypeLinear)
        found.append([str(attribute.GetPath()), attribute.GetTimeSamples(), [list(row) for row in zip(probes, linear, held)]])
    return found


def timed_xforms_of(stage):
    """[time code, path, matrice locale, matrice monde] pour les prims dont la place change avec le temps."""

    def moves(prim):
        return prim.IsA(UsdGeom.Xformable) and UsdGeom.Xformable(prim).TransformMightBeTimeVarying()

    moving = [prim for prim in stage.Traverse() if any(moves(p) for p in [prim, *ancestors_of(prim)])]
    return [
        [time, str(prim.GetPath()), matrix_of(UsdGeom.Xformable(prim).GetLocalTransformation(time)), matrix_of(UsdGeom.Xformable(prim).ComputeLocalToWorldTransform(time))]
        for time in probe_times(stage)
        if time == int(time)
        for prim in moving
    ]


def ancestors_of(prim):
    parent = prim.GetParent()
    return [] if parent.IsPseudoRoot() else [parent, *ancestors_of(parent)]


def check_time(stage, ref, context=None):
    """La plage du plan, les time samples et les valeurs lues à chaque time code d'essai, comme le mini moteur."""
    assert plain(time_range_of(stage)) == plain(ref["timeRange"]), context
    assert close(plain(samples_of(stage)), plain(ref["samples"])), context
    assert close(plain(timed_xforms_of(stage)), plain(ref["timedXforms"])), context


def prims_of(stage):
    return [[str(prim.GetPath()), prim.GetTypeName()] for prim in stage.Traverse()]


def every_prim_of(stage):
    """Comme prims_of, instance proxies compris : une instance garde ses descendants, hors du parcours ordinaire."""
    return [[str(prim.GetPath()), prim.GetTypeName()] for prim in stage.Traverse(Usd.TraverseInstanceProxies())]


def authored_of(stage):
    return [
        [str(attribute.GetPath()), str(attribute.GetTypeName()), plain(attribute.Get())]
        for prim in stage.Traverse()
        for attribute in prim.GetAuthoredAttributes()
    ]


def layer_name(layer, folder):
    """Le nom d'un layer comme le mini moteur le donne : son fichier, vu du dossier du plan (`assets/barrel.usda`)."""
    if layer.anonymous:
        # Le session layer n'a pas de fichier : pxr l'affiche sous le nom `shot-session.usda`.
        return layer.GetDisplayName()
    return Path(layer.realPath).resolve().relative_to(Path(folder).resolve()).as_posix()


def stacks_of(stage, folder):
    """[path, layers qui l'écrivent, du plus fort au plus faible] pour chaque prim et chaque valeur écrite."""
    found = []
    for prim in stage.Traverse():
        found.append([str(prim.GetPath()), [layer_name(spec.layer, folder) for spec in prim.GetPrimStack()]])
        for attribute in prim.GetAuthoredAttributes():
            found.append([str(attribute.GetPath()), [layer_name(spec.layer, folder) for spec in attribute.GetPropertyStack()]])
    return found


def write_files(folder, usda, layers):
    """Écrit shot.usda et les fichiers qu'il cite (sublayers, assets) dans un dossier."""
    (folder / "shot.usda").write_text(usda)
    for name, text in layers.items():
        (folder / name).parent.mkdir(parents=True, exist_ok=True)
        (folder / name).write_text(text)


def check_files(folder, usda, layers, context=None):
    """Les fichiers du dossier sont, caractère pour caractère, ceux que le mini moteur écrit."""
    assert (folder / "shot.usda").read_text() == usda, context
    for name, text in layers.items():
        assert (folder / name).read_text() == text, (context, name)


ARCS = {
    Pcp.ArcTypeRoot: "root",
    Pcp.ArcTypeInherit: "inherit",
    Pcp.ArcTypeVariant: "variant",
    Pcp.ArcTypeReference: "reference",
    Pcp.ArcTypePayload: "payload",
    Pcp.ArcTypeSpecialize: "specialize",
}


def arcs_of(stage, folder):
    """Pour chaque prim fait de plusieurs sites : [path, [arc, root layer du site, path du site]], du plus fort au plus faible."""
    found = []
    for prim in stage.Traverse():
        sites = []

        def visit(node):
            if node.hasSpecs and not node.isInert:
                sites.append([ARCS[node.arcType], layer_name(node.layerStack.identifier.rootLayer, folder), str(node.path)])
            for child in node.children:
                visit(child)

        visit(prim.GetPrimIndex().rootNode)
        if len(sites) > 1:
            found.append([str(prim.GetPath()), sites])
    return found


def not_traversed_of(stage):
    """Les prims que Traverse() ne rend pas : [path, genre, IsDefined(), IsAbstract()], dans l'ordre de TraverseAll()."""
    return [
        [str(prim.GetPath()), str(prim.GetSpecifier()), prim.IsDefined(), prim.IsAbstract()]
        for prim in stage.TraverseAll()
        if not prim.IsDefined() or prim.IsAbstract()
    ]


def instances_of(stage):
    """Les instances de chaque prototype : leurs paths triés, un groupe par prototype."""
    return sorted(sorted(str(prim.GetPath()) for prim in prototype.GetInstances()) for prototype in stage.GetPrototypes())


def proxies_of(stage):
    """Chaque instance proxy : [path, type, [nom, valeur] de ses attributs écrits]."""
    return [
        [str(prim.GetPath()), prim.GetTypeName(), [[attribute.GetName(), plain(attribute.Get())] for attribute in prim.GetAuthoredAttributes()]]
        for prim in stage.Traverse(Usd.TraverseInstanceProxies())
        if prim.IsInstanceProxy()
    ]


def relationships_of(stage):
    """Chaque relationship écrite : [path, cibles]."""
    return [[str(rel.GetPath()), [str(target) for target in rel.GetTargets()]] for prim in stage.Traverse() for rel in prim.GetAuthoredRelationships()]


def collections_of(stage):
    """Chaque collection : [path de la collection, paths des prims qu'elle contient]."""
    return [
        [str(collection.GetCollectionPath()), [str(path) for path in Usd.CollectionAPI.ComputeIncludedPaths(collection.ComputeMembershipQuery(), stage)]]
        for prim in stage.Traverse()
        for collection in Usd.CollectionAPI.GetAllCollections(prim)
    ]


def connections_of(stage):
    """Chaque attribut branché : [path de l'attribut, paths des attributs auxquels il est branché], triés par path."""
    return sorted(
        [str(attribute.GetPath()), [str(path) for path in attribute.GetConnections()]]
        for prim in stage.Traverse()
        for attribute in prim.GetAttributes()
        if attribute.HasAuthoredConnections()
    )


def bindings_of(stage):
    """Chaque prim qui a un binding : [path, path de son material ou None, path de la relationship retenue]."""
    out = []
    for prim in stage.Traverse():
        material, binding = UsdShade.MaterialBindingAPI(prim).ComputeBoundMaterial()
        if binding:
            out.append([str(prim.GetPath()), str(material.GetPath()) if material else None, str(binding.GetPath())])
    return out


def surfaces_of(stage):
    """Le shader de surface de chaque material pour les render contexts universel, glslfx et ri : [path, [paths ou None]]."""
    out = []
    for prim in stage.Traverse():
        if prim.IsA(UsdShade.Material):
            sources = [UsdShade.Material(prim).ComputeSurfaceSource(context)[0] for context in ("", "glslfx", "ri")]
            out.append([str(prim.GetPath()), [str(source.GetPath()) if source else None for source in sources]])
    return out


def render_of(stage):
    """Le rendu que le stage désigne : [path du RenderSettings, path de sa caméra ou None, paths de ses images]."""
    settings = UsdRender.Settings.GetStageRenderSettings(stage)
    if not settings:
        return None
    camera = settings.GetCameraRel().GetTargets()
    return [str(settings.GetPath()), str(camera[0]) if camera else None, [str(path) for path in settings.GetProductsRel().GetTargets()]]


def check_instances(stage, ref, context=None):
    assert render_of(stage) == ref["render"], context
    assert surfaces_of(stage) == ref["surfaces"], context
    assert relationships_of(stage) == ref["relationships"], context
    assert connections_of(stage) == ref["connections"], context
    assert bindings_of(stage) == ref["bindings"], context
    assert collections_of(stage) == ref["collections"], context
    assert instances_of(stage) == ref["instances"], context
    assert close(plain(proxies_of(stage)), plain(ref["proxies"])), context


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


MODULES = {"Usd": Usd, "UsdGeom": UsdGeom, "UsdLux": UsdLux, "UsdRender": UsdRender, "UsdShade": UsdShade}


@pytest.mark.parametrize("name,module,parent,concrete,own,python", FIXTURES["schemaClasses"], ids=lambda value: value if isinstance(value, str) else None)
def test_classe_de_schema_identique_a_pxr(name, module, parent, concrete, own, python):
    """La place d'une classe dans l'arbre, son module et sa classe Python, et les attributs que son étage apporte."""
    registry = Usd.SchemaRegistry
    schema_type = registry.GetTypeFromSchemaTypeName(name)
    assert schema_type == Tf_type_of(getattr(MODULES[module], python))
    assert registry.IsConcrete(schema_type) == concrete
    ancestors = [registry.GetSchemaTypeName(ancestor) for ancestor in schema_type.GetAllAncestorTypes()]
    assert ancestors[0] == name
    # Typed est la base des types : au-dessus, il ne reste que la base commune à tous les schémas.
    assert (None if ancestors[1] == "SchemaBase" else ancestors[1]) == parent
    if own is not None:
        cls = getattr(MODULES[module], python)
        inherited = set(cls.GetSchemaAttributeNames(True)) - set(cls.GetSchemaAttributeNames(False))
        # Une forme redéclare `extent` pour lui donner un fallback : l'attribut vient de plus haut.
        assert sorted(set(cls.GetSchemaAttributeNames(False)) - inherited - ({"extent"} if parent == "Gprim" else set())) == own


def Tf_type_of(cls):
    from pxr import Tf

    return Tf.Type.Find(cls)


@pytest.mark.parametrize("api_name", sorted(FIXTURES["apiSchemas"]))
def test_api_schema_identique_a_pxr(api_name):
    """Les attributs qu'un API schema apporte au prim qui le reçoit, et ce qu'en disent HasAPI et le fichier."""
    stage = Usd.Stage.CreateInMemory()
    prim = stage.DefinePrim("/Prim", "Sphere")
    before = set(prim.GetPropertyNames())
    # Un API schema appliqué sous un nom, `CollectionAPI:hero` : le schéma, puis le nom.
    applied = api_name.split(":", 1)
    assert not prim.HasAPI(*applied)
    assert prim.ApplyAPI(*applied)
    assert prim.HasAPI(*applied) and prim.GetAppliedSchemas() == [api_name]
    found = [
        [
            attribute.GetName(),
            str(attribute.GetTypeName()),
            attribute.Get(),
            attribute.GetVariability() == Sdf.VariabilityUniform,
            attribute.GetMetadata("allowedTokens"),
        ]
        for attribute in prim.GetAttributes()
        if attribute.GetName() not in before
    ]
    assert plain(found) == plain(FIXTURES["apiSchemas"][api_name])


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


def op_value(type_name, value):
    """La valeur du JSON, dans le type que l'op attend : un nombre, un triplet, un quaternion, une matrice."""
    if type_name == "orient":
        return Gf.Quatf(*value)
    if type_name == "transform":
        return Gf.Matrix4d(*[number for row in value for number in row])
    return tuple(value) if isinstance(value, list) else value


def test_types_d_ops_identiques_a_pxr():
    """Tous les types d'ops de UsdGeom.XformOp, et le type de valeur que leur donne Add…Op()."""
    found = []
    for name in dir(UsdGeom.XformOp):
        if name.startswith("Type") and name not in ("Type", "TypeInvalid"):
            stage = Usd.Stage.CreateInMemory()
            op = getattr(UsdGeom.Xformable(stage.DefinePrim("/Prim", "Xform")), f"Add{name[4:]}Op")()
            found.append([str(op.GetOpName()).removeprefix("xformOp:"), str(op.GetAttr().GetTypeName())])
    assert sorted(found) == FIXTURES["opTypes"]


@pytest.mark.parametrize("ops,expected", FIXTURES["xformCases"], ids=lambda value: None)
def test_matrice_locale_identique_a_xformable(ops, expected):
    stage = Usd.Stage.CreateInMemory()
    xform = UsdGeom.Xformable(stage.DefinePrim("/Prim", "Xform"))
    ordered = []
    for type_name, value, in_order in ops:
        # translate → AddTranslateOp, rotateX → AddRotateXOp.
        op = getattr(xform, f"Add{type_name[0].upper()}{type_name[1:]}Op")()
        assert op.Set(op_value(type_name, value))
        if in_order:
            ordered.append(op)
    xform.SetXformOpOrder(ordered)
    assert close(matrix_of(xform.GetLocalTransformation()), plain(expected))


@pytest.mark.parametrize("lesson_id", sorted(LESSONS))
def test_script_identique_au_moteur(lesson_id, capsys, tmp_path, monkeypatch):
    ref = LESSONS[lesson_id]
    # Le script écrit ou ouvre shot.usda dans le dossier courant : chaque test a le sien, où il trouve
    # le fichier que la leçon précédente laisse (celui du mini moteur, lui-même comparé à pxr ici).
    monkeypatch.chdir(tmp_path)
    previous = PREVIOUS[lesson_id]
    if previous:
        write_files(tmp_path, LESSONS[previous]["end"], LESSONS[previous]["endLayers"])
    env = runpy.run_path(str(ROOT / ref["script"]))
    if ref["default"]["layers"]:
        # Un stage de plusieurs layers se relit dans ses fichiers, que le script a tous enregistrés :
        # un stage ouvert à neuf les compose comme le fera la leçon suivante.
        check_files(tmp_path, env["usda"], ref["default"]["layers"])
        stage = Usd.Stage.Open(str(tmp_path / "shot.usda"))
        assert stacks_of(stage, tmp_path) == ref["default"]["stacks"]
        assert arcs_of(stage, tmp_path) == ref["default"]["arcs"]
    else:
        # Le stage que la leçon montre : celui du texte que le script range dans `usda`. Un script peut encore
        # le modifier avant d'enregistrer (la leçon 3 rend Props de nouveau visible).
        shown = Sdf.Layer.CreateAnonymous(".usda")
        assert shown.ImportFromString(env["usda"])
        stage = Usd.Stage.Open(shown)
    assert prims_of(stage) == ref["default"]["prims"]
    assert not_traversed_of(stage) == ref["default"]["notTraversed"]
    check_instances(stage, ref["default"])
    assert authored_of(stage) == plain(ref["default"]["authored"])
    assert default_prim_of(stage) == ref["default"]["defaultPrim"]
    assert close(plain(env["results"]), plain(ref["default"]["results"]))
    assert close(plain(xforms_of(stage)), plain(ref["default"]["xforms"]))
    check_time(stage, ref["default"])
    assert env["usda"] == ref["default"]["usda"]
    # Les fichiers que le script enregistre sont ceux que la leçon suivante ouvre.
    check_files(tmp_path, ref["end"], ref["endLayers"])


def test_les_scripts_s_enchainent(tmp_path, monkeypatch):
    """Les scripts lancés l'un après l'autre dans le même dossier, comme le ferait un lecteur :
    le premier crée shot.usda, chacun des suivants l'ouvre, le complète et l'enregistre."""
    monkeypatch.chdir(tmp_path)
    for lesson_id in ORDERED:
        ref = LESSONS[lesson_id]
        source = (ROOT / ref["script"]).read_text()
        assert ("Usd.Stage.CreateNew(\"shot.usda\")" in source) == (lesson_id == ORDERED[0]), lesson_id
        assert ("Usd.Stage.Open(\"shot.usda\")" in source) == (lesson_id != ORDERED[0]), lesson_id
        assert "CreateInMemory" not in source, f"{lesson_id} repart d'un stage vide"
        before = every_prim_of(Usd.Stage.Open(str(tmp_path / "shot.usda"))) if lesson_id != ORDERED[0] else []
        env = runpy.run_path(str(ROOT / ref["script"]))
        # Libère le fichier : le script suivant le rouvre.
        del env
        check_files(tmp_path, ref["end"], ref["endLayers"], lesson_id)
        after = every_prim_of(Usd.Stage.Open(str(tmp_path / "shot.usda")))
        assert all(prim in after for prim in before), lesson_id


@pytest.mark.parametrize("case", FIXTURES["composeCases"], ids=lambda case: case["name"])
def test_composition_identique_a_pxr(case, tmp_path):
    """Des plans de plusieurs layers : pxr compose les mêmes prims, les mêmes valeurs, depuis les mêmes layers."""
    write_files(tmp_path, case["usda"], case["layers"])
    stage = Usd.Stage.Open(str(tmp_path / "shot.usda"))
    if case["session"]:
        # Les opinions du session layer : écrites en mémoire, plus fortes que celles des fichiers.
        assert stage.GetSessionLayer().ImportFromString(case["session"])
        assert stage.GetSessionLayer().ExportToString() == case["session"]
    assert prims_of(stage) == case["prims"]
    assert not_traversed_of(stage) == case["notTraversed"]
    check_instances(stage, case)
    assert authored_of(stage) == plain(case["authored"])
    assert stacks_of(stage, tmp_path) == case["stacks"]
    assert arcs_of(stage, tmp_path) == case["arcs"]
    assert [[str(prim.GetPath()), list(prim.GetAppliedSchemas())] for prim in stage.Traverse()] == case["applied"]
    check_time(stage, case)
    for name, text in case["layers"].items():
        assert Sdf.Layer.FindOrOpen(str(tmp_path / name)).ExportToString() == text, name


@pytest.mark.parametrize("lesson_id,k", VARIANTS)
def test_usda_du_moteur_lu_par_pxr(lesson_id, k, tmp_path):
    variant = LESSONS[lesson_id]["variants"][k]
    if variant["layers"]:
        # Plusieurs layers : pxr les lit dans leurs fichiers, les compose, et les réécrit à l'identique.
        write_files(tmp_path, variant["usda"], variant["layers"])
        layer = Sdf.Layer.FindOrOpen(str(tmp_path / "shot.usda"))
        stage = Usd.Stage.Open(layer)
        assert stacks_of(stage, tmp_path) == variant["stacks"], variant["values"]
        assert arcs_of(stage, tmp_path) == variant["arcs"], variant["values"]
        for name, text in variant["layers"].items():
            assert Sdf.Layer.FindOrOpen(str(tmp_path / name)).ExportToString() == text, (variant["values"], name)
    else:
        layer = Sdf.Layer.CreateAnonymous(".usda")
        assert layer.ImportFromString(variant["usda"]), variant["values"]
        stage = Usd.Stage.Open(layer)
    assert prims_of(stage) == variant["prims"], variant["values"]
    assert not_traversed_of(stage) == variant["notTraversed"], variant["values"]
    check_instances(stage, variant, variant["values"])
    assert authored_of(stage) == plain(variant["authored"]), variant["values"]
    assert default_prim_of(stage) == variant["defaultPrim"], variant["values"]
    assert close(plain(xforms_of(stage)), plain(variant["xforms"])), variant["values"]
    check_time(stage, variant, variant["values"])
    assert layer.ExportToString() == variant["usda"], variant["values"]
