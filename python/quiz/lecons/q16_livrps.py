"""Quiz de la leçon 16, « L'ordre de force : LIVRPS ».

Niveau 1 : reconnaître l'ordre des arcs, ce que local désigne, ce qui se passe derrière un arc.
Niveau 2 : prédire l'opinion qui gagne, celle qui suit quand les plus fortes partent, l'ordre des arcs d'un prim.
Niveau 3 : diagnostiquer une opinion de sublayer qui passe avant un variant, un inherit d'asset qui passe après.
"""

from quiz.model import API, api_question, question, statements

LESSON = "livrps"

ENTETE = """
from pxr import Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
asset_ball = UsdGeom.Sphere.Define(asset, "/Ball")
asset_ball.CreateRadiusAttr(4.0)
asset.SetDefaultPrim(asset_ball.GetPrim())

stage = Usd.Stage.CreateInMemory()
class_ball = stage.CreateClassPrim("/_class_Ball")
UsdGeom.Sphere(class_ball).CreateRadiusAttr(2.0)
class_base = stage.CreateClassPrim("/_class_Base")
UsdGeom.Sphere(class_base).CreateRadiusAttr(6.0)
ball = stage.DefinePrim("/Set/Ball")
ball.GetSpecializes().AddSpecialize("/_class_Base")
ball.GetReferences().AddReference(asset.GetRootLayer().identifier)
ball.GetInherits().AddInherit("/_class_Ball")
sizes = ball.GetVariantSets().AddVariantSet("size")
sizes.AddVariant("big")
sizes.SetVariantSelection("big")
with sizes.GetVariantEditContext():
    UsdGeom.Sphere(ball).CreateRadiusAttr(3.0)
radius = ball.GetAttribute("radius")
"""

QUATRE_OPINIONS = ENTETE + """print(radius.Get(), len(radius.GetPropertyStack()))
"""

SANS_LES_PLUS_FORTES = ENTETE + """ball.GetInherits().ClearInherits()
sizes.ClearVariantSelection()
print(radius.Get(), len(radius.GetPropertyStack()))
"""

ORDRE_DES_ARCS = ENTETE + """arcs = Usd.PrimCompositionQuery(ball).GetCompositionArcs()
print([arc.GetArcType().displayName for arc in arcs])
"""

SUBLAYER_LOCAL = """
from pxr import Sdf, Usd, UsdGeom

anim = Sdf.Layer.CreateAnonymous("anim.usda")
stage = Usd.Stage.CreateInMemory()
stage.GetRootLayer().subLayerPaths.append(anim.identifier)
ball = UsdGeom.Sphere.Define(stage, "/Set/Ball").GetPrim()
sizes = ball.GetVariantSets().AddVariantSet("size")
sizes.AddVariant("big")
sizes.SetVariantSelection("big")
with sizes.GetVariantEditContext():
    UsdGeom.Sphere(ball).CreateRadiusAttr(3.0)
stage.SetEditTarget(anim)
radius = ball.GetAttribute("radius")
radius.Set(5.0)
print(radius.Get())  # 5.0
"""

