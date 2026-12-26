"""Quiz de la leçon 14, « Inherits ».

Niveau 1 : reconnaître ce qu'est un inherit, ce qu'une class partage, ce que le plan écrit sur la class d'un asset.
Niveau 2 : prédire la valeur d'un prim qui hérite, celle d'un prim qui écrit la sienne, celle d'un prim référencé.
Niveau 3 : diagnostiquer un inherit vers un path sans prim, un asset dont le prim n'hérite pas de sa class.
"""

from quiz.model import API, api_question, question, statements

LESSON = "inherits"

ENTETE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
class_ball = stage.CreateClassPrim("/_class_Ball")
UsdGeom.Sphere(class_ball).CreateRadiusAttr(3.0)
ball = UsdGeom.Sphere.Define(stage, "/Set/Ball")
moon = UsdGeom.Sphere.Define(stage, "/Set/Moon")
ball_radius = ball.GetRadiusAttr()
moon_radius = moon.GetRadiusAttr()
"""

UN_INHERIT = ENTETE + """ball.GetPrim().GetInherits().AddInherit("/_class_Ball")
print(ball_radius.Get(), moon_radius.Get(), ball_radius.HasAuthoredValue())
"""

OPINION_SUR_LE_PRIM = ENTETE + """ball.GetPrim().GetInherits().AddInherit("/_class_Ball")
moon.GetPrim().GetInherits().AddInherit("/_class_Ball")
moon_radius.Set(2.0)
UsdGeom.Sphere(class_ball).GetRadiusAttr().Set(5.0)
print(ball_radius.Get(), moon_radius.Get(), len(moon_radius.GetPropertyStack()))
"""

ASSET = """
from pxr import Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
asset.CreateClassPrim("/_class_Ball")
asset_ball = UsdGeom.Sphere.Define(asset, "/Ball")
asset_ball.CreateRadiusAttr(2.0)
INHERIT
asset.SetDefaultPrim(asset_ball.GetPrim())

stage = Usd.Stage.CreateInMemory()
for name in ("BallA", "BallB"):
    ball = stage.DefinePrim("/Set/" + name)
    ball.GetReferences().AddReference(asset.GetRootLayer().identifier)
