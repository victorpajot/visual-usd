"""Quiz de la leçon 11, « References ».

Niveau 1 : reconnaître ce qu'une reference apporte, le rôle du default prim, la force des opinions locales.
Niveau 2 : prédire ce qu'un prim reçoit d'un fichier référencé, avec ou sans default prim, avec une opinion locale.
Niveau 3 : diagnostiquer un tonneau qui ne suit pas son asset, une reference qui n'apporte rien.
"""

from quiz.model import API, api_question, question, statements

LESSON = "references"

REFERENCE_APPORTE = """
from pxr import Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
barrel = asset.DefinePrim("/Barrel", "Xform")
UsdGeom.Cylinder.Define(asset, "/Barrel/Body").CreateRadiusAttr(2.0)
asset.SetDefaultPrim(barrel)

stage = Usd.Stage.CreateInMemory()
barrel1 = stage.DefinePrim("/Set/Barrel1")
barrel1.GetReferences().AddReference(asset.GetRootLayer().identifier)
body = stage.GetPrimAtPath("/Set/Barrel1/Body")
print(barrel1.GetTypeName(), body.GetAttribute("radius").Get(), len(barrel1.GetPrimStack()))
"""

SANS_DEFAULT_PRIM = """
from pxr import Usd

asset = Usd.Stage.CreateInMemory()
asset.DefinePrim("/Barrel", "Xform")
asset.DefinePrim("/Barrel/Body", "Cylinder")

stage = Usd.Stage.CreateInMemory()
barrel1 = stage.DefinePrim("/Set/Barrel1")
barrel1.GetReferences().AddReference(asset.GetRootLayer().identifier)
print(barrel1.GetTypeName() == "", len(barrel1.GetChildren()), barrel1.HasAuthoredReferences())
"""

OPINION_LOCALE = """
from pxr import Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
body = UsdGeom.Cylinder.Define(asset, "/Barrel/Body")
body.CreateRadiusAttr(2.0)
asset.SetDefaultPrim(asset.GetPrimAtPath("/Barrel"))

stage = Usd.Stage.CreateInMemory()
asset_file = asset.GetRootLayer().identifier
stage.DefinePrim("/Set/Barrel1").GetReferences().AddReference(asset_file)
stage.DefinePrim("/Set/Barrel2").GetReferences().AddReference(asset_file)
radius1 = stage.GetPrimAtPath("/Set/Barrel1/Body").GetAttribute("radius")
radius2 = stage.GetPrimAtPath("/Set/Barrel2/Body").GetAttribute("radius")
radius2.Set(5.0)
print(radius1.Get(), radius2.Get(), body.GetRadiusAttr().Get())
"""

ASSET_MODIFIE = """
from pxr import Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
body = UsdGeom.Cylinder.Define(asset, "/Barrel/Body")
body.CreateRadiusAttr(2.0)
asset.SetDefaultPrim(asset.GetPrimAtPath("/Barrel"))

stage = Usd.Stage.CreateInMemory()
asset_file = asset.GetRootLayer().identifier
stage.DefinePrim("/Set/Barrel1").GetReferences().AddReference(asset_file)
stage.DefinePrim("/Set/Barrel2").GetReferences().AddReference(asset_file)
radius1 = stage.GetPrimAtPath("/Set/Barrel1/Body").GetAttribute("radius")
radius2 = stage.GetPrimAtPath("/Set/Barrel2/Body").GetAttribute("radius")
radius2.Set(5.0)
body.GetRadiusAttr().Set(3.0)
print(radius1.Get(), radius2.Get())  # 3.0 5.0
"""

