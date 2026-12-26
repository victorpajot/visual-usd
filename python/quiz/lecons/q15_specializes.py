"""Quiz de la leçon 15, « Specializes ».

Niveau 1 : reconnaître ce qu'est un specialize, sa place parmi les arcs, ce que le plan écrit sur le prim de base.
Niveau 2 : prédire ce qu'un prim reçoit de son prim de base, face à une reference, face à un over du plan.
Niveau 3 : diagnostiquer un inherit écrit à la place d'un specialize, un over du plan qu'une reference ne suit pas.
"""

from quiz.model import API, api_question, question, statements

LESSON = "specializes"

UN_SPECIALIZE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
base = UsdGeom.Sphere.Define(stage, "/Ball")
base.CreateRadiusAttr(3.0)
big_ball = stage.DefinePrim("/BigBall")
big_ball.GetSpecializes().AddSpecialize("/Ball")
radius = big_ball.GetAttribute("radius")
print(radius.Get(), big_ball.IsA(UsdGeom.Sphere), len(radius.GetPropertyStack()))
"""

FACE_A_UNE_REFERENCE = """
from pxr import Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
asset_ball = UsdGeom.Sphere.Define(asset, "/Ball")
asset_ball.CreateRadiusAttr(2.0)
asset.SetDefaultPrim(asset_ball.GetPrim())

stage = Usd.Stage.CreateInMemory()
base = UsdGeom.Sphere.Define(stage, "/Base")
base.CreateRadiusAttr(5.0)
ball_a = stage.DefinePrim("/Set/BallA")
ball_a.GetReferences().AddReference(asset.GetRootLayer().identifier)
ball_a.GetSpecializes().AddSpecialize("/Base")
ball_b = stage.DefinePrim("/Set/BallB")
ball_b.GetReferences().AddReference(asset.GetRootLayer().identifier)
ball_b.GetInherits().AddInherit("/Base")
radius_a = ball_a.GetAttribute("radius")
radius_b = ball_b.GetAttribute("radius")
print(radius_a.Get(), radius_b.Get(), len(radius_a.GetPropertyStack()))
"""

ASSET = """
from pxr import Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
asset_ball = UsdGeom.Sphere.Define(asset, "/Ball")
asset_ball.CreateRadiusAttr(2.0)
asset_big_ball = asset.DefinePrim("/BigBall")
asset_big_ball.ARC
asset_big_ball.GetAttribute("radius").Set(4.0)

stage = Usd.Stage.CreateInMemory()
big_ball = stage.DefinePrim("/Set/BigBall")
big_ball.GetReferences().AddReference(asset.GetRootLayer().identifier, "/BigBall")
ball_over = UsdGeom.Sphere(stage.OverridePrim("/Ball"))
ball_over.CreateRadiusAttr(6.0)
"""

OVER_DU_PLAN = ASSET.replace("ARC", 'GetSpecializes().AddSpecialize("/Ball")') + """ball_over.CreateVisibilityAttr("invisible")
radius = big_ball.GetAttribute("radius")
print(radius.Get(), big_ball.GetAttribute("visibility").Get(), len(radius.GetPropertyStack()))
"""

INHERIT_A_LA_PLACE = ASSET.replace("ARC", 'GetInherits().AddInherit("/Ball")') + """radius = big_ball.GetAttribute("radius")
print(radius.Get(), asset_big_ball.GetAttribute("radius").Get())  # 6.0 4.0
"""

REFERENCE_SEULE = """
from pxr import Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
asset_ball = UsdGeom.Sphere.Define(asset, "/Ball")
asset_ball.CreateRadiusAttr(2.0)
asset.SetDefaultPrim(asset_ball.GetPrim())