UsdGeom.Sphere(stage.OverridePrim("/_class_Ball")).CreateRadiusAttr(4.0)
radius_a = stage.GetPrimAtPath("/Set/BallA").GetAttribute("radius")
radius_b = stage.GetPrimAtPath("/Set/BallB").GetAttribute("radius")
"""

CLASSE_D_UN_ASSET = ASSET.replace("INHERIT", 'asset_ball.GetPrim().GetInherits().AddInherit("/_class_Ball")') + """radius_b.Set(6.0)
print(radius_a.Get(), radius_b.Get(), asset_ball.GetRadiusAttr().Get())
"""

PATH_SANS_PRIM = ENTETE + """ball.GetPrim().GetInherits().AddInherit("/_class_Bal")
print(ball_radius.Get(), ball_radius.HasAuthoredValue())  # 1.0 False
"""

ASSET_SANS_INHERIT = ASSET.replace("INHERIT\n", "") + """print(radius_a.Get(), len(radius_a.GetPropertyStack()))  # 2.0 1
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="inherits-inherit",
        level=1,
        source="concept",
        figure="inherit",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un inherit est vraie ?", "Une seule de ces phrases décrit correctement un inherit. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un inherit est fausse ?",
            truths=[
                "Un inherit désigne une class par son path.",
                "Un inherit s'écrit parmi les métadonnées d'un prim.",
                "Un prim reçoit par un inherit les opinions d'une class.",
                "Les opinions de la class sont plus faibles que celles écrites sur le prim.",
            ],
            falsehoods=[
                "Un inherit désigne un layer par son nom.",
                "Un inherit s'écrit parmi les métadonnées du layer.",
                "Un inherit recopie les attributs de la class dans le prim spec.",
                "Un prim qui hérite d'une class devient abstrait comme elle.",
                "Un inherit donne au prim le type de la class et retire ses propres attributs.",
                "Les opinions de la class sont plus fortes que celles écrites sur le prim qui hérite.",
            ],
            card="Un inherit est écrit sur un {{or:prim}} et nomme une class par son {{vert:path}} : les opinions de la class s'ajoutent à celles du prim, en plus faibles.",
            explanation="Un inherit est une métadonnée du {{or:prim}} : `prepend inherits = </_class_Prop>`. Il nomme un prim du {{turquoise:stage}} par son {{vert:path}}, le plus souvent une class. Rien n'est recopié : à la composition, les prim specs de la class rejoignent ceux du prim, après eux dans l'ordre de force. Le prim garde son type, son specifier et ses propres opinions.",
        ),
        en=statements(
            prompts=["Which of these statements about an inherit is true?", "Only one of these sentences describes an inherit correctly. Which one?"],
            reverse="Which of these statements about an inherit is false?",
            truths=[
                "An inherit points to a class by its path.",
                "An inherit is written among the metadata of a prim.",
                "A prim receives the opinions of a class through an inherit.",
                "The opinions of the class are weaker than those written on the prim.",
            ],
            falsehoods=[
                "An inherit points to a layer by its name.",
                "An inherit is written among the metadata of the layer.",
                "An inherit copies the attributes of the class into the prim spec.",
                "A prim that inherits from a class becomes abstract like it.",
                "An inherit gives the prim the type of the class and removes its own attributes.",
                "The opinions of the class are stronger than those written on the prim that inherits.",
            ],
            card="An inherit is written on a {{or:prim}} and names a class by its {{vert:path}}: the opinions of the class are added to those of the prim, only weaker.",
            explanation="An inherit is a metadata of the {{or:prim}}: `prepend inherits = </_class_Prop>`. It names a prim of the {{turquoise:stage}} by its {{vert:path}}, most often a class. Nothing is copied: at composition, the prim specs of the class join those of the prim, after them in strength order. The prim keeps its type, its specifier and its own opinions.",
        ),
    ),
    question(
        id="inherits-class-partagee",
        level=1,
        source="concept",
        figure="broadcast",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur une class et les prims qui en héritent est vraie ?", "Une seule de ces phrases décrit correctement ce qu'une class partage. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur une class et les prims qui en héritent est fausse ?",
            truths=[
                "Un prim qui hérite suit la class quand sa valeur change.",
                "Plusieurs prims du stage peuvent hériter de la même class.",
                "Une opinion écrite sur la class atteint chaque prim qui en hérite.",
                "Une opinion écrite sur le prim gagne sur celle de la class dont il hérite.",
            ],
            falsehoods=[
                "Deux prims ne peuvent pas hériter de la même class.",
                "Un prim qui hérite garde la valeur lue au moment de l'inherit.",
                "Un prim perd ses propres opinions dès qu'il hérite d'une class.",
                "Une opinion écrite sur la class après l'inherit reste ignorée du prim.",
                "Changer la valeur de la class réécrit l'attribut de chaque prim qui en hérite.",
                "Une opinion écrite sur la class gagne sur celle écrite sur le prim qui en hérite.",
            ],
            card="Une opinion écrite sur la class vaut pour chaque {{or:prim}} qui en hérite. Un prim qui écrit la sienne la garde.",
            explanation="La class porte une opinion, écrite une fois. Chaque {{or:prim}} qui en hérite la compose avec les siennes : quand elle change, la valeur lue sur ces prims change aussi, sans qu'aucun de leurs prim specs soit réécrit. Un prim qui écrit sa propre opinion la garde : elle est plus forte que celle de la class.",
        ),
        en=statements(
            prompts=["Which of these statements about a class and the prims that inherit from it is true?", "Only one of these sentences describes what a class shares correctly. Which one?"],
            reverse="Which of these statements about a class and the prims that inherit from it is false?",
            truths=[
                "A prim that inherits follows the class when its value changes.",
                "Several prims of the stage can inherit from the same class.",
                "An opinion written on the class reaches each prim that inherits from it.",
                "An opinion written on the prim wins over the one of the class it inherits from.",
            ],
            falsehoods=[
                "Two prims cannot both inherit from the same class.",
                "A prim that inherits keeps the value read at the time of the inherit.",
                "A prim loses its own opinions as soon as it inherits from a class.",
                "An opinion written on the class after the inherit is ignored by the prim.",
                "Changing the value of the class rewrites the attribute of each prim that inherits from it.",
                "An opinion written on the class wins over the one written on the prim that inherits.",
            ],
            card="An opinion written on the class holds for each {{or:prim}} that inherits from it. A prim that writes its own keeps it.",
            explanation="The class holds an opinion, written once. Each {{or:prim}} that inherits from it composes it with its own: when it changes, the value read on those prims changes too, and none of their prim specs is rewritten. A prim that writes its own opinion keeps it: it is stronger than the one of the class.",
        ),
    ),
    question(
        id="inherits-class-d-un-asset",
        level=1,
        source="concept",
        figure="assetClass",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur la class d'un asset est vraie ?", "Une seule de ces phrases décrit correctement ce que le plan écrit sur la class d'un asset. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur la class d'un asset est fausse ?",
            truths=[
                "Le plan peut écrire sur la class d'un asset référencé.",
                "L'opinion du plan sur la class gagne sur celles de l'asset.",
                "Le plan écrit sur la class par un over au même path que dans l'asset.",
                "Chaque prim du plan qui référence l'asset reçoit l'opinion écrite sur sa class.",
            ],
            falsehoods=[
                "La class d'un asset reste hors d'atteinte du plan.",
                "L'opinion du plan sur la class réécrit le fichier de l'asset.",
                "L'opinion du plan sur la class est plus faible que celles de l'asset.",
                "L'opinion du plan sur la class atteint le premier prim qui référence l'asset.",
                "Une opinion du plan sur la class gagne sur celle que le plan écrit sur le prim.",
                "Le plan écrit sur la class d'un asset en prenant le fichier de l'asset comme edit target.",
            ],
            card="Le plan écrit sur la class d'un asset par un `over` au même {{vert:path}} : chaque {{or:prim}} qui référence l'asset reçoit l'opinion, plus forte que celles de l'asset.",
            explanation="Dans l'asset, le {{or:prim}} hérite d'une class, par exemple `/_class_Barrel`. Quand le plan référence l'asset, l'inherit est repris dans le plan : un `over` écrit dans le plan au même {{vert:path}} atteint chaque prim qui référence l'asset. Cette opinion passe avant celles que la reference apporte, et après celles que le plan écrit sur le prim. Le fichier de l'asset ne change pas.",
        ),
        en=statements(
            prompts=["Which of these statements about the class of an asset is true?", "Only one of these sentences describes what the shot writes on the class of an asset correctly. Which one?"],
            reverse="Which of these statements about the class of an asset is false?",
            truths=[
                "The shot can write on the class of a referenced asset.",
                "The opinion of the shot on the class wins over those of the asset.",
                "The shot writes on the class through an over at the same path as in the asset.",
                "Each prim of the shot that references the asset receives the opinion written on its class.",
            ],
            falsehoods=[
                "The class of an asset stays out of reach of the shot.",
                "The opinion of the shot on the class rewrites the file of the asset.",
                "The opinion of the shot on the class is weaker than those of the asset.",
                "The opinion of the shot on the class reaches the first prim that references the asset.",
                "An opinion of the shot on the class wins over the one that the shot writes on the prim itself.",
                "The shot writes on the class of an asset by taking the file of the asset as its edit target.",
            ],
            card="The shot writes on the class of an asset through an `over` at the same {{vert:path}}: each {{or:prim}} that references the asset receives the opinion, stronger than those of the asset.",
            explanation="In the asset, the {{or:prim}} inherits from a class, for example `/_class_Barrel`. When the shot references the asset, the inherit is carried over to the shot: an `over` written in the shot at the same {{vert:path}} reaches each prim that references the asset. That opinion comes before those the reference brings, and after those the shot writes on the prim. The file of the asset does not change.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="inherits-un-inherit",
        level=2,
        source="practice",
        figure="inherit",
        code=UN_INHERIT,
        decoys=["3.0 3.0 True", "3.0 1.0 False", "1.0 1.0 False", "1.0 3.0 True", "3.0 3.0 False", "1.0 1.0 True", "1.0 3.0 False"],
        truths=[
            'len(ball_radius.GetPropertyStack()) == 1',
            'ball.GetPrim().HasAuthoredInherits()',
            'not moon_radius.HasAuthoredValue()',
            'len(ball.GetPrim().GetPrimStack()) == 2',
        ],
        falsehoods=[
            'len(ball_radius.GetPropertyStack()) == 2',
            'moon.GetPrim().HasAuthoredInherits()',
            'not ball_radius.HasAuthoredValue()',
            'len(ball.GetPrim().GetPrimStack()) == 1',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Moon` lit-elle encore le fallback de son schéma ?",
                "Moon n'écrit pas d'inherit et la class ne lui apporte pas d'opinion.",
                [
                    "Une class sert au premier prim qui en hérite.",
                    "Moon a été créée après la class et ne la voit plus.",
                    "Le fallback du schéma Sphere passe avant les opinions d'une class.",
                    "AddInherit sur Ball retire la class de la portée des autres prims du stage.",
                    "Un prim de type Sphere reçoit les opinions de la class quand le stage est enregistré.",
                ],
            ),
            card="Une class agit sur les {{or:prims}} qui écrivent un inherit vers elle. Les autres ne la voient pas.",
            explanation="`AddInherit` écrit `prepend inherits = </_class_Ball>` sur `Ball` : les opinions de la class rejoignent les siennes, et `ball_radius.Get()` rend `3.0`. Cette valeur est écrite, sur la class : `HasAuthoredValue()` rend `True`. `Moon` n'écrit pas d'inherit : rien ne la relie à la class, elle lit le fallback du schéma Sphere.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Moon` still read the fallback of its schema?",
                "Moon writes no inherit and the class brings it no opinion.",
                [
                    "A class serves the first prim that inherits from it.",
                    "Moon was created after the class and no longer sees it.",
                    "The fallback of the Sphere schema comes before the opinions of a class.",
                    "AddInherit on Ball takes the class out of reach of the other prims of the stage.",
                    "A prim of type Sphere receives the opinions of the class when the stage is saved.",
                ],
            ),
            card="A class acts on the {{or:prims}} that write an inherit to it. The others do not see it.",
            explanation="`AddInherit` writes `prepend inherits = </_class_Ball>` on `Ball`: the opinions of the class join its own, and `ball_radius.Get()` returns `3.0`. That value is authored, on the class: `HasAuthoredValue()` returns `True`. `Moon` writes no inherit: nothing links it to the class, it reads the fallback of the Sphere schema.",
        ),
    ),
    api_question(
        id="inherits-opinion-sur-le-prim",
        level=2,
        source="practice",
        figure="localWins",
        code=OPINION_SUR_LE_PRIM,
        decoys=["5.0 5.0 2", "3.0 2.0 2", "5.0 2.0 1", "3.0 2.0 1", "5.0 5.0 1", "3.0 3.0 2", "5.0 3.0 2"],
        truths=[
            'len(ball_radius.GetPropertyStack()) == 1',
            'str(moon_radius.GetPropertyStack()[0].path.GetPrimPath()) == "/Set/Moon"',
            'str(moon_radius.GetPropertyStack()[1].path.GetPrimPath()) == "/_class_Ball"',
            'UsdGeom.Sphere(class_ball).GetRadiusAttr().Get() == 5.0',
        ],
        falsehoods=[
            'len(ball_radius.GetPropertyStack()) == 2',
            'str(moon_radius.GetPropertyStack()[1].path.GetPrimPath()) == "/Set/Moon"',
            'str(moon_radius.GetPropertyStack()[0].path.GetPrimPath()) == "/_class_Ball"',
            'UsdGeom.Sphere(class_ball).GetRadiusAttr().Get() == 3.0',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Moon` garde-t-elle son rayon quand celui de la class change ?",
                "Moon écrit son rayon sur le prim et cette opinion passe avant celle de la class.",
                [
                    "Le Set de Moon est arrivé avant celui de la class.",
                    "Une class transmet sa valeur au premier prim de la liste.",
                    "Le Set sur la class échoue quand un prim héritier a déjà une valeur.",
                    "Le Set sur Moon a retiré l'inherit de sa liste et le prim ne suit plus la class.",
                    "Le stage retient la valeur la plus ancienne entre celle du prim et celle de la class.",
                ],
            ),
            card="Un {{or:prim}} qui hérite suit la class tant qu'il n'écrit pas sa propre opinion. Celle du prim passe avant.",
            explanation="Les deux sphères héritent de la class. `Ball` n'écrit pas de rayon : elle lit celui de la class, `5.0` après le `Set`. `Moon` écrit `2.0` sur son propre prim spec : `GetPropertyStack()` montre les deux opinions, celle du {{or:prim}} en premier, celle de la class ensuite. L'ordre des appels ne compte pas.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Moon` keep its radius when the one of the class changes?",
                "Moon writes its radius on the prim and that opinion comes before the one of the class.",
                [
                    "The Set on Moon was called before the one that changed the class.",
                    "A class passes its value to the first prim of the list.",
                    "The Set on the class fails when an inheriting prim already has a value.",
                    "The Set on Moon removed the inherit from its list and the prim no longer follows the class.",
                    "The stage keeps the oldest value between the one of the prim and the one of the class.",
                ],
            ),
            card="A {{or:prim}} that inherits follows the class as long as it does not write its own opinion. The one of the prim comes first.",
            explanation="Both spheres inherit from the class. `Ball` writes no radius: it reads the one of the class, `5.0` after the `Set`. `Moon` writes `2.0` on its own prim spec: `GetPropertyStack()` shows both opinions, the one of the {{or:prim}} first, the one of the class next. The order of the calls does not matter.",
        ),
    ),
    api_question(
        id="inherits-classe-d-un-asset",
        level=2,
        source="practice",
        figure="assetClass",
        code=CLASSE_D_UN_ASSET,
        decoys=["2.0 6.0 2.0", "4.0 6.0 4.0", "4.0 4.0 2.0", "2.0 2.0 2.0", "4.0 4.0 4.0", "2.0 6.0 4.0", "6.0 6.0 2.0"],
        truths=[
            'len(radius_a.GetPropertyStack()) == 2',
            'len(radius_b.GetPropertyStack()) == 3',
            'not stage.GetPrimAtPath("/_class_Ball").IsDefined()',
            '"radius = 2" not in stage.GetRootLayer().ExportToString()',
        ],
        falsehoods=[
            'len(radius_a.GetPropertyStack()) == 1',
            'len(radius_b.GetPropertyStack()) == 2',
            'stage.GetPrimAtPath("/_class_Ball").IsDefined()',
            '"radius = 4" not in stage.GetRootLayer().ExportToString()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `BallA` lit-elle le rayon que le plan écrit sur la class ?",
                "L'inherit de l'asset est repris dans le plan et passe avant la reference.",
                [
                    "Un over gagne sur un def quel que soit le layer.",
                    "Le plan a réécrit le rayon dans le fichier de l'asset.",
                    "La class du plan est plus récente que celle de l'asset.",
                    "Le plan a ajouté de lui-même un inherit sur chaque prim qui porte une reference.",
                    "OverridePrim remplace la class de l'asset par celle du plan dans les deux fichiers.",
                ],
            ),
            card="Un `over` du plan sur la class d'un asset atteint chaque {{or:prim}} qui référence cet asset, avant les opinions de l'asset.",
            explanation="Dans l'asset, `Ball` hérite de `/_class_Ball`. Les deux prims du plan référencent l'asset : l'inherit vaut aussi dans le plan, au même {{vert:path}}. L'`over` du plan sur `/_class_Ball` écrit `4.0` : cette opinion passe avant le `2.0` que la reference apporte. `BallB` écrit `6.0` sur son prim, plus fort encore. L'asset, lui, lit toujours `2.0`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `BallA` read the radius the shot writes on the class?",
                "The inherit of the asset is carried over to the shot and comes before the reference.",
                [
                    "An over wins over a def whatever the layer that writes each of them.",
                    "The shot rewrote the radius in the file of the asset.",
                    "The class of the shot is more recent than the one of the asset.",
                    "The shot added an inherit by itself on each prim that holds a reference.",
                    "OverridePrim replaces the class of the asset with the one of the shot in both files.",
                ],
            ),
            card="An `over` of the shot on the class of an asset reaches each {{or:prim}} that references that asset, before the opinions of the asset.",
            explanation="In the asset, `Ball` inherits from `/_class_Ball`. Both prims of the shot reference the asset: the inherit also holds in the shot, at the same {{vert:path}}. The `over` of the shot on `/_class_Ball` writes `4.0`: that opinion comes before the `2.0` the reference brings. `BallB` writes `6.0` on its prim, stronger still. The asset itself still reads `2.0`.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="inherits-path-sans-prim",
        level=3,
        source="practice",
        figure="inherit",
        code=PATH_SANS_PRIM.replace("  # 1.0 False", ""),
        checks=['ball_radius.Get() == 1.0', 'not ball_radius.HasAuthoredValue()', 'ball.GetPrim().HasAuthoredInherits()', 'not stage.GetPrimAtPath("/_class_Bal")'],
        explanation_code=PATH_SANS_PRIM,
        fr=statements(
            context="La balle devait prendre le rayon de la class. Elle lit le fallback de son schéma, et le script ne lève pas d'erreur.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi la balle ne suit pas la class. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "L'inherit est écrit tel quel sur le prim Ball.",
                "Le stage ne contient pas de prim au path nommé.",
                "L'inherit ne trouve pas d'opinion à apporter au prim.",
                "Corriger le path dans la liste d'inherits donne à Ball le rayon de la class.",
            ],
            falsehoods=[
                "AddInherit a refusé d'écrire ce path inconnu.",
                "Le stage a créé une class vide au path nommé par l'inherit.",
                "Un inherit attend un Save du stage pour s'appliquer au prim.",
                "Le rayon de la class est caché par celui que Define écrit sur Ball.",
                "Le stage retient la class dont le path ressemble le plus à celui de l'inherit.",
                "Une class transmet ses opinions aux prims créés avant elle mais pas à ceux créés après.",
            ],
            card="Un inherit vers un {{vert:path}} où il n'y a pas de prim est écrit quand même : il n'apporte pas d'opinion, sans erreur.",
            explanation="Le {{vert:path}} de l'inherit est mal écrit : `/_class_Bal`. `AddInherit` l'écrit tel quel sur `Ball`, sans vérifier qu'un prim existe à ce path. À la composition, l'arc ne trouve pas de prim spec : il n'apporte rien, et le rayon retombe sur le fallback du schéma Sphere. Le jour où un prim existe à ce path, ses opinions arrivent.",
        ),
        en=statements(
            context="The ball was meant to take the radius of the class. It reads the fallback of its schema, and the script raises no error.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the ball does not follow the class. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The inherit is written as is on the prim Ball.",
                "The stage holds no prim at the path that was named.",
                "The inherit finds no opinion to bring to the prim.",
                "Fixing the path in the list of inherits gives Ball the radius of the class.",
            ],
            falsehoods=[
                "AddInherit refused to write an unknown path.",
                "The stage created an empty class at the path named by the inherit.",
                "An inherit waits for a Save of the stage to apply to the prim.",
                "The radius of the class is hidden by the one Define writes on Ball.",
                "The stage keeps the class whose path looks the most like the one of the inherit.",
                "A class passes its opinions to prims created before it but not to later ones.",
            ],
            card="An inherit to a {{vert:path}} where there is no prim is written anyway: it brings no opinion, with no error.",
            explanation="The {{vert:path}} of the inherit is misspelled: `/_class_Bal`. `AddInherit` writes it as is on `Ball`, without checking that a prim exists at that path. At composition, the arc finds no prim spec: it brings nothing, and the radius falls back to the fallback of the Sphere schema. The day a prim exists at that path, its opinions come in.",
        ),
    ),
    question(
        id="inherits-asset-sans-inherit",
        level=3,
        source="practice",
        figure="assetClass",
        code=ASSET_SANS_INHERIT.replace("  # 2.0 1", ""),
        checks=['radius_a.Get() == 2.0', 'radius_b.Get() == 2.0', 'len(radius_a.GetPropertyStack()) == 1', 'not asset_ball.GetPrim().HasAuthoredInherits()'],
        explanation_code=ASSET_SANS_INHERIT,
        fr=statements(
            context="Le plan écrit un rayon sur la class de l'asset pour changer ses deux balles. Elles gardent le rayon de l'asset.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi les balles ne suivent pas la class. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Dans l'asset le prim Ball n'hérite pas de la class.",
                "La class existe dans l'asset mais Ball ne la nomme pas.",
                "L'opinion du plan sur la class n'atteint pas les balles du plan.",
                "Un AddInherit sur Ball dans l'asset ferait suivre la class aux balles du plan.",
            ],
            falsehoods=[
                "Le plan écrit son over au mauvais path de class.",
                "Un over ne peut pas porter d'attribut pour une class d'asset.",
                "Une class d'asset vide est retirée du plan à la composition.",
                "Les references ont été créées avant l'over et ne voient pas la class.",
                "L'opinion de l'asset sur Ball gagne sur celle du plan sur la class dont il hérite.",
                "Le plan doit référencer la class de l'asset pour que son opinion atteigne les balles.",
            ],
            card="Le plan n'atteint les prims d'un asset par sa class que si, dans l'asset, le {{or:prim}} hérite de cette class.",
            explanation="L'asset crée la class `/_class_Ball`, mais son {{or:prim}} `Ball` n'écrit pas d'inherit vers elle. Rien ne relie donc les balles du plan à ce {{vert:path}} : l'`over` du plan est bien écrit, mais aucun prim ne le compose. `GetPropertyStack()` ne montre qu'une opinion, celle de l'asset. C'est à l'asset de prévoir l'inherit : `asset_ball.GetPrim().GetInherits().AddInherit(\"/_class_Ball\")`.",
        ),
        en=statements(
            context="The shot writes a radius on the class of the asset to change both of its balls. They keep the radius of the asset.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the balls do not follow the class. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The class exists in the asset but Ball does not name it.",
                "In the asset the prim Ball does not inherit from the class.",
                "The opinion of the shot on the class does not reach the balls of the shot.",
                "An AddInherit on Ball in the asset would make the balls of the shot follow the class.",
            ],
            falsehoods=[
                "The shot writes its over at the wrong class path.",
                "An over cannot hold an attribute for the class of an asset.",
                "An empty asset class is removed from the shot at composition.",
                "The references were created before the over and do not see the class.",
                "The opinion of the asset on Ball wins over the one of the shot on the class it inherits from.",
                "The shot has to reference the class of the asset for its opinion to reach the two balls.",
            ],
            card="The shot reaches the prims of an asset through its class only if, in the asset, the {{or:prim}} inherits from that class.",
            explanation="The asset creates the class `/_class_Ball`, but its {{or:prim}} `Ball` writes no inherit to it. So nothing links the balls of the shot to that {{vert:path}}: the `over` of the shot is written, but no prim composes it. `GetPropertyStack()` shows a single opinion, the one of the asset. It is up to the asset to provide the inherit: `asset_ball.GetPrim().GetInherits().AddInherit(\"/_class_Ball\")`.",
        ),
    ),
]
