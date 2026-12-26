"""Quiz de la leçon 13, « Variant sets ».

Niveau 1 : reconnaître ce qu'est un variant set, le rôle de la variant selection, la force d'une opinion écrite sur le prim.
Niveau 2 : prédire le variant retenu sans choix du plan, avec un choix du plan, avec une opinion sur le prim.
Niveau 3 : diagnostiquer des variants restés vides faute de bloc with, un choix de variant mal orthographié.
"""

from quiz.model import API, api_question, question, statements

LESSON = "variants"

ENTETE = """
from pxr import Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
tree = asset.DefinePrim("/Tree", "Xform")
crown = UsdGeom.Cone.Define(asset, "/Tree/Crown")
seasons = tree.GetVariantSets().AddVariantSet("season")
for name, value in (("summer", 3.0), ("autumn", 4.0)):
    seasons.AddVariant(name)
    seasons.SetVariantSelection(name)
    with seasons.GetVariantEditContext():
        crown.CreateHeightAttr(value)
seasons.SetVariantSelection("summer")
asset.SetDefaultPrim(tree)

stage = Usd.Stage.CreateInMemory()
tree1 = stage.DefinePrim("/Set/Tree1")
tree1.GetReferences().AddReference(asset.GetRootLayer().identifier)
height = stage.GetPrimAtPath("/Set/Tree1/Crown").GetAttribute("height")
choice = tree1.GetVariantSet("season")
"""

CHOIX_DE_L_ASSET = ENTETE + """print(choice.GetVariantSelection(), height.Get(), choice.GetVariantNames())
"""

CHOIX_DU_PLAN = ENTETE + """choice.SetVariantSelection("autumn")
print(choice.GetVariantSelection(), height.Get(), seasons.GetVariantSelection())
"""

OPINION_SUR_LE_PRIM = ENTETE + """height.Set(6.0)
choice.SetVariantSelection("autumn")
print(choice.GetVariantSelection(), height.Get(), len(height.GetPropertyStack()))
"""

SANS_BLOC_WITH = """
from pxr import Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
tree = asset.DefinePrim("/Tree", "Xform")
crown = UsdGeom.Cone.Define(asset, "/Tree/Crown")
seasons = tree.GetVariantSets().AddVariantSet("season")
seasons.AddVariant("summer")
seasons.AddVariant("autumn")
seasons.SetVariantSelection("summer")
crown.CreateHeightAttr(3.0)
seasons.SetVariantSelection("autumn")
crown.CreateHeightAttr(4.0)
height = crown.GetHeightAttr()
seasons.SetVariantSelection("summer")
print(height.Get(), len(height.GetPropertyStack()))  # 4.0 1
"""