stage = Usd.Stage.CreateInMemory()
ball = stage.DefinePrim("/Set/Ball")
ball.GetReferences().AddReference(asset.GetRootLayer().identifier)
UsdGeom.Sphere(stage.OverridePrim("/Ball")).CreateRadiusAttr(6.0)
radius = ball.GetAttribute("radius")
print(radius.Get(), len(radius.GetPropertyStack()))  # 2.0 1
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="specializes-specialize",
        level=1,
        source="concept",
        figure="specialize",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un specialize est vraie ?", "Une seule de ces phrases décrit correctement un specialize. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un specialize est fausse ?",
            truths=[
                "Un specialize désigne un prim de base par son path.",
                "Un specialize s'écrit parmi les métadonnées d'un prim.",
                "Le prim reçoit les enfants du prim de base avec ses attributs.",
                "Un prim reçoit par un specialize les opinions du prim de base qu'il nomme.",
            ],
            falsehoods=[
                "Un specialize désigne un fichier par son nom.",
                "Un specialize s'écrit parmi les métadonnées du layer.",
                "Un specialize recopie le prim de base dans le prim spec.",
                "Le prim reçoit les attributs du prim de base mais pas ses enfants.",
                "Un prim de base doit être une class pour qu'un specialize puisse le nommer.",
                "Un specialize retire du stage le prim de base une fois ses opinions transmises.",
            ],
            card="Un specialize est écrit sur un {{or:prim}} et nomme un prim de base par son {{vert:path}} : le prim reçoit ses opinions, enfants compris.",
            explanation="Un specialize est une métadonnée du {{or:prim}} : `prepend specializes = </Barrel>`. Il nomme un prim du même layer stack par son {{vert:path}}. À la composition, les prim specs du prim de base rejoignent ceux du prim, enfants compris. Rien n'est recopié, et le prim de base reste sur le {{turquoise:stage}} : il peut être un `def` comme une class.",
        ),
        en=statements(
            prompts=["Which of these statements about a specialize is true?", "Only one of these sentences describes a specialize correctly. Which one?"],
            reverse="Which of these statements about a specialize is false?",
            truths=[
                "A specialize points to a base prim by its path.",
                "A specialize is written among the metadata of a prim.",
                "The prim receives the children of the base prim with its attributes.",
                "A prim receives through a specialize the opinions of the base prim it names.",
            ],
            falsehoods=[
                "A specialize points to a file by its own name.",
                "A specialize is written among the metadata of the layer.",
                "A specialize copies the base prim into the prim spec.",
                "The prim receives the attributes of the base prim but not its children.",
                "A base prim has to be a class for a specialize to be allowed to point to it.",
                "A specialize removes the base prim from the stage once its opinions are passed on.",
            ],
            card="A specialize is written on a {{or:prim}} and names a base prim by its {{vert:path}}: the prim receives its opinions, children included.",
            explanation="A specialize is a metadata of the {{or:prim}}: `prepend specializes = </Barrel>`. It names a prim of the same layer stack by its {{vert:path}}. At composition, the prim specs of the base prim join those of the prim, children included. Nothing is copied, and the base prim stays on the {{turquoise:stage}}: it can be a `def` as well as a class.",
        ),
    ),
    question(
        id="specializes-le-plus-faible",
        level=1,
        source="concept",
        figure="weakest",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur la force d'un specialize est vraie ?", "Une seule de ces phrases décrit correctement la force d'un specialize. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur la force d'un specialize est fausse ?",
            truths=[
                "Un specialize est le plus faible des arcs du prim.",
                "Une opinion du prim gagne sur celle du prim de base.",
                "Une opinion venue d'une reference passe avant celle du prim de base.",
                "Le prim de base donne sa valeur quand le prim ne reçoit pas d'autre opinion.",
            ],
            falsehoods=[
                "Un specialize est le plus fort des arcs du prim.",
                "Une opinion du prim de base gagne sur celle du prim.",
                "Un specialize a la même force qu'un inherit écrit sur le prim.",
                "Un specialize passe avant une reference écrite sur le même prim.",
                "Une opinion du prim de base passe avant celle qu'un payload apporte au prim.",
                "Le prim de base donne sa valeur même quand le prim écrit la sienne dans le même layer.",
            ],
            card="Les opinions d'un specialize sont les plus faibles : tout ce que le {{or:prim}} écrit ou reçoit par un autre arc passe avant.",
            explanation="Dans l'ordre de force, un specialize vient en dernier : après les opinions écrites sur le {{or:prim}}, après les inherits, les variants, les references et les payloads. Le prim de base donne donc les valeurs de départ : chacune vaut tant que rien d'autre ne parle. Un inherit, lui, passe avant les references.",
        ),
        en=statements(
            prompts=["Which of these statements about the strength of a specialize is true?", "Only one of these sentences describes the strength of a specialize correctly. Which one?"],
            reverse="Which of these statements about the strength of a specialize is false?",
            truths=[
                "A specialize is the weakest of the arcs of the prim.",
                "An opinion of the prim wins over the one of the base prim.",
                "The base prim gives its value when the prim receives no other opinion.",
                "An opinion that came through a reference comes before the one of the base prim.",
            ],
            falsehoods=[
                "A specialize is the strongest arc of the prim.",
                "An opinion of the base prim wins over the one of the prim.",
                "A specialize has the same strength as an inherit written on the prim.",
                "A specialize comes before a reference written on the same prim.",
                "An opinion of the base prim comes before the one that a payload brings to the prim.",
                "The base prim gives its value even when the prim writes its own in the same layer.",
            ],
            card="The opinions of a specialize are the weakest: everything the {{or:prim}} writes or receives through another arc comes first.",
            explanation="In strength order, a specialize comes last: after the opinions written on the {{or:prim}}, after inherits, variants, references and payloads. So the base prim gives the starting values: each one holds as long as nothing else speaks. An inherit, by contrast, comes before references.",
        ),
    ),
    question(
        id="specializes-plan-et-prim-de-base",
        level=1,
        source="concept",
        figure="versusInherit",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le prim de base d'un asset est vraie ?", "Une seule de ces phrases décrit correctement ce que le plan écrit sur un prim de base. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le prim de base d'un asset est fausse ?",
            truths=[
                "Le plan peut écrire sur le prim de base d'un asset référencé.",
                "L'opinion du plan sur le prim de base vaut là où le prim ne dit rien.",
                "Avec un inherit l'opinion du plan sur la class gagne sur celles de l'asset.",
                "Ce que le prim écrit dans l'asset passe avant l'opinion du plan sur le prim de base.",
            ],
            falsehoods=[
                "Le prim de base d'un asset reste hors d'atteinte du plan.",
                "L'opinion du plan sur le prim de base réécrit le fichier de l'asset.",
                "Un specialize et un inherit ont la même force face à une reference.",
                "Le plan écrit sur le prim de base en ouvrant l'asset comme edit target.",
                "L'opinion du plan sur le prim de base passe avant tout ce que le prim écrit dans l'asset.",
                "Avec un inherit comme avec un specialize l'opinion du plan passe après celles de l'asset.",
            ],
            card="L'opinion du plan sur le prim de base vaut là où le {{or:prim}} ne dit rien. Ce que le prim écrit dans l'asset passe avant.",
            explanation="Le plan écrit un `over` au {{vert:path}} du prim de base : le specialize de l'asset vaut aussi dans le plan. Cette opinion passe avant celles du prim de base dans l'asset, mais après tout ce que le {{or:prim}} écrit lui-même, asset compris. Avec un inherit, l'opinion du plan sur la class passerait avant celles de l'asset.",
        ),
        en=statements(
            prompts=["Which of these statements about the base prim of an asset is true?", "Only one of these sentences describes what the shot writes on a base prim correctly. Which one?"],
            reverse="Which of these statements about the base prim of an asset is false?",
            truths=[
                "The shot can write on the base prim of a referenced asset.",
                "The opinion of the shot on the base prim holds where the prim says nothing.",
                "With an inherit the opinion of the shot on the class wins over those of the asset.",
                "What the prim writes in the asset comes before the opinion of the shot on the base prim.",
            ],
            falsehoods=[
                "The base prim of an asset stays out of reach of the shot.",
                "The opinion of the shot on the base prim rewrites the file of the asset.",
                "A specialize and an inherit have the same strength against a reference.",
                "The shot writes on the base prim by opening the asset as its edit target.",
                "The opinion of the shot on the base prim comes before everything the prim writes in the asset.",
                "With an inherit as with a specialize the opinion of the shot comes after those of the asset.",
            ],
            card="The opinion of the shot on the base prim holds where the {{or:prim}} says nothing. What the prim writes in the asset comes first.",
            explanation="The shot writes an `over` at the {{vert:path}} of the base prim: the specialize of the asset also holds in the shot. That opinion comes before those of the base prim in the asset, but after everything the {{or:prim}} writes itself, asset included. With an inherit, the opinion of the shot on the class would come before those of the asset.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="specializes-un-specialize",
        level=2,
        source="practice",
        figure="specialize",
        code=UN_SPECIALIZE,
        decoys=["3.0 False 1", "1.0 True 1", "1.0 False 0", "3.0 True 2", "1.0 True 0", "3.0 False 2", "1.0 False 1"],
        truths=[
            'big_ball.GetTypeName() == "Sphere"',
            'big_ball.HasAuthoredSpecializes()',
            'len(big_ball.GetPrimStack()) == 2',
            'radius.HasAuthoredValue()',
        ],
        falsehoods=[
            'big_ball.GetTypeName() == ""',
            'base.GetPrim().HasAuthoredSpecializes()',
            'len(big_ball.GetPrimStack()) == 1',
            'not radius.HasAuthoredValue()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `BigBall` est-elle une Sphere alors que le script ne lui donne pas de type ?",
                "Le specialize lui apporte les opinions de Ball et le type en fait partie.",
                [
                    "DefinePrim donne le type Sphere à un prim créé sans type.",
                    "Un prim sans type prend celui du prim créé juste avant lui.",
                    "IsA rend True pour un prim sans type quel que soit le schéma demandé.",
                    "AddSpecialize recopie le prim spec de Ball dans celui de BigBall à l'écriture.",
                    "Le stage lit le type dans le nom du prim quand son prim spec n'en écrit pas.",
                ],
            ),
            card="Un {{or:prim}} reçoit de son prim de base tout ce qu'il écrit : son type, ses attributs, ses enfants.",
            explanation="`BigBall` est créée sans type et n'écrit pas de rayon. Le specialize lui apporte le prim spec de `Ball` : le type `Sphere` et le rayon `3.0`. `GetPropertyStack()` montre une seule opinion sur le rayon, celle de `Ball`. Le prim spec de `BigBall` porte le specialize, rien d'autre.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `BigBall` a Sphere when the script gives it no type?",
                "The specialize brings it the opinions of Ball and the type is part of them.",
                [
                    "DefinePrim gives the type Sphere to a prim created with no type.",
                    "A prim with no type takes the one of the prim created just before it.",
                    "IsA returns True for a prim with no type whatever the schema asked for.",
                    "AddSpecialize copies the prim spec of Ball into the one of BigBall at write time.",
                    "The stage reads the type in the name of the prim when its prim spec writes none.",
                ],
            ),
            card="A {{or:prim}} receives from its base prim everything it writes: its type, its attributes, its children.",
            explanation="`BigBall` is created with no type and writes no radius. The specialize brings it the prim spec of `Ball`: the type `Sphere` and the radius `3.0`. `GetPropertyStack()` shows a single opinion on the radius, the one of `Ball`. `BigBall` keeps one prim spec of its own, which holds the specialize and nothing else.",
        ),
    ),
    api_question(
        id="specializes-face-a-une-reference",
        level=2,
        source="practice",
        figure="weakest",
        code=FACE_A_UNE_REFERENCE,
        decoys=["5.0 5.0 2", "2.0 2.0 2", "5.0 2.0 2", "2.0 5.0 1", "5.0 5.0 1", "2.0 2.0 1", "5.0 2.0 1"],
        truths=[
            'str(radius_a.GetPropertyStack()[1].path.GetPrimPath()) == "/Base"',
            'str(radius_b.GetPropertyStack()[0].path.GetPrimPath()) == "/Base"',
            'len(radius_b.GetPropertyStack()) == 2',
            'radius_a.GetPropertyStack()[0].layer == asset.GetRootLayer()',
        ],
        falsehoods=[
            'str(radius_a.GetPropertyStack()[0].path.GetPrimPath()) == "/Base"',
            'str(radius_b.GetPropertyStack()[1].path.GetPrimPath()) == "/Base"',
            'len(radius_b.GetPropertyStack()) == 1',
            'radius_b.GetPropertyStack()[0].layer == asset.GetRootLayer()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `BallA` garde-t-elle le rayon de l'asset ?",
                "Un specialize passe après la reference et l'asset écrit déjà un rayon.",
                [
                    "Le specialize a été écrit après la reference.",
                    "Un specialize apporte le type du prim de base mais pas ses attributs.",
                    "La reference retire de la liste les arcs écrits sur le même prim.",
                    "AddSpecialize attend que le stage soit enregistré pour composer le prim de base.",
                    "Le prim Base vit dans le plan et un specialize suit les prims écrits dans l'asset.",
                ],
            ),
            card="Face à une reference, un inherit gagne et un specialize perd.",
            explanation="Les deux prims référencent l'asset, qui écrit un rayon de `2.0`. `BallA` spécialise `/Base` : cette opinion arrive après celle de la reference, le rayon reste `2.0`. `BallB` hérite de `/Base` : cette opinion arrive avant celle de la reference, le rayon passe à `5.0`. Dans les deux cas `GetPropertyStack()` montre les deux opinions, dans un ordre différent.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `BallA` keep the radius of the asset?",
                "A specialize comes after the reference and the asset already writes a radius.",
                [
                    "The specialize was written after the reference.",
                    "A specialize brings the type of the base prim but not its attributes.",
                    "The reference removes from the list the arcs written on the same prim.",
                    "AddSpecialize waits for the stage to be saved before composing the base prim.",
                    "The prim Base lives in the shot and a specialize follows the prims written in the asset.",
                ],
            ),
            card="Against a reference, an inherit wins and a specialize loses.",
            explanation="Both prims reference the asset, which writes a radius of `2.0`. `BallA` specializes `/Base`: that opinion comes after the one of the reference, the radius stays `2.0`. `BallB` inherits from `/Base`: that opinion comes before the one of the reference, the radius becomes `5.0`. In both cases `GetPropertyStack()` shows both opinions, in a different order.",
        ),
    ),
    api_question(
        id="specializes-over-du-plan",
        level=2,
        source="practice",
        figure="shotOnBase",
        code=OVER_DU_PLAN,
        decoys=["6.0 invisible 3", "4.0 inherited 2", "4.0 invisible 2", "6.0 inherited 3", "2.0 invisible 3", "4.0 inherited 3", "6.0 invisible 2"],
        truths=[
            'str(radius.GetPropertyStack()[0].path.GetPrimPath()) == "/BigBall"',
            'radius.GetPropertyStack()[1].layer == stage.GetRootLayer()',
            'radius.GetPropertyStack()[2].layer == asset.GetRootLayer()',
            'asset_big_ball.GetAttribute("visibility").Get() == "inherited"',
        ],
        falsehoods=[
            'str(radius.GetPropertyStack()[1].path.GetPrimPath()) == "/BigBall"',
            'radius.GetPropertyStack()[0].layer == stage.GetRootLayer()',
            'radius.GetPropertyStack()[1].layer == asset.GetRootLayer()',
            'asset_big_ball.GetAttribute("visibility").Get() == "invisible"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le rayon que le plan écrit sur `/Ball` ne s'applique-t-il pas ?",
                "BigBall écrit son rayon dans l'asset et cette opinion passe avant le prim de base.",
                [
                    "Un over du plan est plus faible que les def de l'asset.",
                    "Le plan écrit sur Ball alors que la reference vise BigBall.",
                    "La visibilité écrite au même path prend la place du rayon dans le prim spec.",
                    "OverridePrim ne peut pas écrire d'attribut au path d'un prim qu'un asset définit.",
                    "Le rayon du plan est écrit après la reference et le stage garde la première opinion.",
                ],
            ),
            card="Le plan change un {{or:prim}} par son prim de base là où le prim ne dit rien : ici la visibilité, pas le rayon.",
            explanation="Dans l'asset, `BigBall` spécialise `/Ball` et écrit son rayon, `4.0`. Le plan référence `BigBall` et écrit sur `/Ball` un rayon et une visibilité. La visibilité s'applique : `BigBall` n'en écrit pas. Le rayon ne s'applique pas : `GetPropertyStack()` montre les trois opinions, celle de `BigBall` d'abord, celle du plan sur `/Ball` ensuite, celle de `/Ball` dans l'asset en dernier.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the radius the shot writes on `/Ball` not apply?",
                "BigBall writes its radius in the asset and that opinion comes before the base prim.",
                [
                    "An over of the shot is weaker than the defs of the asset.",
                    "The shot writes on Ball whereas the reference targets BigBall.",
                    "The visibility written at the same path takes the place of the radius in the prim spec.",
                    "OverridePrim cannot write an attribute at the path of a prim that an asset defines.",
                    "The radius of the shot is written after the reference and the stage keeps the first opinion.",
                ],
            ),
            card="The shot changes a {{or:prim}} through its base prim where the prim says nothing: here the visibility, not the radius.",
            explanation="In the asset, `BigBall` specializes `/Ball` and writes its radius, `4.0`. The shot references `BigBall` and writes a radius and a visibility on `/Ball`. The visibility applies: `BigBall` writes none. The radius does not: `GetPropertyStack()` shows the three opinions, the one of `BigBall` first, the one of the shot on `/Ball` next, the one of `/Ball` in the asset last.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="specializes-inherit-a-la-place",
        level=3,
        source="practice",
        figure="versusInherit",
        code=INHERIT_A_LA_PLACE.replace("  # 6.0 4.0", ""),
        checks=['radius.Get() == 6.0', 'radius.GetPropertyStack()[0].layer == stage.GetRootLayer()', 'asset_big_ball.GetAttribute("radius").Get() == 4.0'],
        explanation_code=INHERIT_A_LA_PLACE,
        fr=statements(
            context="BigBall devait garder son rayon quoi que le plan écrive sur Ball. Dans le plan, elle prend le rayon écrit sur Ball.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi BigBall perd son rayon dans le plan. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "BigBall hérite de Ball au lieu de le spécialiser.",
                "L'opinion du plan sur Ball passe avant celles de l'asset.",
                "Dans l'asset ouvert seul BigBall lit encore son propre rayon.",
                "Un AddSpecialize à la place de AddInherit rendrait à BigBall son rayon dans le plan.",
            ],
            falsehoods=[
                "Le plan écrit son rayon sur le prim BigBall.",
                "Un inherit est le plus faible des arcs de composition d'un prim.",
                "L'asset a perdu le rayon de BigBall quand le plan a écrit le sien.",
                "La reference du plan vise Ball et BigBall n'est pas composée.",
                "Un over du plan gagne sur un def de l'asset quel que soit le path où cet over est écrit.",
                "Le rayon du plan s'applique parce qu'il a été écrit après celui de BigBall dans le script.",
            ],
            card="Pour qu'un {{or:prim}} garde ce qu'il écrit face au plan, il spécialise son prim de base. S'il en hérite, l'opinion du plan passe avant.",
            explanation="Dans l'asset, `BigBall` hérite de `/Ball`. Le plan référence `BigBall` : l'inherit vaut aussi dans le plan, et l'`over` du plan sur `/Ball` passe avant tout ce que la reference apporte, rayon de `BigBall` compris. Avec `GetSpecializes().AddSpecialize(\"/Ball\")`, la même opinion du plan passerait après celle de `BigBall`. L'asset n'a pas changé : ouvert seul, il lit toujours `4.0`.",
        ),
        en=statements(
            context="BigBall was meant to keep its radius whatever the shot writes on Ball. In the shot, it takes the radius written on Ball.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why BigBall loses its radius in the shot. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "BigBall inherits from Ball instead of specializing it.",
                "The opinion of the shot on Ball comes before those of the asset.",
                "In the asset opened alone BigBall still reads its own radius.",
                "An AddSpecialize in place of AddInherit would give BigBall its radius back in the shot.",
            ],
            falsehoods=[
                "The shot writes its radius on the prim BigBall.",
                "An inherit is the weakest of the composition arcs of a prim.",
                "The asset lost the radius of BigBall when the shot wrote its own.",
                "The reference of the shot targets Ball and BigBall is not composed.",
                "An over of the shot wins over a def of the asset whatever the path where it is written.",
                "The radius of the shot applies because it was written after the one of BigBall in the script.",
            ],
            card="For a {{or:prim}} to keep what it writes against the shot, it specializes its base prim. If it inherits from it, the opinion of the shot comes first.",
            explanation="In the asset, `BigBall` inherits from `/Ball`. The shot references `BigBall`: the inherit also holds in the shot, and the `over` of the shot on `/Ball` comes before everything the reference brings, the radius of `BigBall` included. With `GetSpecializes().AddSpecialize(\"/Ball\")`, the same opinion of the shot would come after the one of `BigBall`. The asset did not change: opened alone, it still reads `4.0`.",
        ),
    ),
    question(
        id="specializes-reference-seule",
        level=3,
        source="practice",
        figure="shotOnBase",
        code=REFERENCE_SEULE.replace("  # 2.0 1", ""),
        checks=['radius.Get() == 2.0', 'len(radius.GetPropertyStack()) == 1', 'not stage.GetPrimAtPath("/Ball").IsDefined()'],
        explanation_code=REFERENCE_SEULE,
        fr=statements(
            context="Le plan écrit un rayon sur /Ball pour changer la balle qu'il référence. Elle garde le rayon de l'asset.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi la balle du plan ne change pas. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le prim du plan référence Ball sans le spécialiser.",
                "Une reference ne suit pas le path du prim visé dans le plan.",
                "L'over du plan sur Ball reste à l'écart du prim qui porte la reference.",
                "Un over écrit sur le prim qui porte la reference changerait le rayon lu.",
            ],
            falsehoods=[
                "Le plan écrit son over dans le fichier de l'asset.",
                "Le plan doit enregistrer le stage pour que l'over atteigne la reference.",
                "Un specialize sur le prim du plan retirerait le rayon de l'asset.",
                "Une reference passe après les opinions du plan sur le path qu'elle vise.",
                "OverridePrim a créé un second prim Ball dans l'asset que la reference compose en premier.",
                "Le rayon de l'asset gagne car un def passe avant un over dans le même layer stack.",
            ],
            card="Un `over` du plan au {{vert:path}} d'un prim d'asset atteint les prims qui en héritent ou le spécialisent, pas ceux qui le référencent.",
            explanation="La reference du plan vise le prim `/Ball` de l'asset. L'`over` du plan est écrit à `/Ball` dans le plan : un autre layer stack, que la reference ne regarde pas. Un inherit ou un specialize écrit dans l'asset est repris dans le plan au même {{vert:path}} ; une reference ne l'est pas. Ici, le plan change la balle en écrivant sur le prim qui porte la reference : `/Set/Ball`.",
        ),
        en=statements(
            context="The shot writes a radius on /Ball to change the ball it references. It keeps the radius of the asset.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the ball of the shot does not change. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The prim of the shot references Ball without specializing it.",
                "A reference does not follow the path of the targeted prim in the shot.",
                "The over of the shot on Ball stays apart from the prim that holds the reference.",
                "An over written on the prim that holds the reference would change the radius read.",
            ],
            falsehoods=[
                "The shot writes its over in the file of the asset.",
                "The shot has to save the stage for the over to reach the reference.",
                "A specialize on the prim of the shot would remove the radius of the asset.",
                "A reference comes after the opinions of the shot on the path it targets.",
                "OverridePrim created a second prim Ball in the asset that the reference now composes first.",
                "The radius of the asset wins because a def comes before an over in the same layer stack.",
            ],
            card="An `over` of the shot at the {{vert:path}} of an asset prim reaches the prims that inherit from it or specialize it, not those that reference it.",
            explanation="The reference of the shot targets the prim `/Ball` of the asset. The `over` of the shot is written at `/Ball` in the shot: another layer stack, which the reference does not look at. An inherit or a specialize written in the asset is carried over to the shot at the same {{vert:path}}; a reference is not. Here, the shot changes the ball by writing on the prim that holds the reference: `/Set/Ball`.",
        ),
    ),
]
