"""Quiz de la leçon 4, « Transformations ».

Niveau 1 : reconnaître un xformOp, le rôle de xformOpOrder, l'effet de l'ordre, local et monde.
Niveau 2 : prédire ce qu'affiche un script (Add…Op, SetXformOpOrder, GetLocalTransformation,
           ComputeLocalToWorldTransform).
Niveau 3 : diagnostiquer un op qui ne s'applique pas, un prim qui ne suit pas un groupe.
"""

from quiz.model import API, api_question, question, statements

LESSON = "transforms"

AJOUTS = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
poteau = stage.DefinePrim("/Pole", "Cylinder")
xform = UsdGeom.Xformable(poteau)
echelle = xform.AddScaleOp()
rotation = xform.AddRotateXYZOp()
translation = xform.AddTranslateOp()
print([op.GetOpName() for op in xform.GetOrderedXformOps()])
"""

ORDRE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
poteau = stage.DefinePrim("/Pole", "Cylinder")
xform = UsdGeom.Xformable(poteau)
translation = xform.AddTranslateOp()
translation.Set((4, 0, 0))
rotation = xform.AddRotateXYZOp()
rotation.Set((0, 0, 90))
xform.SetXformOpOrder([rotation, translation])
position = xform.GetLocalTransformation().ExtractTranslation()
print([round(nombre) for nombre in position])
"""

MONDE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
groupe = stage.DefinePrim("/Set/Props", "Xform")
balle = stage.DefinePrim("/Set/Props/Ball", "Sphere")
UsdGeom.Xformable(groupe).AddTranslateOp().Set((-2, 0, 0))
xform = UsdGeom.Xformable(balle)
xform.AddTranslateOp().Set((0, 2, 0))
locale = xform.GetLocalTransformation()
monde = xform.ComputeLocalToWorldTransform(Usd.TimeCode.Default())
print(locale.ExtractTranslation(), monde.ExtractTranslation())
"""

CUMUL = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
decor = stage.DefinePrim("/Set", "Xform")
groupe = stage.DefinePrim("/Set/Props", "Xform")
balle = stage.DefinePrim("/Set/Props/Ball", "Sphere")
UsdGeom.Xformable(decor).AddTranslateOp().Set((1, 0, 0))
UsdGeom.Xformable(groupe).AddTranslateOp().Set((2, 0, 0))
xform = UsdGeom.Xformable(balle)
xform.AddTranslateOp().Set((3, 0, 0))
xform.SetXformOpOrder([])
monde = xform.ComputeLocalToWorldTransform(Usd.TimeCode.Default())
print(round(monde.ExtractTranslation()[0]))
"""