DEFAULT_PRIM_PERIME = """
from pxr import Usd

asset = Usd.Stage.CreateInMemory()
asset.DefinePrim("/Barrel_v2", "Xform")
asset.DefinePrim("/Barrel_v2/Body", "Cylinder")
asset.GetRootLayer().defaultPrim = "Barrel"

stage = Usd.Stage.CreateInMemory()
barrel1 = stage.DefinePrim("/Set/Barrel1")
barrel1.GetReferences().AddReference(asset.GetRootLayer().identifier)
print(barrel1.GetTypeName() == "", len(barrel1.GetChildren()))  # True 0
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="references-greffe",
        level=1,
        source="concept",
        figure="graft",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur une reference est vraie ?", "Une seule de ces phrases décrit correctement une reference. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur une reference est fausse ?",
            truths=[
                "Une reference s'écrit sur un prim du stage.",
                "Le fichier référencé est relu à chaque ouverture du stage.",
                "Les descendants du prim référencé arrivent sous le prim du stage.",
                "Le prim qui porte la reference reçoit le type du prim qu'elle vise.",
            ],
            falsehoods=[
                "Une reference s'écrit en tête du layer.",
                "Le fichier référencé est copié dans le root layer du stage.",
                "Une reference ajoute un layer en bas du layer stack du stage.",
                "Le prim référencé garde sur le stage le path qu'il a dans son fichier.",
                "Les descendants du prim référencé restent dans leur fichier hors du stage.",
                "Un même fichier ne peut être référencé que par un seul prim du stage à la fois.",
            ],
            card="Une reference greffe un {{or:prim}} d'un autre fichier sur un prim du {{turquoise:stage}} : son type, ses attributs, ses descendants.",
            explanation="Une reference est écrite parmi les métadonnées d'un {{or:prim}}. Elle lui ajoute les opinions d'un prim d'un autre fichier : son {{violet:type}}, ses attributs, ses descendants, qui se lisent alors sous le prim du {{turquoise:stage}}. Le fichier n'est pas copié : le root layer ne garde que son nom, et le stage le relit à chaque ouverture.",
        ),
        en=statements(
            prompts=["Which of these statements about a reference is true?", "Only one of these sentences describes a reference correctly. Which one?"],
            reverse="Which of these statements about a reference is false?",
            truths=[
                "A reference is written on a prim of the stage.",
                "The referenced file is read again each time the stage opens.",
                "The descendants of the referenced prim arrive under the prim of the stage.",
                "The prim that holds the reference gets the type of the prim it targets.",
            ],
            falsehoods=[
                "A reference is written at the top of the layer.",
                "The referenced file is copied into the root layer of the stage.",
                "A reference adds a layer at the bottom of the layer stack of the stage.",
                "The referenced prim keeps on the stage the path it has in its own file.",
                "The descendants of the referenced prim stay in their file out of the stage.",
                "A given file can be referenced by a single prim of the stage at any one time.",
            ],
            card="A reference grafts a {{or:prim}} from another file onto a prim of the {{turquoise:stage}}: its type, its attributes, its descendants.",
            explanation="A reference is written among the metadata of a {{or:prim}}. It adds to it the opinions of a prim from another file: its {{violet:type}}, its attributes, its descendants, which then read under the prim of the {{turquoise:stage}}. The file is not copied: the root layer only keeps its name, and the stage reads it again each time it opens.",
        ),
    ),
    question(
        id="references-default-prim",
        level=1,
        source="concept",
        figure="defaultPrim",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le default prim est vraie ?", "Une seule de ces phrases décrit correctement le default prim. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le default prim est fausse ?",
            truths=[
                "Le default prim est une métadonnée du layer.",
                "Le default prim nomme un prim placé sous le root du fichier.",
                "Une reference sans path de prim vise le default prim du fichier.",
                "Une reference qui écrit le path du prim visé se passe du default prim.",
            ],
            falsehoods=[
                "Le default prim est un attribut du prim.",
                "Le default prim est le premier prim écrit dans le fichier.",
                "Une reference sans path de prim apporte les prims du fichier.",
                "Le default prim est le prim du plan qui porte la reference vers l'asset.",
                "Une reference qui écrit le path du prim visé échoue sans default prim.",
                "Sans default prim une reference prend le premier prim placé sous le root.",
            ],
            card="Sans path de prim, une reference vise le default prim du fichier : une métadonnée du {{ciel:layer}} qui nomme un prim placé sous son root.",
            explanation="Le default prim est écrit en tête du fichier, parmi les métadonnées du {{ciel:layer}} : `defaultPrim = \"Barrel\"`. Il nomme un {{or:prim}} placé sous le root. Une reference qui ne cite que le fichier prend ce prim. Si le fichier n'en nomme pas, elle n'apporte rien. Une reference qui écrit le path du prim visé ne s'en sert pas.",
        ),
        en=statements(
            prompts=["Which of these statements about the default prim is true?", "Only one of these sentences describes the default prim correctly. Which one?"],
            reverse="Which of these statements about the default prim is false?",
            truths=[
                "The default prim is a metadata of the layer.",
                "The default prim names a prim placed under the root of the file.",
                "A reference with no prim path targets the default prim of the file.",
                "A reference that writes the path of its target prim needs no default prim.",
            ],
            falsehoods=[
                "The default prim is an attribute of the prim.",
                "The default prim is the first prim written in the file.",
                "A reference with no prim path brings the prims of the file.",
                "The default prim is the prim of the shot that holds the reference to the asset.",
                "A reference that writes the path of its target prim fails with no default prim.",
                "With no default prim a reference takes the first prim placed under the root.",
            ],
            card="With no prim path, a reference targets the default prim of the file: a metadata of the {{ciel:layer}} naming a prim placed under its root.",
            explanation="The default prim is written at the top of the file, among the metadata of the {{ciel:layer}}: `defaultPrim = \"Barrel\"`. It names a {{or:prim}} placed under the root. A reference that only names the file takes that prim. If the file names none, it brings nothing. A reference that writes the path of its target prim does not use it.",
        ),
    ),
    question(
        id="references-opinion-locale",
        level=1,
        source="concept",
        figure="localWins",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un prim qui porte une reference est vraie ?", "Une seule de ces phrases décrit correctement les opinions d'un prim référencé. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un prim qui porte une reference est fausse ?",
            truths=[
                "Une opinion du plan gagne sur celle de l'asset.",
                "Une opinion du plan laisse le fichier de l'asset intact.",
                "Deux prims qui référencent le même fichier partent des mêmes valeurs.",
                "Le plan écrit son opinion dans un over sous le prim qui porte la reference.",
            ],
            falsehoods=[
                "Une opinion de l'asset gagne sur celle du plan.",
                "Une opinion du plan est écrite dans le fichier de l'asset.",
                "Une valeur changée sur un prim change celle des prims du même asset.",
                "Les attributs venus d'un fichier référencé sont en lecture seule sur le stage.",
                "Le plan recopie le prim de l'asset dans son layer avant de changer une de ses valeurs.",
                "Deux prims qui référencent le même fichier se partagent les opinions du plan.",
            ],
            card="Une opinion du plan gagne sur celle du fichier référencé, et ce fichier reste intact.",
            explanation="Les opinions du plan sont locales : elles sont plus fortes que celles qu'une reference apporte. Changer une valeur sur un {{or:prim}} référencé écrit un `over` dans le {{ciel:layer}} du plan, sous le prim qui porte la reference. Le fichier de l'asset ne change pas, et les autres prims qui le référencent gardent ses valeurs.",
        ),
        en=statements(
            prompts=["Which of these statements about a prim that holds a reference is true?", "Only one of these sentences describes the opinions of a referenced prim correctly. Which one?"],
            reverse="Which of these statements about a prim that holds a reference is false?",
            truths=[
                "An opinion of the shot wins over the one of the asset.",
                "An opinion of the shot leaves the file of the asset intact.",
                "Two prims that reference the same file start from the same values.",
                "The shot writes its opinion in an over under the prim that holds the reference.",
            ],
            falsehoods=[
                "An opinion of the asset wins over the one of the shot.",
                "An opinion of the shot is written in the file of the asset.",
                "A value changed on one prim changes that of the prims of the same asset.",
                "The attributes that come from a referenced file are read-only on the whole stage.",
                "The shot copies the prim of the asset into its layer before changing one of its values.",
                "Two prims that reference the same file share the opinions of the shot.",
            ],
            card="An opinion of the shot wins over the one of the referenced file, and that file stays intact.",
            explanation="The opinions of the shot are local: they are stronger than those a reference brings. Changing a value on a referenced {{or:prim}} writes an `over` in the {{ciel:layer}} of the shot, under the prim that holds the reference. The file of the asset does not change, and the other prims that reference it keep its values.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="references-ce-qui-arrive",
        level=2,
        source="practice",
        figure="graft",
        code=REFERENCE_APPORTE,
        decoys=["Xform 2.0 1", "Xform 1.0 2", "Xform 1.0 1", "Xform None 2", "Cylinder 2.0 2", "Cylinder 2.0 1", "Cylinder 1.0 2"],
        truths=[
            'body.GetTypeName() == "Cylinder"',
            'str(barrel1.GetPrimStack()[1].path) == "/Barrel"',
            'len(list(stage.Traverse())) == 3',
            'barrel1.HasAuthoredReferences()',
        ],
        falsehoods=[
            'barrel1.GetTypeName() == "Cylinder"',
            'str(barrel1.GetPrimStack()[1].path) == "/Set"',
            'len(list(stage.Traverse())) == 2',
            'not barrel1.HasAuthoredReferences()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Barrel1` a-t-il le type Xform alors que le plan ne lui en donne pas ?",
                "La reference lui ajoute le prim spec de Barrel écrit dans l'asset.",
                [
                    "Un prim sans type devient un Xform à l'ouverture du stage.",
                    "DefinePrim donne le type Xform à un prim qui a un enfant.",
                    "Le plan recopie le type de Barrel au moment de AddReference.",
                    "Le default prim d'un fichier a le type Xform quel que soit son schéma.",
                    "Le prim prend le type de son parent Set quand son layer ne lui en écrit pas.",
                ],
            ),
            card="Un {{or:prim}} qui porte une reference est fait de deux prim specs : le sien, puis celui du fichier référencé, qui lui donne son type.",
            explanation="Le plan écrit `def \"Barrel1\"`, sans {{violet:type}}, avec une reference. Le {{turquoise:stage}} ajoute à ce prim spec celui du default prim de l'asset, `def Xform \"Barrel\"` : `GetPrimStack()` en rend deux. Le type vient de l'asset, comme l'enfant `Body` et son rayon, qui se lit sous `/Set/Barrel1`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Barrel1` have the type Xform when the shot gives it none?",
                "The reference adds to it the prim spec of Barrel written in the asset.",
                [
                    "A prim with no type becomes an Xform when the stage opens.",
                    "DefinePrim gives the type Xform to a prim that has a child.",
                    "The shot copies the type of Barrel when AddReference is called.",
                    "The default prim of a file has the type Xform whatever its schema.",
                    "The prim takes the type of its parent Set when its layer writes none for it.",
                ],
            ),
            card="A {{or:prim}} that holds a reference is made of two prim specs: its own, then the one of the referenced file, which gives it its type.",
            explanation="The shot writes `def \"Barrel1\"`, with no {{violet:type}}, with a reference. The {{turquoise:stage}} adds to that prim spec the one of the default prim of the asset, `def Xform \"Barrel\"`: `GetPrimStack()` returns two. The type comes from the asset, like the child `Body` and its radius, which reads under `/Set/Barrel1`.",
        ),
    ),
    api_question(
        id="references-sans-default-prim",
        level=2,
        source="practice",
        figure="defaultPrim",
        code=SANS_DEFAULT_PRIM,
        decoys=["True 1 True", "True 2 True", "True 3 True", "True 0 False", "False 1 True", "False 0 True", "True 1 False"],
        truths=[
            'asset.HasDefaultPrim() == False',
            'barrel1.IsDefined() == True',
            'len(barrel1.GetPrimStack()) == 1',
            'len(list(stage.Traverse())) == 2',
        ],
        falsehoods=[
            'asset.HasDefaultPrim() == True',
            'barrel1.IsDefined() == False',
            'len(barrel1.GetPrimStack()) == 2',
            'len(list(stage.Traverse())) == 3',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Barrel1` reste-t-il sans type et sans enfant ?",
                "La reference ne cite que le fichier et ce fichier n'a pas de default prim.",
                [
                    "L'asset est un stage en mémoire et un tel stage ne se référence pas.",
                    "La reference est ajoutée avant que Body soit créé dans l'asset.",
                    "Une reference n'apporte le type du prim visé qu'après un Save.",
                    "Le plan doit définir Barrel1 avec le type Xform pour recevoir ses enfants.",
                    "AddReference attend le nom du prim de l'asset à la place du nom du fichier.",
                ],
            ),
            card="Une reference qui ne cite que le fichier dépend de son default prim : sans lui, elle n'apporte rien.",
            explanation="L'asset a un prim `Barrel`, mais aucun default prim : sa métadonnée `defaultPrim` n'est pas écrite. La reference de `Barrel1` ne cite que le fichier : le {{turquoise:stage}} ne sait pas quel prim prendre, et affiche un avertissement. La reference reste écrite, `Barrel1` reste un prim vide. `AddReference(asset_file, \"/Barrel\")` aurait suffi.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Barrel1` stay with no type and no child?",
                "The reference names the file alone and that file has no default prim.",
                [
                    "The asset is a stage in memory and such a stage cannot be referenced.",
                    "The reference is added before Body is created in the asset.",
                    "A reference brings the type of its target prim after a Save.",
                    "The shot has to define Barrel1 with the type Xform to receive its children.",
                    "AddReference expects the name of the prim of the asset instead of the file name.",
                ],
            ),
            card="A reference that only names the file depends on its default prim: without it, it brings nothing.",
            explanation="The asset has a prim `Barrel`, but no default prim: its `defaultPrim` metadata is not written. The reference of `Barrel1` only names the file: the {{turquoise:stage}} does not know which prim to take, and prints a warning. The reference stays written, `Barrel1` stays an empty prim. `AddReference(file, \"/Barrel\")` would have been enough.",
        ),
    ),
    api_question(
        id="references-opinion-du-plan",
        level=2,
        source="practice",
        figure="localWins",
        code=OPINION_LOCALE,
        decoys=["5.0 5.0 5.0", "5.0 5.0 2.0", "2.0 5.0 5.0", "2.0 2.0 2.0", "2.0 2.0 5.0", "5.0 2.0 2.0", "5.0 2.0 5.0"],
        truths=[
            'len(radius2.GetPropertyStack()) == 2',
            'len(radius1.GetPropertyStack()) == 1',
            'radius2.GetPropertyStack()[0].layer == stage.GetRootLayer()',
            '"radius = 5" in stage.GetRootLayer().ExportToString()',
        ],
        falsehoods=[
            'len(radius2.GetPropertyStack()) == 1',
            'len(radius1.GetPropertyStack()) == 2',
            'radius2.GetPropertyStack()[0].layer == asset.GetRootLayer()',
            '"radius = 5" in asset.GetRootLayer().ExportToString()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le rayon de `Barrel1` ne change-t-il pas ?",
                "Le Set écrit une opinion du plan sous Barrel2 et laisse l'asset intact.",
                [
                    "Barrel1 a été créé avant Barrel2 et garde la première valeur lue.",
                    "Une reference fige les valeurs du prim qui la porte en premier.",
                    "Le Set écrit dans l'asset mais Barrel1 a gardé une copie de son rayon.",
                    "Le rayon d'un prim référencé ne se relit qu'après une nouvelle ouverture du stage.",
                    "Barrel1 porte déjà une opinion locale sur son rayon et elle gagne sur l'asset.",
                ],
            ),
            card="Une opinion du plan sur un {{or:prim}} référencé ne touche ni l'asset ni les autres prims qui le référencent.",
            explanation="`radius2.Set(5.0)` écrit un `over` dans le root layer du plan, sous `Barrel2` : c'est une opinion locale, plus forte que celle de l'asset. Le fichier de l'asset garde `2.0`, et `Barrel1`, qui n'a pas d'opinion locale, lit toujours cette valeur.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the radius of `Barrel1` not change?",
                "The Set writes an opinion of the shot under Barrel2 and leaves the asset intact.",
                [
                    "Barrel1 was created before Barrel2 and keeps the first value read.",
                    "A reference freezes the values of the prim that holds it first.",
                    "The Set writes in the asset but Barrel1 kept a copy of its radius.",
                    "The radius of a referenced prim is read again when the stage is opened anew.",
                    "Barrel1 already holds a local opinion about its radius and it wins over the asset.",
                ],
            ),
            card="An opinion of the shot about a referenced {{or:prim}} touches neither the asset nor the other prims that reference it.",
            explanation="`radius2.Set(5.0)` writes an `over` in the root layer of the shot, under `Barrel2`: it is a local opinion, stronger than the one of the asset. The file of the asset keeps `2.0`, and `Barrel1`, which has no local opinion, still reads that value.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="references-asset-modifie",
        level=3,
        source="practice",
        figure="localWins",
        code=ASSET_MODIFIE.replace("  # 3.0 5.0", ""),
        checks=['radius1.Get() == 3.0', 'radius2.Get() == 5.0', 'len(radius2.GetPropertyStack()) == 2'],
        explanation_code=ASSET_MODIFIE,
        fr=statements(
            context="La modeleuse élargit le tonneau dans le fichier de l'asset. Dans le plan, `Barrel1` suit, mais `Barrel2` garde son ancien rayon.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi `Barrel2` ne suit pas. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Barrel2 porte une opinion du plan sur son rayon.",
                "Barrel1 lit le rayon dans le fichier de l'asset.",
                "L'opinion du plan sur Barrel2 gagne sur la nouvelle valeur de l'asset.",
                "Retirer l'opinion du plan sur Barrel2 lui ferait suivre le rayon de l'asset.",
            ],
            falsehoods=[
                "Barrel2 référence un autre fichier que Barrel1.",
                "Le plan garde une copie du tonneau faite à l'ouverture.",
                "Le changement de l'asset n'atteint le plan qu'après un Save du plan.",
                "Une reference ne suit les changements de l'asset que pour le premier prim.",
                "L'asset a écrit sa nouvelle valeur sous Barrel1 et pas sous Barrel2 dans le plan.",
                "Le Set du plan a changé le rayon dans le fichier de l'asset pour les deux tonneaux.",
            ],
            card="Un {{or:prim}} référencé suit son asset tant que le plan n'écrit pas d'opinion sur lui. Une opinion du plan gagne, quoi que devienne l'asset.",
            explanation="Les deux tonneaux référencent le même fichier, et le {{turquoise:stage}} le relit : `Barrel1` passe à `3.0`. `Barrel2`, lui, porte une opinion du plan, `5.0`, écrite par `radius2.Set(5.0)`. Une opinion locale est plus forte que celle d'une reference : la nouvelle valeur de l'asset ne l'atteint pas. `GetPropertyStack()` montre les deux opinions.",
        ),
        en=statements(
            context="The modeller widens the barrel in the file of the asset. In the shot, `Barrel1` follows, but `Barrel2` keeps its old radius.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why `Barrel2` does not follow. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Barrel2 holds an opinion of the shot about its radius.",
                "Barrel1 reads the radius in the file of the asset.",
                "The opinion of the shot about Barrel2 wins over the new value of the asset.",
                "Removing the opinion of the shot about Barrel2 would make it follow the asset.",
            ],
            falsehoods=[
                "Barrel2 references another file than Barrel1.",
                "The shot keeps a copy of the barrel made when it opened.",
                "The change of the asset reaches the shot after a Save of the shot.",
                "A reference follows the changes of the asset for the first prim alone.",
                "The asset wrote its new value under Barrel1 and not under Barrel2 in the shot.",
                "The Set of the shot changed the radius in the file of the asset for both barrels.",
            ],
            card="A referenced {{or:prim}} follows its asset as long as the shot writes no opinion about it. An opinion of the shot wins, whatever the asset becomes.",
            explanation="Both barrels reference the same file, and the {{turquoise:stage}} reads it again: `Barrel1` moves to `3.0`. `Barrel2` holds an opinion of the shot, `5.0`, written by `radius2.Set(5.0)`. A local opinion is stronger than the one of a reference: the new value of the asset does not reach it. `GetPropertyStack()` shows both opinions.",
        ),
    ),
    question(
        id="references-default-prim-perime",
        level=3,
        source="practice",
        figure="defaultPrim",
        code=DEFAULT_PRIM_PERIME.replace("  # True 0", ""),
        checks=['barrel1.GetTypeName() == ""', 'len(barrel1.GetChildren()) == 0', 'not asset.GetDefaultPrim().IsValid()'],
        explanation_code=DEFAULT_PRIM_PERIME,
        fr=statements(
            context="Le prim de l'asset a été renommé `Barrel_v2`. Depuis, dans le plan, `Barrel1` est vide : ni type ni enfant.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi `Barrel1` est vide. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le default prim nomme un prim qui n'existe plus.",
                "La reference de Barrel1 ne cite que le fichier.",
                "Le fichier de l'asset contient bien le tonneau et son enfant.",
                "Mettre Barrel_v2 dans le defaultPrim de l'asset remplirait Barrel1.",
            ],
            falsehoods=[
                "Le fichier de l'asset est vide depuis ce jour.",
                "La reference a été retirée du plan par le renommage.",
                "Un default prim suit le prim qu'il nomme quand on le renomme.",
                "Le plan doit renommer Barrel1 en Barrel_v2 pour retrouver le tonneau.",
                "Une reference vers le default prim cherche un prim du nom de celui du plan.",
                "Le stage refuse un prim dont le nom contient un chiffre après un tiret bas.",
            ],
            card="Le default prim est un nom écrit dans le fichier. Si le prim change de nom sans lui, les references qui comptent sur lui n'apportent rien.",
            explanation="La métadonnée `defaultPrim` vaut toujours `\"Barrel\"`, mais ce {{or:prim}} s'appelle maintenant `Barrel_v2` : `asset.GetDefaultPrim()` rend un prim invalide. La reference de `Barrel1` ne cite que le fichier, donc elle dépend de ce nom : elle n'apporte rien, et USD affiche un avertissement. Il faut mettre le default prim à jour dans l'asset.",
        ),
        en=statements(
            context="The prim of the asset was renamed `Barrel_v2`. Since then, in the shot, `Barrel1` is empty: no type and no child.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why `Barrel1` is empty. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The default prim names a prim that no longer exists.",
                "The reference of Barrel1 names the file and no prim.",
                "The file of the asset does contain the barrel and its child.",
                "Setting defaultPrim to Barrel_v2 in the asset would fill Barrel1.",
            ],
            falsehoods=[
                "The file of the asset has been empty since then.",
                "The reference was removed from the shot by the renaming.",
                "A default prim follows the prim it names when it is renamed.",
                "The shot has to rename Barrel1 to Barrel_v2 to get the barrel back.",
                "A reference to the default prim looks for a prim named like the one of the shot.",
                "The stage refuses a prim whose name holds a digit placed after an underscore.",
            ],
            card="The default prim is a name written in the file. If the prim is renamed without it, the references that rely on it bring nothing.",
            explanation="The `defaultPrim` metadata is still `\"Barrel\"`, but that {{or:prim}} is now named `Barrel_v2`: `asset.GetDefaultPrim()` returns an invalid prim. The reference of `Barrel1` only names the file, so it depends on that name: it brings nothing, and USD prints a warning. The default prim has to be updated in the asset.",
        ),
    ),
]
