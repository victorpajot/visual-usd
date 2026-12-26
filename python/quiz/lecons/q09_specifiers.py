"""Quiz de la leçon 9, « def, over, class ».

Niveau 1 : reconnaître les trois specifiers, un prim défini, une class.
Niveau 2 : prédire ce que rendent Traverse, IsDefined et IsAbstract pour un over seul, un def de sublayer, une class.
Niveau 3 : diagnostiquer un over qui vise un prim renommé, une class que la vue 3D ne dessine pas.
"""

from quiz.model import API, api_question, question, statements

LESSON = "specifiers"

OVER_SEUL = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
ball = stage.OverridePrim("/Set/Ball")
UsdGeom.Sphere(ball).CreateRadiusAttr(2.0)
print(len(list(stage.Traverse())), ball.IsDefined())
"""

DEF_DE_SUBLAYER = """
from pxr import Usd, UsdGeom

layout = Usd.Stage.CreateInMemory()
layout.DefinePrim("/Ball", "Sphere")

stage = Usd.Stage.CreateInMemory()
ball = stage.OverridePrim("/Ball")
UsdGeom.Sphere(ball).CreateRadiusAttr(3.0)
root_layer = stage.GetRootLayer()
root_layer.subLayerPaths.append(layout.GetRootLayer().identifier)
print(ball.IsDefined(), ball.GetTypeName(), ball.GetAttribute("radius").Get())
"""

CLASS_ET_PARCOURS = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
class_prop = stage.CreateClassPrim("/_class_Prop")
handle = stage.DefinePrim("/_class_Prop/Handle", "Cube")
print(len(list(stage.Traverse())), class_prop.IsDefined(), class_prop.IsAbstract())
"""

OVER_ORPHELIN = """
from pxr import Usd, UsdGeom

anim = Usd.Stage.CreateInMemory()
UsdGeom.Xformable(anim.OverridePrim("/Set/Ball")).AddTranslateOp().Set((3, 0, 0))

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
sphere = stage.DefinePrim("/Set/Sphere1", "Sphere")
stage.GetRootLayer().subLayerPaths.append(anim.GetRootLayer().identifier)
old_ball = stage.GetPrimAtPath("/Set/Ball")
print(old_ball.IsValid(), old_ball.IsDefined())  # True False
"""