OP_IGNORE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
poteau = stage.DefinePrim("/Pole", "Cylinder")
xform = UsdGeom.Xformable(poteau)
translation = xform.AddTranslateOp()
rotation = xform.AddRotateXYZOp()
echelle = xform.AddScaleOp()
xform.SetXformOpOrder([rotation, translation])
echelle.Set((2, 2, 2))
print(len(xform.GetOrderedXformOps()))  # 2
"""

NE_SUIT_PAS = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
groupe = stage.DefinePrim("/Set/Props", "Xform")
balle = stage.DefinePrim("/Set/Props/Ball", "Sphere")
poteau = stage.DefinePrim("/Set/Pole", "Cylinder")
UsdGeom.Xformable(groupe).AddTranslateOp().Set((-2, 0, 0))
temps = Usd.TimeCode.Default()
monde = UsdGeom.Xformable(poteau).ComputeLocalToWorldTransform(temps)
print(monde.ExtractTranslation())  # (0, 0, 0)
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="transforms-xformops",
        level=1,
        source="concept",
        figure="xformOps",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les {{orange:xformOps}} est vraie ?", "Une seule de ces phrases décrit correctement un {{orange:xformOp}}. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les {{orange:xformOps}} est fausse ?",
            truths=[
                "Un xformOp est un attribut du prim.",
                "Un prim sans xformOp reste à la place de son parent.",
                "Chaque xformOp porte une opération de transformation.",
                "Une translation s'écrit dans l'attribut `xformOp:translate`.",
            ],
            falsehoods=[
                "Un xformOp est un type de prim.",
                "Chaque xformOp porte la matrice monde du prim.",
                "Un xformOp est un prim enfant du prim transformé.",
                "Un prim sans xformOp se place à l'origine du monde.",
                "Chaque xformOp s'écrit dans un fichier séparé du prim.",
                "Un xformOp s'applique dès qu'il est écrit même hors de `xformOpOrder`.",
                "Une rotation et une échelle partagent le même attribut `xformOp:translate`.",
            ],
            card="Une transformation s'écrit avec des {{orange:attributs}}, les xformOps : un par opération. Un {{or:prim}} sans xformOp reste à la place de son parent.",
            explanation="Une transformation s'écrit avec des {{orange:attributs}} du {{or:prim}}, les xformOps. Chacun porte une opération : `xformOp:translate` une translation, `xformOp:rotateXYZ` une rotation, `xformOp:scale` une échelle. Un prim sans xformOp n'est pas transformé : il reste à la place de son parent, qui n'est pas forcément l'origine du monde.",
        ),
        en=statements(
            prompts=["Which of these statements about {{orange:xformOps}} is true?", "Only one of these sentences describes an {{orange:xformOp}} correctly. Which one?"],
            reverse="Which of these statements about {{orange:xformOps}} is false?",
            truths=[
                "An xformOp is an attribute of the prim.",
                "Each xformOp holds one transform operation.",
                "A prim with no xformOp stays where its parent is.",
                "A translation is written in the `xformOp:translate` attribute.",
            ],
            falsehoods=[
                "An xformOp is a type of prim.",
                "An xformOp is a child prim of the moved prim.",
                "Each xformOp holds the world matrix of the prim.",
                "A prim with no xformOp sits at the origin of the world.",
                "Each xformOp is written in a file apart from the prim.",
                "An xformOp applies as soon as it is written even outside `xformOpOrder`.",
                "A rotation and a scale share the same `xformOp:translate` attribute.",
            ],
            card="A transform is written with {{orange:attributes}}, the xformOps: one per operation. A {{or:prim}} with no xformOp stays where its parent is.",
            explanation="A transform is written with {{orange:attributes}} of the {{or:prim}}, the xformOps. Each one holds one operation: `xformOp:translate` a translation, `xformOp:rotateXYZ` a rotation, `xformOp:scale` a scale. A prim with no xformOp is not transformed: it stays where its parent is, which is not necessarily the origin of the world.",
        ),
    ),
    question(
        id="transforms-liste",
        level=1,
        source="concept",
        figure="opOrder",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur `xformOpOrder` est vraie ?", "Une seule de ces phrases décrit correctement `xformOpOrder`. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur `xformOpOrder` est fausse ?",
            truths=[
                "Chaque prim a sa propre liste `xformOpOrder`.",
                "Un op absent de `xformOpOrder` reste sans effet.",
                "La liste `xformOpOrder` nomme les ops à appliquer.",
                "Un op retiré de la liste garde sa ligne dans le fichier.",
            ],
            falsehoods=[
                "La liste `xformOpOrder` porte une rotation.",
                "Un op retiré de la liste est effacé du fichier.",
                "Les ops s'appliquent dans l'ordre de leurs lignes.",
                "Un op absent de `xformOpOrder` s'applique en dernier.",
                "Le stage a une seule liste `xformOpOrder` pour ses prims.",
                "La liste `xformOpOrder` trie les ops par ordre alphabétique.",
                "La liste `xformOpOrder` nomme les enfants du prim dans l'ordre du parcours.",
            ],
            card="`xformOpOrder` liste les ops à appliquer, dans l'ordre. Un op que la liste ne nomme pas reste dans le {{ciel:fichier}}, sans effet.",
            explanation="`xformOpOrder` est un {{orange:attribut}} du {{or:prim}} : la liste des noms des ops à appliquer, dans l'ordre. Chaque prim a la sienne. Un op écrit sur le prim mais absent de la liste garde sa ligne dans le {{ciel:fichier}} et reste sans effet. Le fichier range ses lignes par ordre alphabétique : cet ordre ne dit rien de celui des ops.",
        ),
        en=statements(
            prompts=["Which of these statements about `xformOpOrder` is true?", "Only one of these sentences describes `xformOpOrder` correctly. Which one?"],
            reverse="Which of these statements about `xformOpOrder` is false?",
            truths=[
                "Each prim has its own `xformOpOrder` list.",
                "The `xformOpOrder` list names the ops to apply.",
                "An op missing from `xformOpOrder` has no effect.",
                "An op removed from the list keeps its line in the file.",
            ],
            falsehoods=[
                "The `xformOpOrder` list holds a rotation.",
                "The ops are applied in the order of their lines.",
                "An op missing from `xformOpOrder` is applied last.",
                "An op removed from the list is erased from the file.",
                "The stage has a single `xformOpOrder` list for its prims.",
                "The `xformOpOrder` list sorts the ops in alphabetical order.",
                "The `xformOpOrder` list names the children of the prim in traversal order.",
            ],
            card="`xformOpOrder` lists the ops to apply, in order. An op the list does not name stays in the {{ciel:file}}, with no effect.",
            explanation="`xformOpOrder` is an {{orange:attribute}} of the {{or:prim}}: the list of the names of the ops to apply, in order. Each prim has its own. An op written on the prim but missing from the list keeps its line in the {{ciel:file}} and has no effect. The file sorts its lines alphabetically: that order says nothing about the order of the ops.",
        ),
    ),
    question(
        id="transforms-ordre-compte",
        level=1,
        source="concept",
        figure="orderMatters",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur l'ordre des ops est vraie ?", "Une seule de ces phrases sur l'ordre des ops est juste. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur l'ordre des ops est fausse ?",
            truths=[
                "Échanger deux ops peut changer la place du prim.",
                "Translate puis rotate fait tourner le prim sur place.",
                "Chaque op agit dans le repère laissé par les ops précédents.",
                "Rotate puis translate fait tourner le prim autour de l'origine.",
            ],
            falsehoods=[
                "L'ordre des ops ne change pas le résultat.",
                "Échanger deux ops efface le second de la liste.",
                "Rotate puis translate fait tourner le prim sur place.",
                "Échanger deux ops change leurs valeurs dans le fichier.",
                "Translate puis rotate fait tourner le prim autour de l'origine.",
                "Une rotation s'applique avant les autres ops quel que soit l'ordre.",
                "Chaque op agit dans le repère du monde sans tenir compte des autres.",
            ],
            card="Les mêmes ops, dans un autre ordre, donnent un autre résultat : chaque op agit dans le repère que lui laissent ceux qui le précèdent dans la liste.",
            explanation="Chaque op agit dans le repère que lui laissent ceux qui le précèdent dans `xformOpOrder`. Translate puis rotate : le repère se déplace, puis tourne sur place. Rotate puis translate : le repère tourne, puis se déplace le long de ses axes déjà tournés, et le {{or:prim}} tourne autour de l'origine. Les {{rose:valeurs}} des ops, elles, ne changent pas.",
        ),
        en=statements(
            prompts=["Which of these statements about the order of the ops is true?", "Only one of these sentences about the order of the ops is right. Which one?"],
            reverse="Which of these statements about the order of the ops is false?",
            truths=[
                "Translate then rotate turns the prim in place.",
                "Swapping two ops can change the place of the prim.",
                "Each op acts in the frame left by the ops before it.",
                "Rotate then translate turns the prim around the origin.",
            ],
            falsehoods=[
                "The order of the ops has no effect.",
                "Rotate then translate turns the prim in place.",
                "Swapping two ops changes their values in the file.",
                "Swapping two ops erases the second one from the list.",
                "Translate then rotate turns the prim around the origin.",
                "Each op acts in the world frame regardless of the other ops.",
                "A rotation is applied before the other ops whatever the order.",
            ],
            card="The same ops, in another order, give another result: each op acts in the frame left by the ones before it in the list.",
            explanation="Each op acts in the frame left by the ones before it in `xformOpOrder`. Translate then rotate: the frame moves, then turns in place. Rotate then translate: the frame turns, then moves along its axes, already turned, and the {{or:prim}} turns around the origin. The {{rose:values}} of the ops do not change.",
        ),
    ),
    question(
        id="transforms-local-monde",
        level=1,
        source="concept",
        figure="localWorld",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur la transformation d'un {{or:prim}} est vraie ?", "Une seule de ces phrases sur les transformations locale et monde est juste. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur la transformation d'un {{or:prim}} est fausse ?",
            truths=[
                "Le fichier écrit la transformation locale du prim.",
                "La transformation locale part du repère du parent.",
                "Déplacer un groupe déplace les prims qu'il contient.",
                "La place dans le monde cumule les transformations des ancêtres.",
            ],
            falsehoods=[
                "Le fichier écrit la place du prim dans le monde.",
                "La transformation locale part de l'origine du monde.",
                "Déplacer un groupe écrit un xformOp sur ses enfants.",
                "Déplacer un groupe laisse ses enfants là où ils étaient.",
                "La place dans le monde ignore les transformations des ancêtres.",
                "Un prim suit son groupe quand `xformOpOrder` nomme le path du groupe.",
                "La transformation d'un enfant remplace celle de son parent dans le monde.",
            ],
            card="La transformation d'un {{or:prim}} est locale : elle part du repère de son parent. Sa place dans le monde cumule celles de tous ses ancêtres.",
            explanation="Le {{ciel:fichier}} n'écrit que la transformation locale de chaque {{or:prim}} : ses xformOps, mesurés depuis le repère de son parent. Sa place dans le monde se calcule : sa transformation locale, puis celles de tous ses ancêtres. Déplacer un groupe déplace donc ce qu'il contient, sans rien écrire sur ses enfants.",
        ),
        en=statements(
            prompts=["Which of these statements about the transform of a {{or:prim}} is true?", "Only one of these sentences about local and world transforms is right. Which one?"],
            reverse="Which of these statements about the transform of a {{or:prim}} is false?",
            truths=[
                "Moving a group moves the prims it contains.",
                "The file writes the local transform of the prim.",
                "The local transform starts from the frame of the parent.",
                "The place in the world adds up the transforms of the ancestors.",
            ],
            falsehoods=[
                "The file writes the world matrix.",
                "Moving a group writes an xformOp on its children.",
                "Moving a group leaves its children where they were.",
                "The local transform starts from the origin of the world.",
                "The place in the world ignores the transforms of the ancestors.",
                "The transform of a child replaces that of its parent in the world.",
                "A prim follows its group when `xformOpOrder` names the path of the group.",
            ],
            card="The transform of a {{or:prim}} is local: it starts from the frame of its parent. Its place in the world adds up those of its ancestors.",
            explanation="The {{ciel:file}} writes just the local transform of each {{or:prim}}: its xformOps, measured from the frame of its parent. Its place in the world is computed: its local transform, then those of its ancestors, one after the other. So moving a group moves what it contains, with nothing written on its children.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="transforms-ajouts",
        level=2,
        source="practice",
        figure="opOrder",
        code=AJOUTS,
        decoys=[
            "['xformOp:rotateXYZ', 'xformOp:scale', 'xformOp:translate']",
            "['xformOp:translate', 'xformOp:rotateXYZ', 'xformOp:scale']",
            "['xformOp:translate', 'xformOp:scale', 'xformOp:rotateXYZ']",
            "['xformOp:scale', 'xformOp:translate', 'xformOp:rotateXYZ']",
            "['xformOp:rotateXYZ', 'xformOp:translate', 'xformOp:scale']",
            "['xformOp:scale', 'xformOp:rotateXYZ', 'xformOpOrder']",
            "['xformOp:translate', 'xformOp:rotateXYZ', 'xformOpOrder']",
        ],
        truths=[
            'len(xform.GetOrderedXformOps()) == 3',
            'echelle.GetOpName() == "xformOp:scale"',
            'poteau.HasAttribute("xformOpOrder") == True',
            'xform.GetOrderedXformOps()[2].GetOpName() == "xformOp:translate"',
        ],
        falsehoods=[
            'len(xform.GetOrderedXformOps()) == 4',
            'echelle.GetOpName() == "xformOp:scaleXYZ"',
            'poteau.HasAttribute("xformOp:scale") == False',
            'xform.GetOrderedXformOps()[0].GetOpName() == "xformOp:translate"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `xformOp:scale` est-il le premier de la liste ?",
                "AddScaleOp a été appelé avant les deux autres.",
                [
                    "USD applique une échelle avant les autres ops.",
                    "La liste range les ops du plus court au plus long.",
                    "Un op sans valeur passe en tête de la liste.",
                    "GetOrderedXformOps trie les ops par type de valeur.",
                    "La liste suit l'ordre des lignes du fichier.",
                ],
            ),
            card="Chaque `Add…Op` ajoute son op à la fin de `xformOpOrder` : la liste suit l'ordre des appels.",
            explanation="Chaque `Add…Op` crée l'{{orange:attribut}} de son op et ajoute son nom à la fin de `xformOpOrder`. La liste suit donc l'ordre des appels : scale, rotateXYZ, translate. USD n'impose pas d'ordre, et celui du {{ciel:fichier}}, alphabétique, n'a rien à voir. `GetOrderedXformOps()` rend les ops de la liste, dans cet ordre.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `xformOp:scale` the first of the list?",
                "AddScaleOp was called before the other two.",
                [
                    "USD applies a scale before the other ops.",
                    "The list sorts the ops from shortest to longest.",
                    "An op with no value goes to the top of the list.",
                    "GetOrderedXformOps sorts the ops by value type.",
                    "The list follows the order of the lines of the file.",
                ],
            ),
            card="Each `Add…Op` adds its op at the end of `xformOpOrder`: the list follows the order of the calls.",
            explanation="Each `Add…Op` creates the {{orange:attribute}} of its op and adds its name at the end of `xformOpOrder`. So the list follows the order of the calls: scale, rotateXYZ, translate. USD imposes no order, and the alphabetical one of the {{ciel:file}} has nothing to do with it. `GetOrderedXformOps()` returns the ops of the list, in that order.",
        ),
    ),
    api_question(
        id="transforms-ordre-position",
        level=2,
        source="practice",
        figure="orderMatters",
        code=ORDRE,
        decoys=["[4, 0, 0]", "[0, 0, 4]", "[0, -4, 0]", "[4, 4, 0]", "[-4, 0, 0]", "[0, 0, -4]", "[0, 0, 0]"],
        truths=[
            'round(position[1]) == 4',
            'translation.Get() == (4, 0, 0)',
            'len(xform.GetOrderedXformOps()) == 2',
            'rotation.GetOpName() == "xformOp:rotateXYZ"',
        ],
        falsehoods=[
            'round(position[0]) == 4',
            'translation.Get() == (0, 4, 0)',
            'len(xform.GetOrderedXformOps()) == 3',
            'rotation.GetOpName() == "xformOp:rotateZ"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le prim n'est-il pas en `(4, 0, 0)` ?",
                "La translation suit l'axe X déjà tourné.",
                [
                    "La rotation efface la translation.",
                    "SetXformOpOrder a échangé les valeurs des ops.",
                    "Un angle de 90 degrés annule la translation.",
                    "La translation d'un Cylinder s'écrit en Y.",
                    "La liste ignore son premier op.",
                ],
            ),
            card="Rotate puis translate : le repère tourne, puis se déplace le long de son axe X déjà tourné. Le {{or:prim}} tourne autour de l'origine.",
            explanation="`SetXformOpOrder([rotation, translation])` place la rotation en tête de la liste. Le repère du {{or:prim}} tourne d'abord de 90 degrés autour de Z : son axe X pointe alors vers le haut. La translation de 4 le long de X l'emmène donc en `(0, 4, 0)`. Les {{rose:valeurs}} des ops n'ont pas changé : seul leur ordre a changé. `round` arrondit le bruit du calcul.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is the prim not at `(4, 0, 0)`?",
                "The translation follows the X axis already turned.",
                [
                    "The rotation erases the translation.",
                    "SetXformOpOrder swapped the values of the two ops.",
                    "An angle of 90 degrees cancels out the translation.",
                    "The translation of a Cylinder is written in Y.",
                    "The list skips the first of its ops.",
                ],
            ),
            card="Rotate then translate: the frame turns, then moves along its X axis, already turned. The {{or:prim}} turns around the origin.",
            explanation="`SetXformOpOrder([rotation, translation])` puts the rotation at the head of the list. The frame of the {{or:prim}} first turns 90 degrees around Z: its X axis then points up. So the translation of 4 along X takes it to `(0, 4, 0)`. The {{rose:values}} of the ops did not change: their order did. `round` rounds off the noise of the computation.",
        ),
    ),
    api_question(
        id="transforms-monde",
        level=2,
        source="practice",
        figure="localWorld",
        code=MONDE,
        decoys=["(0, 2, 0) (0, 2, 0)", "(-2, 2, 0) (-2, 2, 0)", "(-2, 2, 0) (0, 2, 0)", "(0, 2, 0) (-2, 0, 0)", "(-2, 0, 0) (-2, 2, 0)", "(0, 2, 0) (2, 2, 0)", "(0, 0, 0) (-2, 2, 0)"],
        truths=[
            'balle.GetParent() == groupe',
            'locale.ExtractTranslation() == (0, 2, 0)',
            'monde.ExtractTranslation() == (-2, 2, 0)',
            'balle.HasAttribute("xformOp:translate") == True',
        ],
        falsehoods=[
            'balle.GetParent().GetPath() == "/Set"',
            'locale.ExtractTranslation() == (-2, 2, 0)',
            'monde.ExtractTranslation() == (0, 2, 0)',
            'groupe.HasAttribute("xformOp:translate") == False',
        ],
        fr=dict(
            **API["fr"],
            card="`GetLocalTransformation()` rend la matrice du {{or:prim}} par rapport à son parent, `ComputeLocalToWorldTransform(time)` celle qui cumule ses ancêtres.",
            explanation="`GetLocalTransformation()` rend la matrice de `Ball` par rapport à son parent : sa propre translation, `(0, 2, 0)`. `ComputeLocalToWorldTransform(time)` y ajoute les transformations de ses ancêtres : `Props` est déplacé de `(-2, 0, 0)`, `Ball` est donc en `(-2, 2, 0)` dans le monde. Rien n'a été écrit de plus sur `Ball`.",
        ),
        en=dict(
            **API["en"],
            card="`GetLocalTransformation()` returns the matrix of the {{or:prim}} relative to its parent, `ComputeLocalToWorldTransform(time)` the one that adds up its ancestors.",
            explanation="`GetLocalTransformation()` returns the matrix of `Ball` relative to its parent: its own translation, `(0, 2, 0)`. `ComputeLocalToWorldTransform(time)` adds the transforms of its ancestors: `Props` is moved by `(-2, 0, 0)`, so `Ball` is at `(-2, 2, 0)` in the world. Nothing more was written on `Ball`.",
        ),
    ),
    api_question(
        id="transforms-cumul",
        level=2,
        source="code",
        figure="localWorld",
        code=CUMUL,
        numeric=True,
        decoys=["0", "1", "2", "4", "5", "6"],
        truths=[
            'len(xform.GetOrderedXformOps()) == 0',
            'balle.HasAttribute("xformOp:translate") == True',
            'xform.GetLocalTransformation().ExtractTranslation() == (0, 0, 0)',
            'UsdGeom.Xformable(groupe).GetLocalTransformation().ExtractTranslation() == (2, 0, 0)',
        ],
        falsehoods=[
            'len(xform.GetOrderedXformOps()) == 1',
            'balle.HasAttribute("xformOp:translate") == False',
            'xform.GetLocalTransformation().ExtractTranslation() == (3, 0, 0)',
            'UsdGeom.Xformable(groupe).GetLocalTransformation().ExtractTranslation() == (3, 0, 0)',
        ],
        fr=dict(
            prompts=["Quel nombre ce script affiche-t-il ?", "Quelle est la position en X de `Ball` dans le monde à la fin de ce script ?"],
            reverse=API["fr"]["reverse"],
            card="La place dans le monde cumule les ops des ancêtres et ceux du {{or:prim}}, à condition que `xformOpOrder` les nomme.",
            explanation="`SetXformOpOrder([])` vide la liste de `Ball` : son `xformOp:translate` reste écrit, mais il n'est plus appliqué. La transformation locale de `Ball` ne déplace donc rien. Ses ancêtres, eux, gardent leurs ops : `Set` déplace de 1 et `Props` de 2. `Ball` est à 1 + 2 = 3 en X dans le monde.",
        ),
        en=dict(
            prompts=["What number does this script print?", "What is the X position of `Ball` in the world at the end of this script?"],
            reverse=API["en"]["reverse"],
            card="The place in the world adds up the ops of the ancestors and those of the {{or:prim}}, provided `xformOpOrder` names them.",
            explanation="`SetXformOpOrder([])` empties the list of `Ball`: its `xformOp:translate` stays written, but it is no longer applied. So the local transform of `Ball` moves nothing. Its ancestors keep their ops: `Set` moves by 1 and `Props` by 2. `Ball` is at 1 + 2 = 3 along X in the world.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="transforms-op-ignore",
        level=3,
        source="practice",
        figure="opOrder",
        code=OP_IGNORE.replace("  # 2", ""),
        checks=['len(xform.GetOrderedXformOps()) == 2', 'echelle.Get() == (2, 2, 2)', 'poteau.HasAttribute("xformOp:scale")'],
        explanation_code=OP_IGNORE,
        fr=statements(
            context="Le graphiste a changé l'ordre des ops de `Pole`, puis écrit une échelle. `Pole` ne change pas de taille.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi `Pole` ne change pas de taille. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "L'échelle est bien écrite sur le prim.",
                "L'échelle est sans effet car la liste ne la nomme plus.",
                "SetXformOpOrder a réécrit la liste sans l'op de l'échelle.",
                "Il fallait passer les trois ops à SetXformOpOrder pour voir l'échelle.",
            ],
            falsehoods=[
                "Un Cylinder ne peut pas porter d'échelle.",
                "La valeur de l'échelle a été refusée par le Set.",
                "SetXformOpOrder a effacé l'attribut de l'échelle du prim.",
                "L'échelle est sans effet car elle attend une valeur en float.",
                "Il fallait appeler AddScaleOp avant AddTranslateOp pour voir l'échelle.",
                "L'échelle s'applique dès que la rotation reçoit une valeur à son tour.",
                "Une échelle écrite après SetXformOpOrder rejoint la liste au prochain export.",
            ],
            card="`SetXformOpOrder` réécrit toute la liste. Un op qu'on ne lui passe pas reste écrit sur le {{or:prim}}, mais n'est plus appliqué.",
            explanation="`AddScaleOp()` avait inscrit l'échelle dans `xformOpOrder`. `SetXformOpOrder([rotation, translation])` réécrit ensuite toute la liste, sans elle. `echelle.Set((2, 2, 2))` écrit bien la {{rose:valeur}} sur le {{or:prim}}, mais un op absent de la liste n'est pas appliqué. Il fallait passer les trois ops : `SetXformOpOrder([rotation, translation, echelle])`.",
        ),
        en=statements(
            context="The artist changed the order of the ops of `Pole`, then wrote a scale. `Pole` does not change size.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why `Pole` does not change size. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The scale is indeed written on the prim.",
                "The scale has no effect because the list no longer names it.",
                "SetXformOpOrder rewrote the list without the scale op.",
                "SetXformOpOrder needed the three ops for the scale to show.",
            ],
            falsehoods=[
                "A Cylinder prim cannot hold a scale op.",
                "The value of the scale was refused by the Set.",
                "SetXformOpOrder erased the scale attribute from the prim.",
                "The scale has no effect because it expects a float value.",
                "AddScaleOp had to be called before AddTranslateOp for the scale to show.",
                "The scale applies as soon as the rotation gets a value in its turn.",
                "A scale written after SetXformOpOrder joins the list at the next export.",
            ],
            card="`SetXformOpOrder` rewrites the whole list. An op not passed to it stays written on the {{or:prim}}, but is no longer applied.",
            explanation="`AddScaleOp()` had recorded the scale in `xformOpOrder`. `SetXformOpOrder([rotation, translation])` then rewrites the whole list, without it. `echelle.Set((2, 2, 2))` does write the {{rose:value}} on the {{or:prim}}, but an op missing from the list is not applied. The three ops had to be passed: `SetXformOpOrder([rotation, translation, echelle])`.",
        ),
    ),
    question(
        id="transforms-ne-suit-pas",
        level=3,
        source="practice",
        figure="localWorld",
        code=NE_SUIT_PAS.replace("  # (0, 0, 0)", ""),
        checks=['monde.ExtractTranslation() == (0, 0, 0)', 'poteau.GetParent().GetPath() == "/Set"', 'UsdGeom.Xformable(balle).ComputeLocalToWorldTransform(temps).ExtractTranslation() == (-2, 0, 0)'],
        explanation_code=NE_SUIT_PAS,
        fr=statements(
            context="Le graphiste déplace `Props` pour décaler le décor. `Pole` ne bouge pas.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi `Pole` ne bouge pas. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Ball suit Props car Props est son parent.",
                "Pole reste en place car Props n'est pas son ancêtre.",
                "Un op écrit sur Set déplacerait Pole avec le reste du décor.",
                "La place de Pole dans le monde cumule ses ops et ceux de Set.",
            ],
            falsehoods=[
                "Pole reste en place car un Cylinder ignore les ops.",
                "Ball reste en place car le fichier n'écrit rien sur elle.",
                "Pole suit Props dès que son path rejoint `xformOpOrder`.",
                "La place de Pole dans le monde dépend des ops de ses frères.",
                "Pole reste en place car ComputeLocalToWorldTransform ignore les ancêtres.",
                "Un op écrit sur Props déplace les prims définis après lui dans le fichier.",
            ],
            card="Un {{or:prim}} suit les transformations de ses ancêtres, pas celles de ses frères. Pour tout déplacer, l'op s'écrit sur l'ancêtre commun.",
            explanation="La place d'un {{or:prim}} dans le monde cumule sa transformation locale et celles de ses ancêtres. `Pole` est un enfant de `Set` : `Props` est son frère, pas son ancêtre, et son op ne le concerne pas. `Ball`, enfant de `Props`, a bien suivi. Pour déplacer tout le décor, l'op s'écrit sur `Set`, l'ancêtre commun.",
        ),
        en=statements(
            context="The artist moves `Props` to shift the set. `Pole` does not move.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why `Pole` does not move. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Ball follows Props because Props is its parent.",
                "Pole stays in place because Props is not its ancestor.",
                "An op written on Set would move Pole with the rest of the set.",
                "The place of Pole in the world adds up its ops and those of Set.",
            ],
            falsehoods=[
                "Pole stays in place because a Cylinder ignores ops.",
                "Ball stays in place because the file writes nothing on it.",
                "Pole follows Props as soon as its path joins `xformOpOrder`.",
                "The place of Pole in the world depends on the ops of its siblings.",
                "Pole stays in place because ComputeLocalToWorldTransform skips the ancestors.",
                "An op written on Props moves the prims defined after it in the file.",
            ],
            card="A {{or:prim}} follows the transforms of its ancestors, not those of its siblings. To move everything, write the op on the common ancestor.",
            explanation="The place of a {{or:prim}} in the world adds up its local transform and those of its ancestors. `Pole` is a child of `Set`: `Props` is its sibling, not its ancestor, and its op does not concern it. `Ball`, a child of `Props`, did follow. To move the whole set, the op is written on `Set`, the common ancestor.",
        ),
    ),
]