INHERIT_DANS_L_ASSET = """
from pxr import Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
class_ball = asset.CreateClassPrim("/_class_Ball")
UsdGeom.Sphere(class_ball).CreateRadiusAttr(2.0)
asset_ball = UsdGeom.Sphere.Define(asset, "/Ball")
asset_ball.GetPrim().GetInherits().AddInherit("/_class_Ball")
asset.SetDefaultPrim(asset_ball.GetPrim())

stage = Usd.Stage.CreateInMemory()
ball = stage.DefinePrim("/Set/Ball")
ball.GetReferences().AddReference(asset.GetRootLayer().identifier)
sizes = ball.GetVariantSets().AddVariantSet("size")
sizes.AddVariant("big")
sizes.SetVariantSelection("big")
with sizes.GetVariantEditContext():
    UsdGeom.Sphere(ball).CreateRadiusAttr(3.0)
radius = ball.GetAttribute("radius")
print(radius.Get())  # 3.0
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="livrps-ordre",
        level=1,
        source="concept",
        figure="order",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur l'ordre de force est vraie ?", "Une seule de ces phrases décrit correctement l'ordre LIVRPS. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur l'ordre de force est fausse ?",
            truths=[
                "Un inherit passe avant un variant du même prim.",
                "Un payload est plus faible qu'une reference du même prim.",
                "Une opinion locale passe avant celle de chaque arc du prim.",
                "Un specialize passe après les inherits comme après les references et les payloads.",
            ],
            falsehoods=[
                "Un payload passe avant un inherit du même prim.",
                "Une reference est plus forte qu'un variant du même prim.",
                "Un specialize passe avant un payload écrit sur le même prim.",
                "Une opinion locale passe après celle qu'un inherit apporte au prim.",
                "L'ordre de force suit l'ordre dans lequel le script ajoute les arcs sur le prim composé.",
                "L'arc dont l'opinion a été écrite en dernier dans le fichier gagne sur les autres arcs du prim.",
            ],
            card="Du plus fort au plus faible : local, inherits, variant sets, references, payloads, specializes. Les initiales donnent LIVRPS.",
            explanation="Quand plusieurs arcs donnent une opinion sur la même valeur, leur genre décide : les opinions locales d'abord, puis celles des inherits, des variant sets, des references, des payloads, et enfin des specializes. L'ordre des appels dans un script, ou des lignes dans un fichier, ne change rien entre deux arcs de genres différents.",
        ),
        en=statements(
            prompts=["Which of these statements about the strength order is true?", "Only one of these sentences describes the LIVRPS order correctly. Which one?"],
            reverse="Which of these statements about the strength order is false?",
            truths=[
                "An inherit comes before a variant of the same prim.",
                "A payload is weaker than a reference of the same prim.",
                "A local opinion comes before the one of each arc of the prim.",
                "A specialize comes after inherits as well as after references and payloads.",
            ],
            falsehoods=[
                "A payload comes before an inherit of the prim.",
                "A reference is stronger than a variant of the same prim.",
                "A specialize comes before a payload written on the same prim.",
                "A local opinion comes after the one an inherit brings to the prim.",
                "The strength order follows the order in which the script adds the arcs on the prim.",
                "The arc whose opinion was written last in the file wins over the other arcs of the prim.",
            ],
            card="From strongest to weakest: local, inherits, variant sets, references, payloads, specializes. The initials spell LIVRPS.",
            explanation="When several arcs give an opinion on the same value, their kind decides: local opinions first, then those of inherits, variant sets, references, payloads, and finally specializes. The order of the calls in a script, or of the lines in a file, changes nothing between two arcs of different kinds.",
        ),
    ),
    question(
        id="livrps-local",
        level=1,
        source="concept",
        figure="local",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les opinions locales est vraie ?", "Une seule de ces phrases décrit correctement ce que local désigne. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les opinions locales est fausse ?",
            truths=[
                "Local couvre le root layer et chacun de ses sublayers.",
                "Une opinion d'un sublayer passe avant celle d'un inherit.",
                "Entre deux opinions locales le layer le plus fort du layer stack gagne.",
                "Une opinion du session layer est locale et passe avant celle du root layer.",
            ],
            falsehoods=[
                "Local couvre le root layer sans ses sublayers.",
                "Une opinion d'un sublayer passe après celle d'une reference.",
                "Un sublayer est un arc de composition plus faible qu'un payload.",
                "Une opinion du session layer passe après celles des references du prim.",
                "Entre deux opinions locales celle du layer le plus faible du layer stack gagne.",
                "Une opinion locale est écrite par le script qui ouvre le stage et non lue dans un fichier.",
            ],
            card="Local désigne tout le layer stack du plan : session layer, root layer et sublayers. Leurs opinions passent avant celles des arcs.",
            explanation="Le L de LIVRPS couvre tous les layers du layer stack : le session layer, le root layer, puis les sublayers. Une opinion écrite sur le {{or:prim}} dans l'un d'eux est locale, et passe avant celles des arcs. Entre deux opinions locales, l'ordre du layer stack décide : le layer le plus fort gagne.",
        ),
        en=statements(
            prompts=["Which of these statements about local opinions is true?", "Only one of these sentences describes what local means correctly. Which one?"],
            reverse="Which of these statements about local opinions is false?",
            truths=[
                "Local covers the root layer and each of its sublayers.",
                "An opinion of a sublayer comes before the one of an inherit.",
                "Between two local opinions the strongest layer of the layer stack wins.",
                "An opinion of the session layer is local and comes before the one of the root layer.",
            ],
            falsehoods=[
                "Local covers the root layer without its sublayers.",
                "An opinion of a sublayer comes after the one of a reference.",
                "A sublayer is a composition arc that is weaker than a payload.",
                "An opinion of the session layer comes after those of the references of the prim.",
                "Between two local opinions the one of the weakest layer of the whole layer stack wins.",
                "A local opinion is written by the script that opens the stage and not read from a file.",
            ],
            card="Local means the whole layer stack of the shot: session layer, root layer and sublayers. Their opinions come before those of the arcs.",
            explanation="The L of LIVRPS covers every layer of the layer stack: the session layer, the root layer, then the sublayers. An opinion written on the {{or:prim}} in one of them is local, and comes before those of the arcs. Between two local opinions, the order of the layer stack decides: the strongest layer wins.",
        ),
    ),
    question(
        id="livrps-derriere-un-arc",
        level=1,
        source="concept",
        figure="behind",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur ce qu'un arc apporte est vraie ?", "Une seule de ces phrases décrit correctement ce qui se passe derrière un arc. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce qu'un arc apporte est fausse ?",
            truths=[
                "Le même ordre range les opinions derrière chaque arc.",
                "Un arc apporte un prim que le même ordre a déjà composé.",
                "Un variant écrit dans un asset arrive avec la reference vers cet asset.",
                "Une opinion locale de l'asset référencé garde dans le plan le rang de la reference.",
            ],
            falsehoods=[
                "Un variant passe avant un inherit derrière un arc.",
                "L'ordre LIVRPS vaut pour le prim du plan mais pas derrière ses arcs.",
                "Un variant écrit dans un asset passe avant les opinions locales du plan.",
                "Les opinions venues d'un asset sont rangées par date d'écriture du fichier.",
                "Derrière une reference les arcs de l'asset sont ignorés et ses opinions locales restent.",
                "Une opinion locale de l'asset référencé passe avant un inherit écrit sur le prim du plan.",
            ],
            card="Derrière chaque arc, le même ordre a déjà rangé ce que l'arc apporte. Le tout garde le rang de l'arc.",
            explanation="Une reference ou un payload vise un {{or:prim}} d'un autre layer stack. Ce prim a ses propres opinions locales et ses propres arcs, rangés par le même ordre. Tout cela arrive dans le plan au rang de l'arc : un variant écrit dans l'asset passe après les opinions locales, les inherits et les variants du plan.",
        ),
        en=statements(
            prompts=["Which of these statements about what an arc brings is true?", "Only one of these sentences describes what happens behind an arc correctly. Which one?"],
            reverse="Which of these statements about what an arc brings is false?",
            truths=[
                "The same order sorts the opinions behind each arc.",
                "An arc brings a prim that the same order has already composed.",
                "A variant written in an asset comes with the reference to that asset.",
                "A local opinion of the referenced asset keeps in the shot the rank of the reference.",
            ],
            falsehoods=[
                "A variant comes before an inherit behind an arc.",
                "The LIVRPS order holds for the prim of the shot but not behind its arcs.",
                "A variant written in an asset comes before the local opinions of the shot.",
                "The opinions that came from an asset are sorted by the date the file was written.",
                "Behind a reference the arcs of the asset are ignored whereas its local opinions remain.",
                "A local opinion of the referenced asset comes before an inherit written on the prim of the shot.",
            ],
            card="Behind each arc, the same order has already sorted what the arc brings. The whole keeps the rank of the arc.",
            explanation="A reference or a payload targets a {{or:prim}} of another layer stack. That prim has its own local opinions and its own arcs, sorted by the same order. All of it comes into the shot at the rank of the arc: a variant written in the asset comes after the local opinions, the inherits and the variants of the shot.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="livrps-quatre-opinions",
        level=2,
        source="practice",
        figure="order",
        code=QUATRE_OPINIONS,
        decoys=["3.0 4", "4.0 4", "6.0 4", "2.0 1", "3.0 1", "4.0 3", "6.0 3"],
        truths=[
            'str(radius.GetPropertyStack()[0].path.GetParentPath()) == "/_class_Ball"',
            'str(radius.GetPropertyStack()[3].path.GetParentPath()) == "/_class_Base"',
            'radius.GetPropertyStack()[2].layer == asset.GetRootLayer()',
            'radius.GetPropertyStack()[1].layer == stage.GetRootLayer()',
        ],
        falsehoods=[
            'str(radius.GetPropertyStack()[0].path.GetParentPath()) == "/_class_Base"',
            'str(radius.GetPropertyStack()[3].path.GetParentPath()) == "/_class_Ball"',
            'radius.GetPropertyStack()[1].layer == asset.GetRootLayer()',
            'radius.GetPropertyStack()[2].layer == stage.GetRootLayer()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le rayon de la class `_class_Ball` gagne-t-il ?",
                "Le prim n'écrit pas de rayon et l'inherit est le plus fort des arcs présents.",
                [
                    "La class a été créée avant les autres prims du stage.",
                    "AddInherit est le dernier arc ajouté au prim dans le script.",
                    "Le rayon le plus petit gagne quand plusieurs arcs en proposent un.",
                    "Un inherit gagne sur les opinions locales du prim comme sur ses autres arcs.",
                    "La class et le prim vivent dans le même layer alors que l'asset vit dans un autre fichier.",
                ],
            ),
            card="Sans opinion locale, l'arc le plus fort qui parle gagne : ici l'inherit, avant le variant, la reference et le specialize.",
            explanation="Quatre arcs donnent un rayon : l'inherit (`2.0`), le variant (`3.0`), la reference (`4.0`) et le specialize (`6.0`). Le {{or:prim}} n'écrit pas de rayon lui-même. `GetPropertyStack()` range les quatre opinions dans l'ordre LIVRPS, et `Get()` rend la première : celle de la class. L'ordre des appels dans le script ne compte pas.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the radius of the class `_class_Ball` win?",
                "The prim writes no radius and the inherit is the strongest of the arcs present.",
                [
                    "The class was created before the other prims of the stage.",
                    "AddInherit is the last arc added to the prim in the script.",
                    "The smallest radius wins when several arcs offer one.",
                    "An inherit wins over the local opinions of the prim as well as over its other arcs.",
                    "The class and the prim live in the same layer whereas the asset lives in another file.",
                ],
            ),
            card="With no local opinion, the strongest arc that speaks wins: here the inherit, before the variant, the reference and the specialize.",
            explanation="Four arcs give a radius: the inherit (`2.0`), the variant (`3.0`), the reference (`4.0`) and the specialize (`6.0`). The {{or:prim}} writes no radius itself. `GetPropertyStack()` sorts the four opinions in LIVRPS order, and `Get()` returns the first one: the one of the class. The order of the calls in the script does not matter.",
        ),
    ),
    api_question(
        id="livrps-sans-les-plus-fortes",
        level=2,
        source="practice",
        figure="next",
        code=SANS_LES_PLUS_FORTES,
        decoys=["6.0 2", "3.0 3", "4.0 3", "2.0 4", "6.0 1", "3.0 2", "4.0 4"],
        truths=[
            'radius.GetPropertyStack()[0].layer == asset.GetRootLayer()',
            'str(radius.GetPropertyStack()[1].path.GetParentPath()) == "/_class_Base"',
            'sizes.GetVariantNames() == ["big"]',
            'ball.HasAuthoredInherits() == False',
        ],
        falsehoods=[
            'radius.GetPropertyStack()[1].layer == asset.GetRootLayer()',
            'str(radius.GetPropertyStack()[0].path.GetParentPath()) == "/_class_Base"',
            'sizes.GetVariantNames() == []',
            'ball.HasAuthoredInherits() == True',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le rayon du variant `big` ne s'applique-t-il plus ?",
                "Le prim ne choisit plus ce variant et le stage ne le compose pas.",
                [
                    "Un variant est plus faible qu'une reference écrite sur le même prim.",
                    "ClearInherits retire aussi les variants écrits sur le même prim.",
                    "ClearVariantSelection supprime le variant et ses opinions du layer.",
                    "Le variant big a besoin de l'inherit pour être composé sur le stage.",
                    "Le rayon du variant reste retenu mais GetPropertyStack ne le montre plus.",
                ],
            ),
            card="Quand les opinions les plus fortes partent, la suivante dans l'ordre s'applique : ici la reference, avant le specialize.",
            explanation="`ClearInherits()` retire l'inherit du {{or:prim}}, `ClearVariantSelection()` retire le choix du variant : le variant `big` reste écrit dans le layer, mais le {{turquoise:stage}} ne le compose plus. Il reste deux opinions sur le rayon : celle de la reference (`4.0`), puis celle du specialize (`6.0`). La reference gagne.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the radius of the variant `big` no longer apply?",
                "The prim no longer selects that variant and the stage does not compose it.",
                [
                    "A variant is weaker than a reference written on the same prim.",
                    "ClearInherits also removes the variants written on the same prim.",
                    "ClearVariantSelection deletes the variant and its opinions from the layer.",
                    "The variant big needs the inherit to be composed on the stage.",
                    "The radius of the variant is still kept but GetPropertyStack no longer shows it.",
                ],
            ),
            card="When the strongest opinions go, the next one in the order applies: here the reference, before the specialize.",
            explanation="`ClearInherits()` removes the inherit from the {{or:prim}}, `ClearVariantSelection()` removes the variant selection: the variant `big` stays written in the layer, but the {{turquoise:stage}} no longer composes it. Two opinions on the radius remain: the one of the reference (`4.0`), then the one of the specialize (`6.0`). The reference wins.",
        ),
    ),
    api_question(
        id="livrps-ordre-des-arcs",
        level=2,
        source="code",
        figure="order",
        code=ORDRE_DES_ARCS,
        decoys=[
            "['root', 'specialize', 'reference', 'inherit', 'variant']",
            "['root', 'reference', 'inherit', 'variant', 'specialize']",
            "['root', 'variant', 'inherit', 'reference', 'specialize']",
            "['root', 'inherit', 'reference', 'variant', 'specialize']",
            "['specialize', 'reference', 'variant', 'inherit', 'root']",
            "['root', 'inherit', 'variant', 'specialize', 'reference']",
            "['root', 'specialize', 'inherit', 'variant', 'reference']",
        ],
        truths=[
            'arcs[0].GetTargetPrimPath() == ball.GetPath()',
            'arcs[3].GetTargetLayer() == asset.GetRootLayer()',
            'str(arcs[1].GetTargetPrimPath()) == "/_class_Ball"',
            'str(arcs[4].GetTargetPrimPath()) == "/_class_Base"',
        ],
        falsehoods=[
            'arcs[1].GetTargetPrimPath() == ball.GetPath()',
            'arcs[2].GetTargetLayer() == asset.GetRootLayer()',
            'str(arcs[4].GetTargetPrimPath()) == "/_class_Ball"',
            'str(arcs[1].GetTargetPrimPath()) == "/_class_Base"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi les arcs ne sortent-ils pas dans l'ordre où le script les ajoute ?",
                "Le genre de chaque arc fixe son rang et l'ordre des appels ne compte pas.",
                [
                    "GetCompositionArcs trie les arcs par ordre alphabétique.",
                    "Le stage range les arcs du plus récent au plus ancien.",
                    "Les arcs écrits dans le root layer passent avant ceux qui mènent à un autre fichier.",
                    "Le script ajoute le specialize en premier et le stage le déplace au premier Save.",
                    "PrimCompositionQuery rend les arcs dans l'ordre où le fichier les écrit entre parenthèses.",
                ],
            ),
            card="`Usd.PrimCompositionQuery(prim).GetCompositionArcs()` rend les arcs d'un {{or:prim}} du plus fort au plus faible : `root` d'abord, puis l'ordre LIVRPS.",
            explanation="`GetCompositionArcs()` rend les arcs dans l'ordre de force. Le premier, `root`, est le {{or:prim}} lui-même dans son layer stack : ses opinions locales. Viennent ensuite l'inherit, le variant, la reference et le specialize, quel que soit l'ordre des appels. Chaque arc dit ce qu'il vise : `GetTargetLayer()` et `GetTargetPrimPath()`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why do the arcs not come out in the order the script adds them?",
                "The kind of each arc sets its rank and the order of the calls does not matter.",
                [
                    "GetCompositionArcs sorts the arcs in alphabetical order.",
                    "The stage sorts the arcs from the most recent to the oldest.",
                    "The arcs written in the root layer come before those that lead to another file.",
                    "The script adds the specialize first and the stage moves it at the first Save.",
                    "PrimCompositionQuery returns the arcs in the order the file writes them between parentheses.",
                ],
            ),
            card="`Usd.PrimCompositionQuery(prim).GetCompositionArcs()` returns the arcs of a {{or:prim}} from strongest to weakest: `root` first, then the LIVRPS order.",
            explanation="`GetCompositionArcs()` returns the arcs in strength order. The first one, `root`, is the {{or:prim}} itself in its layer stack: its local opinions. Then come the inherit, the variant, the reference and the specialize, whatever the order of the calls. Each arc says what it targets: `GetTargetLayer()` and `GetTargetPrimPath()`.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="livrps-sublayer-local",
        level=3,
        source="concept",
        figure="local",
        code=SUBLAYER_LOCAL.replace("  # 5.0", ""),
        checks=['radius.Get() == 5.0', 'radius.GetPropertyStack()[0].layer == anim', 'len(radius.GetPropertyStack()) == 2'],
        explanation_code=SUBLAYER_LOCAL,
        fr=statements(
            context="Le variant big écrit un rayon dans le root layer. Un sublayer, plus faible que le root layer, écrit le sien. C'est le rayon du sublayer qui s'applique.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi le rayon du sublayer gagne. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "L'opinion du sublayer est une opinion locale.",
                "Local couvre le root layer et chacun de ses sublayers.",
                "Une opinion locale passe avant celle d'un variant du même prim.",
                "Le rang du layer départage deux opinions locales mais pas une locale et un variant.",
            ],
            falsehoods=[
                "Un sublayer passe avant son root layer.",
                "Le variant big n'est pas choisi sur ce prim du stage.",
                "SetEditTarget a déplacé le variant set dans le sublayer.",
                "Une opinion écrite dans un sublayer compte comme une reference.",
                "Le rayon du sublayer gagne parce qu'il a été écrit après celui du variant de ce prim.",
                "Un variant écrit dans le root layer gagne sur l'opinion locale d'un layer plus faible.",
            ],
            card="Une opinion écrite sur le {{or:prim}} dans un sublayer est locale : elle passe avant un variant, même écrit dans le root layer.",
            explanation="Le rayon du sublayer est écrit sur le {{or:prim}} lui-même, dans un layer du layer stack : c'est une opinion locale. Celui du root layer est écrit dans un variant : il arrive par un arc. Le genre décide d'abord : local avant variant. L'ordre des layers départage deux opinions du même genre, pas deux genres.",
        ),
        en=statements(
            context="The variant big writes a radius in the root layer. A sublayer, weaker than the root layer, writes its own. The radius of the sublayer is the one that applies.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the radius of the sublayer wins. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The opinion of the sublayer is a local opinion.",
                "Local covers the root layer and each of its sublayers.",
                "A local opinion comes before the one of a variant of the same prim.",
                "The layer rank settles two local opinions but not a local one and a variant.",
            ],
            falsehoods=[
                "A sublayer comes before its root layer.",
                "The variant big is not selected on this prim of the stage.",
                "SetEditTarget moved the variant set into the sublayer.",
                "An opinion written in a sublayer counts as a reference.",
                "The radius of the sublayer wins because it was written after the one of the variant.",
                "A variant written in the root layer wins over the local opinion of a weaker layer.",
            ],
            card="An opinion written on the {{or:prim}} in a sublayer is local: it comes before a variant, even one written in the root layer.",
            explanation="The radius of the sublayer is written on the {{or:prim}} itself, in a layer of the layer stack: it is a local opinion. The one of the root layer is written in a variant: it comes through an arc. The kind decides first: local before variant. The order of the layers settles two opinions of the same kind, not two kinds.",
        ),
    ),
    question(
        id="livrps-inherit-dans-l-asset",
        level=3,
        source="practice",
        figure="behind",
        code=INHERIT_DANS_L_ASSET.replace("  # 3.0", ""),
        checks=['radius.Get() == 3.0', 'len(radius.GetPropertyStack()) == 2', 'radius.GetPropertyStack()[1].layer == asset.GetRootLayer()'],
        explanation_code=INHERIT_DANS_L_ASSET,
        fr=statements(
            context="La class de l'asset écrit un rayon, et un inherit est plus fort qu'un variant. C'est pourtant le rayon du variant qui s'applique.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi le rayon du variant gagne. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "La class de l'asset arrive dans le plan par la reference.",
                "Le rayon de la class est écrit dans l'asset et non dans le plan.",
                "Le variant du plan passe avant ce que la reference apporte.",
                "Une opinion du plan sur la class au même path passerait avant le variant.",
            ],
            falsehoods=[
                "Un variant est plus fort qu'un inherit du même prim.",
                "La reference du plan ne compose pas la class de cet asset.",
                "Le rayon de la class a été remplacé par le fallback du schéma.",
                "Le variant gagne parce qu'il a été écrit après la reference dans le script.",
                "Un inherit écrit dans un asset perd son rang et passe après les specializes.",
                "La class de l'asset est abstraite et ses opinions ne sortent pas du fichier.",
            ],
            card="Une opinion écrite dans un asset garde le rang de la reference qui l'apporte, même si elle vient d'une class de cet asset.",
            explanation="Le rayon de la class est écrit dans l'asset. Il arrive dans le plan derrière la reference : `GetPropertyStack()` le montre en second, après celui du variant, écrit dans le plan. L'inherit de l'asset vaut aussi dans le plan, au même {{vert:path}} : si le plan écrivait un rayon sur `/_class_Ball`, cette opinion passerait avant le variant.",
        ),
        en=statements(
            context="The class of the asset writes a radius, and an inherit is stronger than a variant. Yet the radius of the variant is the one that applies.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the radius of the variant wins. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The class of the asset comes into the shot through the reference.",
                "The radius of the class is written in the asset and not in the shot.",
                "The variant of the shot comes before what the reference brings.",
                "An opinion of the shot on the class at the same path would come before the variant.",
            ],
            falsehoods=[
                "A variant is stronger than an inherit on the same prim.",
                "The reference of the shot does not compose the class of the asset.",
                "The radius of the class was replaced by the fallback of the schema.",
                "The variant wins because it was written after the reference in the script.",
                "An inherit written in an asset loses its rank and comes after the specializes.",
                "The class of the asset is abstract and its opinions do not leave the file.",
            ],
            card="An opinion written in an asset keeps the rank of the reference that brings it, even when it comes from a class of that asset.",
            explanation="The radius of the class is written in the asset. It comes into the shot behind the reference: `GetPropertyStack()` shows it second, after the one of the variant, written in the shot. The inherit of the asset also holds in the shot, at the same {{vert:path}}: if the shot wrote a radius on `/_class_Ball`, that opinion would come before the variant.",
        ),
    ),
]