CHOIX_MAL_ECRIT = ENTETE + """choice.SetVariantSelection("automn")
print(choice.GetVariantSelection(), height.Get(), height.HasAuthoredValue())  # automn 2.0 False
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="variants-variant-set",
        level=1,
        source="concept",
        figure="versions",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un variant set est vraie ?", "Une seule de ces phrases décrit correctement un variant set. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un variant set est fausse ?",
            truths=[
                "Un variant set s'écrit sur un prim du layer.",
                "Chaque variant peut écrire ses propres attributs.",
                "Un prim peut porter plusieurs variant sets à la fois.",
                "Un variant peut ajouter des enfants au prim qui porte le variant set.",
            ],
            falsehoods=[
                "Un variant set s'écrit en tête du layer.",
                "Chaque variant doit vivre dans un fichier à part.",
                "Un prim porte au plus un variant set à la fois.",
                "Les variants d'un variant set se composent ensemble sur le stage.",
                "Un variant change les attributs du prim mais pas ses enfants ni ses descendants.",
                "Le stage tire au hasard un variant quand aucun layer ne nomme celui qu'il veut.",
            ],
            card="Un variant set range plusieurs versions d'un {{or:prim}} sous un même nom. Chaque variant écrit ses propres opinions.",
            explanation="Un variant set est écrit sur un {{or:prim}}, dans le même fichier que lui : un bloc `variantSet \"season\" = { … }` qui contient un bloc par variant. Chaque variant écrit ce qu'un prim spec peut écrire : des attributs, des enfants, des arcs. Un prim peut porter plusieurs variant sets, et le {{turquoise:stage}} retient un variant pour chacun.",
        ),
        en=statements(
            prompts=["Which of these statements about a variant set is true?", "Only one of these sentences describes a variant set correctly. Which one?"],
            reverse="Which of these statements about a variant set is false?",
            truths=[
                "A variant set is written on a prim of the layer.",
                "Each variant can write its own attributes.",
                "A prim can hold several variant sets at the same time.",
                "A variant can add children to the prim that holds the variant set.",
            ],
            falsehoods=[
                "A variant set is written at the top of the layer.",
                "Each variant has to live in a file of its own.",
                "A prim holds at most one variant set at a time.",
                "The variants of a variant set are composed together on the stage.",
                "A variant changes the attributes of the prim but not its children or descendants.",
                "The stage picks a variant at random when no layer names the one it wants.",
            ],
            card="A variant set stores several versions of a {{or:prim}} under one name. Each variant writes its own opinions.",
            explanation="A variant set is written on a {{or:prim}}, in the same file: a `variantSet \"season\" = { … }` block that holds one block per variant. Each variant writes what a prim spec can write: attributes, children, arcs. A prim can hold several variant sets, and the {{turquoise:stage}} keeps one variant for each.",
        ),
    ),
    question(
        id="variants-selection",
        level=1,
        source="concept",
        figure="selectionOpinion",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur la variant selection est vraie ?", "Une seule de ces phrases décrit correctement la variant selection. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur la variant selection est fausse ?",
            truths=[
                "Le choix du plan gagne sur celui de l'asset.",
                "La variant selection nomme le variant que le stage compose.",
                "La variant selection s'écrit parmi les métadonnées d'un prim.",
                "Sans choix du plan le stage retient le variant que l'asset propose.",
            ],
            falsehoods=[
                "Le choix de l'asset gagne sur celui du plan.",
                "Choisir un variant depuis le plan réécrit le fichier de l'asset.",
                "La variant selection s'écrit parmi les métadonnées du layer.",
                "Le stage compose les variants l'un après l'autre et garde le dernier.",
                "Deux prims qui référencent le même asset partagent la même variant selection.",
                "Sans choix du plan le stage retient le premier variant par ordre alphabétique.",
            ],
            card="La variant selection est une opinion écrite sur un {{or:prim}} : celle du {{ciel:layer}} le plus fort désigne le variant composé.",
            explanation="La variant selection est une métadonnée du {{or:prim}} : `variants = { string season = \"autumn\" }`. Comme toute opinion, celle du site le plus fort l'emporte : le plan passe avant l'asset qu'il référence. Si le plan ne dit rien, le choix écrit dans l'asset s'applique. Chaque prim du plan a sa propre variant selection.",
        ),
        en=statements(
            prompts=["Which of these statements about the variant selection is true?", "Only one of these sentences describes the variant selection correctly. Which one?"],
            reverse="Which of these statements about the variant selection is false?",
            truths=[
                "The choice of the shot wins over the one of the asset.",
                "The variant selection names the variant the stage composes.",
                "The variant selection is written among the metadata of a prim.",
                "With no choice from the shot the stage keeps the variant the asset offers.",
            ],
            falsehoods=[
                "The choice of the asset wins over the one of the shot.",
                "Selecting a variant from the shot rewrites the file of the asset.",
                "The variant selection is written among the metadata of the layer.",
                "The stage composes the variants one after the other and keeps the last one.",
                "Two prims that reference the same asset share the same variant selection.",
                "With no choice from the shot the stage keeps the first variant in alphabetical order.",
            ],
            card="The variant selection is an opinion written on a {{or:prim}}: the one of the strongest {{ciel:layer}} names the composed variant.",
            explanation="The variant selection is a metadata of the {{or:prim}}: `variants = { string season = \"autumn\" }`. Like any opinion, the one of the strongest site wins: the shot comes before the asset it references. If the shot says nothing, the choice written in the asset applies. Each prim of the shot has its own variant selection.",
        ),
    ),
    question(
        id="variants-opinion-sur-le-prim",
        level=1,
        source="concept",
        figure="localBeats",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les opinions d'un variant est vraie ?", "Une seule de ces phrases décrit correctement la force d'un variant. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les opinions d'un variant est fausse ?",
            truths=[
                "Une opinion du prim gagne sur celle d'un variant.",
                "Changer de variant laisse intacte une opinion écrite sur le prim.",
                "Effacer l'opinion du prim rend visible celle du variant retenu.",
                "L'opinion d'un variant gagne sur celle qu'apporte une reference du même prim.",
            ],
            falsehoods=[
                "Un variant gagne sur une opinion du prim.",
                "Changer de variant efface les opinions écrites sur le prim.",
                "Un variant retenu met en lecture seule les attributs qu'il écrit.",
                "L'opinion écrite sur le prim s'ajoute à celle du variant pour donner la valeur.",
                "Le stage retient l'opinion la plus récente entre celle du prim et celle du variant.",
                "Une opinion du plan sur un attribut le retire des variants de l'asset.",
            ],
            card="Les opinions écrites sur le {{or:prim}} passent avant celles du variant retenu : changer de variant ne les change pas.",
            explanation="Dans l'ordre de force, les opinions locales, écrites sur le {{or:prim}}, passent avant celles des variants, qui passent avant celles des references. Si le plan écrit une couleur sur le prim, le variant choisi ne la change plus : son opinion est toujours là, mais plus faible. `Clear()` sur l'attribut du plan rend la main au variant.",
        ),
        en=statements(
            prompts=["Which of these statements about the opinions of a variant is true?", "Only one of these sentences describes the strength of a variant correctly. Which one?"],
            reverse="Which of these statements about the opinions of a variant is false?",
            truths=[
                "An opinion on the prim wins over the one of a variant.",
                "Switching variant leaves an opinion written on the prim intact.",
                "Clearing the opinion of the prim reveals the one of the selected variant.",
                "The opinion of a variant wins over the one a reference of the same prim brings.",
            ],
            falsehoods=[
                "A variant wins over an opinion on the prim.",
                "Switching variant erases the opinions written on the prim.",
                "A selected variant makes the attributes it writes read-only.",
                "The opinion written on the prim is added to the one of the variant to give the value.",
                "The stage keeps the most recent opinion between the one of the prim and the variant's.",
                "An opinion of the shot on an attribute removes it from the asset's variants.",
            ],
            card="The opinions written on the {{or:prim}} come before those of the selected variant: switching variant does not change them.",
            explanation="In strength order, local opinions, written on the {{or:prim}}, come before those of variants, which come before those of references. If the shot writes a colour on the prim, the selected variant no longer changes it: its opinion is still there, but weaker. `Clear()` on the attribute of the shot hands it back to the variant.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="variants-choix-de-l-asset",
        level=2,
        source="practice",
        figure="selectionOpinion",
        code=CHOIX_DE_L_ASSET,
        decoys=[
            "summer 3.0 ['summer', 'autumn']",
            "summer 4.0 ['autumn', 'summer']",
            "autumn 4.0 ['autumn', 'summer']",
            "autumn 4.0 ['summer', 'autumn']",
            "autumn 3.0 ['autumn', 'summer']",
            "summer 3.0 ['summer']",
            "summer 2.0 ['autumn', 'summer']",
        ],
        truths=[
            'tree1.HasVariantSets()',
            'len(height.GetPropertyStack()) == 1',
            'len(tree1.GetPrimStack()) == 3',
            '"variants" not in stage.GetRootLayer().ExportToString()',
        ],
        falsehoods=[
            'not tree1.HasVariantSets()',
            'len(height.GetPropertyStack()) == 2',
            'len(tree1.GetPrimStack()) == 2',
            '"variants" in stage.GetRootLayer().ExportToString()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Tree1` retient-il le variant `summer` alors que le plan ne choisit rien ?",
                "L'asset écrit ce choix sur Tree et la reference l'apporte.",
                [
                    "Le variant summer a été créé le premier dans le variant set.",
                    "Le stage retient le dernier variant de la liste.",
                    "AddReference recopie le choix de l'asset dans le root layer du plan.",
                    "Un variant set sans choix du plan compose ses variants et le plus fort gagne.",
                    "GetVariantSelection rend le premier variant de la liste quand aucun n'est choisi.",
                ],
            ),
            card="Sans choix du plan, le variant retenu est celui que l'asset écrit : sa variant selection arrive avec la reference.",
            explanation="L'asset finit par `seasons.SetVariantSelection(\"summer\")` : ce choix est écrit sur `Tree`, dans l'asset. La reference de `Tree1` apporte le prim spec de `Tree`, avec son variant set et ce choix. Le plan n'écrit aucune variant selection : celle de l'asset s'applique, et le feuillage lit `3.0` dans le variant `summer`. `GetVariantNames()` rend les noms par ordre alphabétique.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Tree1` keep the variant `summer` when the shot selects nothing?",
                "The asset writes that choice on Tree and the reference brings it.",
                [
                    "The variant summer was created first in the variant set.",
                    "The stage keeps the last variant of the list.",
                    "AddReference copies the choice of the asset into the root layer of the shot.",
                    "A variant set with no choice from the shot composes its variants and the strongest wins.",
                    "GetVariantSelection returns the first variant of the list when none is selected.",
                ],
            ),
            card="With no choice from the shot, the selected variant is the one the asset writes: its variant selection comes with the reference.",
            explanation="The asset ends with `seasons.SetVariantSelection(\"summer\")`: that choice is written on `Tree`, in the asset. The reference of `Tree1` brings the prim spec of `Tree`, with its variant set and that choice. The shot writes no variant selection: the one of the asset applies, and the crown reads `3.0` in the variant `summer`. `GetVariantNames()` returns the names in alphabetical order.",
        ),
    ),
    api_question(
        id="variants-choix-du-plan",
        level=2,
        source="practice",
        figure="selectionOpinion",
        code=CHOIX_DU_PLAN,
        decoys=["autumn 4.0 autumn", "autumn 3.0 summer", "autumn 3.0 autumn", "summer 3.0 summer", "summer 4.0 summer", "summer 4.0 autumn", "autumn 2.0 summer"],
        truths=[
            '"autumn" in stage.GetRootLayer().ExportToString()',
            'len(height.GetPropertyStack()) == 1',
            'len(tree1.GetPrimStack()) == 3',
            'crown.GetHeightAttr().Get() == 3.0',
        ],
        falsehoods=[
            '"summer" in stage.GetRootLayer().ExportToString()',
            'len(height.GetPropertyStack()) == 2',
            'len(tree1.GetPrimStack()) == 4',
            'crown.GetHeightAttr().Get() == 4.0',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `seasons.GetVariantSelection()` rend-il encore `summer` ?",
                "Le choix du plan s'écrit dans le plan et laisse l'asset intact.",
                [
                    "SetVariantSelection attend un Save pour s'appliquer.",
                    "Un variant set garde en mémoire son premier choix.",
                    "Le choix du plan est plus faible que celui écrit dans l'asset.",
                    "L'objet saisons a été créé avant que le plan choisisse et ne se met plus à jour.",
                    "Le plan écrit son choix dans l'asset mais sous un autre nom de variant set.",
                ],
            ),
            card="Le choix du plan s'écrit dans le plan, sur le {{or:prim}} qui porte la reference. L'asset garde son propre choix.",
            explanation="`choice.SetVariantSelection(\"autumn\")` écrit `variants = { string season = \"autumn\" }` sur `Tree1`, dans le root layer du plan. Cette opinion est plus forte que celle de l'asset : le {{turquoise:stage}} du plan compose `autumn`, et le feuillage lit `4.0`. L'asset n'a pas changé : son propre stage retient toujours `summer`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `seasons.GetVariantSelection()` still return `summer`?",
                "The choice of the shot is written in the shot and leaves the asset intact.",
                [
                    "SetVariantSelection waits for a Save to apply.",
                    "A variant set keeps its first choice in memory.",
                    "The choice of the shot is weaker than the one written in the asset.",
                    "The saisons object was created before the shot selected and no longer updates.",
                    "The shot writes its choice in the asset but under another variant set name.",
                ],
            ),
            card="The choice of the shot is written in the shot, on the {{or:prim}} that holds the reference. The asset keeps its own choice.",
            explanation="`choice.SetVariantSelection(\"autumn\")` writes `variants = { string season = \"autumn\" }` on `Tree1`, in the root layer of the shot. That opinion is stronger than the one of the asset: the {{turquoise:stage}} of the shot composes `autumn`, and the crown reads `4.0`. The asset did not change: its own stage still keeps `summer`.",
        ),
    ),
    api_question(
        id="variants-opinion-du-plan",
        level=2,
        source="practice",
        figure="localBeats",
        code=OPINION_SUR_LE_PRIM,
        decoys=["autumn 4.0 2", "autumn 4.0 1", "autumn 6.0 1", "summer 6.0 2", "summer 3.0 2", "autumn 3.0 2", "summer 6.0 1"],
        truths=[
            'height.GetPropertyStack()[0].layer == stage.GetRootLayer()',
            'str(height.GetPropertyStack()[1].path.GetPrimPath()) == "/Tree{season=autumn}Crown"',
            'len(stage.GetPrimAtPath("/Set/Tree1/Crown").GetPrimStack()) == 3',
            'asset.GetPrimAtPath("/Tree/Crown").GetAttribute("height").Get() == 3.0',
        ],
        falsehoods=[
            'height.GetPropertyStack()[1].layer == stage.GetRootLayer()',
            'str(height.GetPropertyStack()[0].path.GetPrimPath()) == "/Tree{season=autumn}Crown"',
            'len(stage.GetPrimAtPath("/Set/Tree1/Crown").GetPrimStack()) == 2',
            'asset.GetPrimAtPath("/Tree/Crown").GetAttribute("height").Get() == 6.0',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi la hauteur reste-t-elle celle du `Set` après le changement de variant ?",
                "Le Set écrit sur le prim et cette opinion passe avant celle du variant.",
                [
                    "Le Set a été appelé avant le choix du variant.",
                    "Le variant autumn ne contient pas de hauteur pour le feuillage.",
                    "SetVariantSelection échoue quand un attribut du prim a déjà une valeur.",
                    "Une valeur écrite par Set dans le plan est recopiée dans les variants de l'asset.",
                    "Le plan ne peut pas choisir un variant pour un prim venu d'une reference.",
                ],
            ),
            card="Une opinion du plan sur le {{or:prim}} cache celle du variant, quel que soit le variant retenu.",
            explanation="`height.Set(6.0)` écrit un `over` dans le root layer du plan, sur `/Set/Tree1/Crown` : une opinion locale. Le choix `autumn` est bien pris en compte, et le variant apporte toujours `4.0`, mais cette opinion est plus faible : `GetPropertyStack()` montre les deux, celle du plan en premier. L'ordre des appels ne compte pas.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the height stay the one of the `Set` after the variant switch?",
                "The Set writes on the prim and that opinion comes before the variant's.",
                [
                    "The Set was called before the variant was selected.",
                    "The variant autumn holds no height for the crown.",
                    "SetVariantSelection fails when an attribute of the prim already has a value.",
                    "A value written by Set in the shot is copied into the variants of the asset.",
                    "The shot cannot select a variant for a prim that came from a reference.",
                ],
            ),
            card="An opinion of the shot on the {{or:prim}} hides the one of the variant, whichever variant is selected.",
            explanation="`height.Set(6.0)` writes an `over` in the root layer of the shot, on `/Set/Tree1/Crown`: a local opinion. The choice `autumn` is taken into account, and the variant still brings `4.0`, but that opinion is weaker: `GetPropertyStack()` shows both, the one of the shot first. The order of the calls does not matter.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="variants-sans-bloc-with",
        level=3,
        source="code",
        figure="versions",
        code=SANS_BLOC_WITH.replace("  # 4.0 1", ""),
        checks=['height.Get() == 4.0', 'len(height.GetPropertyStack()) == 1', """'double height' not in asset.GetRootLayer().ExportToString().split('variantSet "season"')[1]"""],
        explanation_code=SANS_BLOC_WITH,
        fr=statements(
            context="Ce script devait donner une hauteur par saison. Le feuillage garde la même hauteur quel que soit le variant choisi.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi la hauteur ne suit pas le variant. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Les variants summer et autumn sont restés vides.",
                "Les deux hauteurs sont écrites sur le prim l'une après l'autre.",
                "La seconde écriture remplace la première sur le prim du feuillage.",
                "Un bloc with GetVariantEditContext écrirait chaque hauteur dans son variant.",
            ],
            falsehoods=[
                "Le variant set season n'a pas été créé.",
                "Chaque hauteur est écrite dans le variant choisi juste avant.",
                "SetVariantSelection doit être suivi d'un Save pour changer de variant.",
                "Le variant summer contient les deux hauteurs et le variant autumn est vide.",
                "Une hauteur ne peut pas changer d'un variant à l'autre sur un prim de type Cone.",
                "Le stage compose les deux variants à la fois et retient la plus grande hauteur.",
            ],
            card="`SetVariantSelection` choisit un variant, il n'y écrit pas. Pour écrire dans un variant : `with variantSet.GetVariantEditContext():`.",
            explanation="`SetVariantSelection` change le variant que le {{turquoise:stage}} compose, pas l'endroit où il écrit. Les deux `CreateHeightAttr` écrivent donc sur le {{or:prim}} du feuillage : la seconde valeur remplace la première, et les variants restent vides. Pour écrire dans le variant choisi, les appels vont dans un bloc `with seasons.GetVariantEditContext():`.",
        ),
        en=statements(
            context="This script was meant to give one height per season. The crown keeps the same height whichever variant is selected.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the height does not follow the variant. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The variants summer and autumn stayed empty.",
                "Both heights are written on the prim one after the other.",
                "The second write replaces the first one on the prim of the crown.",
                "A with GetVariantEditContext block would write each height in its variant.",
            ],
            falsehoods=[
                "The variant set season was not created.",
                "Each height is written in the variant selected just before.",
                "SetVariantSelection has to be followed by a Save to switch variant.",
                "The variant summer holds both heights and the variant autumn has stayed empty.",
                "A height cannot change from one variant to another on a prim of type Cone.",
                "The stage composes both variants at once and keeps the greater height.",
            ],
            card="`SetVariantSelection` selects a variant, it does not write into it. To write in a variant: `with variantSet.GetVariantEditContext():`.",
            explanation="`SetVariantSelection` changes the variant the {{turquoise:stage}} composes, not the place where it writes. So both `CreateHeightAttr` calls write on the {{or:prim}} of the crown: the second value replaces the first, and the variants stay empty. To write in the selected variant, the calls go inside a `with seasons.GetVariantEditContext():` block.",
        ),
    ),
    question(
        id="variants-choix-mal-ecrit",
        level=3,
        source="practice",
        figure="oneVariant",
        code=CHOIX_MAL_ECRIT.replace("  # automn 2.0 False", ""),
        checks=['choice.GetVariantSelection() == "automn"', 'not height.HasAuthoredValue()', '"automn" not in choice.GetVariantNames()'],
        explanation_code=CHOIX_MAL_ECRIT,
        fr=statements(
            context="Après ce choix, le feuillage ne prend ni la hauteur de l'été ni celle de l'automne : il lit le fallback de son schéma.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi le feuillage lit le fallback. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le variant set de l'asset n'a pas de variant de ce nom.",
                "Le plan écrit ce choix tel quel sur le prim Tree1.",
                "Le stage ne compose pas de variant pour ce variant set.",
                "Le choix du plan cache celui de l'asset sans mener à un variant.",
            ],
            falsehoods=[
                "Le stage retombe sur le choix de l'asset.",
                "SetVariantSelection refuse un nom de variant inconnu.",
                "Le plan a créé un variant vide du nom demandé dans l'asset.",
                "Le stage retient le variant dont le nom ressemble le plus au choix.",
                "Le choix inconnu retire le variant set du prim et de ses descendants.",
                "La hauteur lue vient du variant autumn car son nom commence comme le choix.",
            ],
            card="Un choix qui ne correspond à aucun variant est écrit quand même : le {{turquoise:stage}} ne compose alors aucun variant, sans erreur.",
            explanation="`SetVariantSelection(\"automn\")` écrit ce nom sur `Tree1` sans vérifier qu'un variant le porte. Cette opinion du plan est plus forte que le choix de l'asset, donc `summer` ne s'applique plus ; mais aucun variant ne s'appelle `automn` : le {{turquoise:stage}} n'en compose aucun. La hauteur n'est plus écrite nulle part, et `Get()` rend le fallback du schéma Cone.",
        ),
        en=statements(
            context="After this choice, the crown takes neither the summer height nor the autumn one: it reads the fallback of its schema.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the crown reads the fallback. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The variant set of the asset has no variant of that name.",
                "The shot writes that choice as it is on the prim Tree1.",
                "The stage composes no variant for that variant set.",
                "The choice of the shot hides the asset's one without leading to a variant.",
            ],
            falsehoods=[
                "The stage falls back on the choice of the asset.",
                "SetVariantSelection refuses an unknown variant name.",
                "The shot created an empty variant of the requested name in the asset.",
                "The stage keeps the variant whose name is the closest to the choice.",
                "The unknown choice removes the variant set from the prim and its descendants.",
                "The height read comes from the variant autumn because its name starts like the choice.",
            ],
            card="A choice that matches no variant is written anyway: the {{turquoise:stage}} then composes no variant, with no error.",
            explanation="`SetVariantSelection(\"automn\")` writes that name on `Tree1` without checking that a variant holds it. That opinion of the shot is stronger than the choice of the asset, so `summer` no longer applies; but no variant is named `automn`: the {{turquoise:stage}} composes none. The height is no longer written anywhere, and `Get()` returns the fallback of the Cone schema.",
        ),
    ),
]