CLASS_NON_DESSINEE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
class_prop = stage.CreateClassPrim("/_class_Prop")
UsdGeom.Gprim(class_prop).CreateDisplayColorAttr([(1, 1, 0)])
print(class_prop.IsDefined(), class_prop.IsAbstract(), len(list(stage.Traverse())))  # True True 0
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="specifiers-trois",
        level=1,
        source="concept",
        figure="threeSpecifiers",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les specifiers est vraie ?", "Une seule de ces phrases décrit correctement un specifier. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les specifiers est fausse ?",
            truths=[
                "Un def définit le prim dans son layer.",
                "Le specifier est le premier mot d'un prim spec.",
                "Un over porte des opinions sur un prim défini ailleurs.",
                "Une class définit un prim modèle que la vue 3D ne dessine pas.",
            ],
            falsehoods=[
                "Un over définit un nouveau prim.",
                "Le specifier est le type du prim écrit dans le layer.",
                "Un def efface les prim specs que les autres layers écrivent.",
                "Une class est un prim dont le type porte le nom d'un schéma.",
                "Un over donne au prim le type du schéma que son layer préfère pour lui.",
                "Le specifier est une métadonnée du layer rangée en tête du fichier.",
            ],
            card="Chaque prim spec commence par un specifier : `def` définit le {{or:prim}}, `over` le modifie, `class` en fait un modèle.",
            explanation="Le specifier est le premier mot d'un prim spec. `def` définit le {{or:prim}}. `over` ne le définit pas : il porte des opinions sur un prim qu'un autre {{ciel:layer}} définit. `class` définit un prim modèle, qui reste hors de la scène dessinée. Le {{violet:type}}, lui, s'écrit après le specifier : `def Cube \"Crate\"`.",
        ),
        en=statements(
            prompts=["Which of these statements about specifiers is true?", "Only one of these sentences describes a specifier correctly. Which one?"],
            reverse="Which of these statements about specifiers is false?",
            truths=[
                "A def defines the prim in its layer.",
                "The specifier is the first word of a prim spec.",
                "An over holds opinions about a prim defined elsewhere.",
                "A class defines a template prim that the 3D view does not draw.",
            ],
            falsehoods=[
                "An over defines a brand new prim.",
                "The specifier is the type of the prim written in the layer.",
                "A def erases the prim specs that the other layers write.",
                "A class is a prim whose type carries the name of a schema.",
                "An over gives the prim the type of the schema its layer prefers for it.",
                "The specifier is a metadata of the layer stored at the top of the file.",
            ],
            card="Every prim spec starts with a specifier: `def` defines the {{or:prim}}, `over` modifies it, `class` makes it a template.",
            explanation="The specifier is the first word of a prim spec. `def` defines the {{or:prim}}. `over` does not define it: it holds opinions about a prim another {{ciel:layer}} defines. `class` defines a template prim, which stays out of the drawn scene. The {{violet:type}} is written after the specifier: `def Cube \"Crate\"`.",
        ),
    ),
    question(
        id="specifiers-defini",
        level=1,
        source="concept",
        figure="overAlone",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un prim défini est vraie ?", "Une seule de ces phrases décrit correctement ce qui définit un prim. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un prim défini est fausse ?",
            truths=[
                "Un def dans un layer suffit à définir le prim.",
                "Le parcours du stage saute un prim fait d'over sans def.",
                "Le stage lit les opinions d'un prim même s'il n'est pas défini.",
                "Un over d'un layer plus fort ne retire pas le def d'un layer plus faible.",
            ],
            falsehoods=[
                "Un over suffit à lui seul à définir le prim.",
                "Un prim est défini quand le root layer écrit un def pour lui.",
                "Le stage ignore les opinions d'un prim qui n'est pas défini.",
                "Le parcours du stage rend un prim fait d'over avec un type vide.",
                "Un over d'un layer plus fort transforme en over le def d'un layer plus faible.",
                "Un prim fait d'over est défini dès que deux layers du layer stack parlent de lui.",
            ],
            card="Un {{or:prim}} est défini dès qu'un {{ciel:layer}} du layer stack écrit `def`. Fait seulement d'`over`, il reste hors de la scène.",
            explanation="Il suffit d'un `def`, dans n'importe quel {{ciel:layer}} du layer stack, pour que le {{or:prim}} soit défini : les `over` des autres layers s'ajoutent à lui sans rien lui retirer. Sans aucun `def`, le {{turquoise:stage}} connaît le prim et lit ses opinions, mais `Traverse()` ne le rend pas et rien ne se dessine.",
        ),
        en=statements(
            prompts=["Which of these statements about a defined prim is true?", "Only one of these sentences describes what defines a prim correctly. Which one?"],
            reverse="Which of these statements about a defined prim is false?",
            truths=[
                "A def in one layer is enough to define the prim.",
                "The traversal of the stage skips a prim made of overs with no def.",
                "The stage reads the opinions of a prim even if it is not defined.",
                "An over of a stronger layer does not remove the def of a weaker layer.",
            ],
            falsehoods=[
                "An over alone is enough to define the prim.",
                "A prim is defined when the root layer writes a def for it.",
                "The stage ignores the opinions of a prim that is not defined.",
                "The traversal of the stage returns a prim made of overs with an empty type.",
                "An over of a stronger layer turns the def of a weaker layer into an over.",
                "A prim made of overs is defined as soon as two layers of the layer stack talk about it.",
            ],
            card="A {{or:prim}} is defined as soon as one {{ciel:layer}} of the layer stack writes `def`. Made only of `over`s, it stays out of the scene.",
            explanation="A single `def`, in any {{ciel:layer}} of the layer stack, is enough for the {{or:prim}} to be defined: the `over`s of the other layers are added to it and remove nothing. With no `def` at all, the {{turquoise:stage}} knows the prim and reads its opinions, but `Traverse()` does not return it and nothing is drawn.",
        ),
    ),
    question(
        id="specifiers-class",
        level=1,
        source="concept",
        figure="classPrim",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur une class est vraie ?", "Une seule de ces phrases décrit correctement une class. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur une class est fausse ?",
            truths=[
                "Une class est un prim défini mais abstrait.",
                "Le parcours du stage saute une class et ses descendants.",
                "Une class peut porter des opinions comme un autre prim.",
                "D'autres prims peuvent hériter des opinions écrites dans une class.",
            ],
            falsehoods=[
                "Une class est un over privé de son type.",
                "Le parcours du stage rend une class avant les autres prims.",
                "Une class est dessinée dès qu'elle porte une couleur.",
                "Une class est un schéma que le layer ajoute à ceux de USD.",
                "Une class reste hors du stage tant qu'un autre layer ne la définit pas.",
                "Les opinions d'une class s'appliquent aux prims placés sous le même parent.",
            ],
            card="Une `class` est un {{or:prim}} modèle : définie, mais abstraite. `Traverse()` la saute et rien ne la dessine.",
            explanation="Une `class` est un {{or:prim}} défini, que le {{turquoise:stage}} tient pour abstrait : `IsAbstract()` rend `True`, `Traverse()` la saute avec ses descendants, la vue 3D ne la dessine pas. Elle porte des opinions comme un autre prim. Ces opinions ne touchent personne tant qu'aucun prim n'en hérite.",
        ),
        en=statements(
            prompts=["Which of these statements about a class is true?", "Only one of these sentences describes a class correctly. Which one?"],
            reverse="Which of these statements about a class is false?",
            truths=[
                "A class is a prim that is defined but abstract.",
                "The traversal of the stage skips a class and its descendants.",
                "A class can hold opinions like another prim.",
                "Other prims can inherit the opinions written in a class.",
            ],
            falsehoods=[
                "A class is an over that has lost its type.",
                "The traversal of the stage returns a class before the other prims.",
                "A class is drawn as soon as it holds a colour.",
                "A class is a schema that the layer adds to those of USD.",
                "A class stays out of the stage until another layer defines it.",
                "The opinions of a class apply to the prims placed under the same parent.",
            ],
            card="A `class` is a template {{or:prim}}: defined, but abstract. `Traverse()` skips it and nothing draws it.",
            explanation="A `class` is a defined {{or:prim}} that the {{turquoise:stage}} treats as abstract: `IsAbstract()` returns `True`, `Traverse()` skips it with its descendants, the 3D view does not draw it. It holds opinions like another prim. Those opinions touch nobody as long as no prim inherits them.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="specifiers-over-seul",
        level=2,
        source="practice",
        figure="overAlone",
        code=OVER_SEUL,
        decoys=["2 False", "2 True", "1 True", "0 False", "0 True", "3 False", "3 True"],
        truths=[
            'ball.IsValid() == True',
            'ball.GetTypeName() == ""',
            'ball.GetAttribute("radius").Get() == 2.0',
            'len(list(stage.TraverseAll())) == 2',
        ],
        falsehoods=[
            'ball.IsValid() == False',
            'ball.GetTypeName() == "Sphere"',
            'ball.GetAttribute("radius").Get() == 1.0',
            'len(list(stage.TraverseAll())) == 1',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Traverse()` ne rend-il pas `/Set/Ball` ?",
                "Le layer écrit un over pour lui et pas de def.",
                [
                    "Son parent Set est un Xform.",
                    "Un prim sans type est sauté par le parcours.",
                    "Le parcours s'arrête au premier prim du stage.",
                    "Un rayon écrit avant le type retire le prim du parcours.",
                    "Le stage en mémoire ne garde pas les prims créés par OverridePrim.",
                ],
            ),
            card="Un `over` ne définit pas le {{or:prim}} : `Traverse()` ne le rend pas, même s'il porte des opinions.",
            explanation="`OverridePrim` écrit `over \"Ball\"` : un prim spec sans `def`. Le {{turquoise:stage}} connaît le {{or:prim}} et lit son rayon, mais il n'est pas défini : `IsDefined()` rend `False`, et `Traverse()` ne rend que `/Set`. `TraverseAll()`, lui, rend aussi les prims non définis.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Traverse()` not return `/Set/Ball`?",
                "The layer writes an over for it and no def.",
                [
                    "Its parent Set is an Xform.",
                    "A prim with no type is skipped by the traversal.",
                    "The traversal stops at the first prim of the stage.",
                    "A radius written before the type hides the prim.",
                    "The stage in memory does not keep the prims created by OverridePrim.",
                ],
            ),
            card="An `over` does not define the {{or:prim}}: `Traverse()` does not return it, even if it holds opinions.",
            explanation="`OverridePrim` writes `over \"Ball\"`: a prim spec with no `def`. The {{turquoise:stage}} knows the {{or:prim}} and reads its radius, but it is not defined: `IsDefined()` returns `False`, and `Traverse()` only returns `/Set`. `TraverseAll()` also returns the prims that are not defined.",
        ),
    ),
    api_question(
        id="specifiers-def-de-sublayer",
        level=2,
        source="practice",
        figure="defAndOver",
        code=DEF_DE_SUBLAYER,
        decoys=["False Sphere 3.0", "True Sphere 1.0", "False Sphere 1.0", "True Sphere None", "False  3.0", "True  3.0", "False  None"],
        truths=[
            'str(ball.GetSpecifier()) == "Sdf.SpecifierDef"',
            'str(ball.GetPrimStack()[0].specifier) == "Sdf.SpecifierOver"',
            'len(ball.GetPrimStack()) == 2',
            'len(list(stage.Traverse())) == 1',
        ],
        falsehoods=[
            'str(ball.GetSpecifier()) == "Sdf.SpecifierOver"',
            'str(ball.GetPrimStack()[0].specifier) == "Sdf.SpecifierDef"',
            'len(ball.GetPrimStack()) == 1',
            'len(list(stage.Traverse())) == 0',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le prim est-il défini alors que le root layer écrit un `over` ?",
                "Un layer plus faible du layer stack écrit un def pour ce prim.",
                [
                    "Un over écrit dans le root layer vaut un def.",
                    "Le rayon écrit dans le root layer définit le prim.",
                    "OverridePrim écrit un def quand le prim manque.",
                    "Le sublayer est plus fort que le root layer pour le specifier.",
                    "Le stage transforme un over en def dès qu'il porte un attribut.",
                ],
            ),
            card="Un `def` définit le {{or:prim}} quel que soit son {{ciel:layer}}. Un `over` plus fort ajoute ses opinions sans retirer ce `def`.",
            explanation="Le root layer écrit un `over` avec un rayon, le sublayer un `def Sphere`. Le {{or:prim}} du stage réunit les deux : il est défini, de {{violet:type}} Sphere, grâce au sublayer, et son rayon vaut `3.0`, l'opinion du root layer. Pour le specifier, un `def` passe avant un `over`, même écrit dans un layer plus faible.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is the prim defined when the root layer writes an `over`?",
                "A weaker layer of the layer stack writes a def for this prim.",
                [
                    "An over written in the root layer counts as a def.",
                    "The radius written in the root layer defines the prim.",
                    "OverridePrim writes a def when the prim is missing.",
                    "The sublayer is stronger than the root layer for the specifier.",
                    "The stage turns an over that holds an attribute into a def.",
                ],
            ),
            card="A `def` defines the {{or:prim}} whatever its {{ciel:layer}}. A stronger `over` adds its opinions without removing that `def`.",
            explanation="The root layer writes an `over` with a radius, the sublayer a `def Sphere`. The {{or:prim}} of the stage gathers both: it is defined, of {{violet:type}} Sphere, thanks to the sublayer, and its radius is `3.0`, the opinion of the root layer. For the specifier, a `def` comes before an `over`, even written in a weaker layer.",
        ),
    ),
    api_question(
        id="specifiers-class-et-parcours",
        level=2,
        source="practice",
        figure="classPrim",
        code=CLASS_ET_PARCOURS,
        decoys=["2 True True", "3 True True", "0 True True", "4 True True", "1 False True", "1 True False", "2 False True"],
        truths=[
            'handle.IsAbstract() == True',
            'str(class_prop.GetSpecifier()) == "Sdf.SpecifierClass"',
            'len(list(stage.TraverseAll())) == 3',
            'class_prop.GetTypeName() == ""',
        ],
        falsehoods=[
            'handle.IsAbstract() == False',
            'str(class_prop.GetSpecifier()) == "Sdf.SpecifierDef"',
            'len(list(stage.TraverseAll())) == 1',
            'class_prop.GetTypeName() == "Xform"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Traverse()` ne compte-t-il qu'un prim ?",
                "Il saute la class et le prim placé sous elle.",
                [
                    "Le parcours s'arrête au premier Xform qu'il croise.",
                    "Une class n'est pas définie sur le stage.",
                    "Le Cube placé sous la class n'a pas été créé.",
                    "Un prim sans type et ses enfants sont hors du parcours.",
                    "Le parcours ne rend que les prims placés directement sous le root.",
                ],
            ),
            card="`Traverse()` saute les prims abstraits : une `class` et ses descendants, même écrits avec `def`.",
            explanation="Le {{turquoise:stage}} porte trois prims : `/Set`, la class `/_class_Prop` et son enfant `Handle`. La class est définie, mais abstraite, et son enfant l'est avec elle : `Traverse()` ne rend que `/Set`. `TraverseAll()` rend les trois.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Traverse()` count a single prim?",
                "It skips the class and the prim placed under it.",
                [
                    "The traversal stops at the first Xform it meets.",
                    "A class is not defined on the stage.",
                    "The Cube placed under the class was not created.",
                    "A prim with no type and its children are out of the traversal.",
                    "The traversal returns the prims placed directly under the root.",
                ],
            ),
            card="`Traverse()` skips abstract prims: a `class` and its descendants, even written with `def`.",
            explanation="The {{turquoise:stage}} holds three prims: `/Set`, the class `/_class_Prop` and its child `Handle`. The class is defined, but abstract, and so is its child: `Traverse()` only returns `/Set`. `TraverseAll()` returns the three.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="specifiers-over-orphelin",
        level=3,
        source="practice",
        figure="overAlone",
        code=OVER_ORPHELIN.replace("  # True False", ""),
        checks=['old_ball.IsValid()', 'not old_ball.IsDefined()', 'not sphere.GetAttribute("xformOp:translate").HasAuthoredValue()'],
        explanation_code=OVER_ORPHELIN,
        fr=statements(
            context="Le layout a renommé `Ball` en `Sphere1`. Le layer d'animation parle encore de `Ball`. Dans le plan, la sphère ne bouge plus et aucune erreur ne s'affiche.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi la sphère ne bouge plus. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Sphere1 ne reçoit pas l'opinion écrite pour Ball.",
                "Le prim Ball existe sur le stage mais il n'est pas défini.",
                "L'over du layer d'animation ne suit pas le renommage du prim.",
                "L'over du layer d'animation vise un path que les layers ne définissent plus.",
            ],
            falsehoods=[
                "Le layer d'animation n'est pas lu par le stage.",
                "L'opinion du layer d'animation se reporte sur Sphere1.",
                "Un over crée le prim Ball dans la scène avec un type vide.",
                "Le root layer retire les over de ses sublayers à l'ouverture.",
                "Le stage refuse de composer un layer dont un over vise un prim privé de son def.",
                "L'over du layer d'animation devient un def quand le prim qu'il vise vient à manquer.",
            ],
            card="Un `over` vise un path. Si plus aucun {{ciel:layer}} ne définit ce path, le prim reste hors de la scène, sans erreur.",
            explanation="L'`over` du {{ciel:layer}} d'animation vise `/Set/Ball`. Depuis le renommage, aucun layer ne définit ce path : le {{turquoise:stage}} connaît encore `Ball`, mais il n'est pas défini, donc ni parcouru ni dessiné. `Sphere1` est un autre path : il ne reçoit rien. USD ne signale pas d'erreur : un `over` sans `def` est une situation permise.",
        ),
        en=statements(
            context="Layout renamed `Ball` to `Sphere1`. The animation layer still talks about `Ball`. In the shot, the sphere no longer moves and no error shows.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the sphere no longer moves. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Sphere1 does not get the opinion written for Ball.",
                "The prim Ball exists on the stage but it is not defined.",
                "The over of the animation layer does not follow the renaming of the prim.",
                "The over of the animation layer targets a path that the layers no longer define.",
            ],
            falsehoods=[
                "The animation layer was not read by the stage.",
                "The opinion of the animation layer is carried over to Sphere1.",
                "An over creates the prim Ball in the scene with an empty type.",
                "The root layer removes the overs of its sublayers on opening.",
                "The stage refuses to compose a layer in which an over targets a prim with no def.",
                "The over of the animation layer becomes a def when the prim it targets is missing.",
            ],
            card="An `over` targets a path. If no {{ciel:layer}} defines that path any more, the prim stays out of the scene, with no error.",
            explanation="The `over` of the animation {{ciel:layer}} targets `/Set/Ball`. Since the renaming, no layer defines that path: the {{turquoise:stage}} still knows `Ball`, but it is not defined, so neither traversed nor drawn. `Sphere1` is another path: it gets nothing. USD reports no error: an `over` with no `def` is an allowed situation.",
        ),
    ),
    question(
        id="specifiers-class-non-dessinee",
        level=3,
        source="practice",
        figure="classPrim",
        code=CLASS_NON_DESSINEE.replace("  # True True 0", ""),
        checks=['class_prop.IsDefined()', 'class_prop.IsAbstract()', 'len(list(stage.Traverse())) == 0'],
        explanation_code=CLASS_NON_DESSINEE,
        fr=statements(
            context="Le graphiste crée `_class_Prop` avec une couleur. `IsDefined()` rend `True`, mais la vue 3D reste vide et le parcours du stage ne rend rien.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi le parcours ne rend rien. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "La couleur est bien écrite dans le layer.",
                "Une class est abstraite et le parcours la saute.",
                "Une class sert de modèle et ne fait pas partie de la scène dessinée.",
                "Remplacer class par def dans le fichier ferait entrer le prim dans le parcours.",
            ],
            falsehoods=[
                "La class n'a pas été écrite dans le layer.",
                "Une class ne peut pas porter d'attribut de couleur.",
                "IsDefined rend True par erreur pour un prim de specifier class.",
                "Le parcours saute ce prim parce que le layer ne lui donne pas de type.",
                "Une class entre dans le parcours du stage dès qu'un autre layer lui ajoute un over.",
                "La vue 3D dessinerait cette class si sa couleur était écrite avant son specifier.",
            ],
            card="Une `class` est définie, mais abstraite : `Traverse()` la saute et la vue 3D ne la dessine pas, quelles que soient ses opinions.",
            explanation="`CreateClassPrim` écrit `class \"_class_Prop\"`, et la couleur est bien dans le {{ciel:layer}}. Mais une class est abstraite : `IsAbstract()` rend `True`, `Traverse()` la saute, rien ne se dessine. Ce n'est pas une question de {{violet:type}} : un `def` sans type est parcouru. Une class attend qu'un autre {{or:prim}} hérite de ses opinions.",
        ),
        en=statements(
            context="The artist creates `_class_Prop` with a colour. `IsDefined()` returns `True`, but the 3D view stays empty and the traversal of the stage returns nothing.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the traversal returns nothing. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The colour is indeed written in the layer.",
                "A class is abstract and the traversal skips it.",
                "A class serves as a template and is not part of the drawn scene.",
                "Replacing class with def in the file would bring the prim into the traversal.",
            ],
            falsehoods=[
                "The class was not written in the layer.",
                "A class cannot hold a colour attribute at all.",
                "IsDefined returns True by mistake for a prim of specifier class.",
                "The traversal skips this prim because the layer gives it no type.",
                "A class enters the traversal of the stage as soon as another layer adds an over to it.",
                "The 3D view would draw this class if its colour were written before its specifier.",
            ],
            card="A `class` is defined, but abstract: `Traverse()` skips it and the 3D view does not draw it, whatever its opinions.",
            explanation="`CreateClassPrim` writes `class \"_class_Prop\"`, and the colour is in the {{ciel:layer}}. But a class is abstract: `IsAbstract()` returns `True`, `Traverse()` skips it, nothing is drawn. It is not a matter of {{violet:type}}: a `def` with no type is traversed. A class waits for another {{or:prim}} to inherit its opinions.",
        ),
    ),
]
