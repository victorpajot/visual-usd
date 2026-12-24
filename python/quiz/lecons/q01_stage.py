"""Quiz de la leçon 1, « Le stage et ses prims ».

Niveau 1 : reconnaître ce que sont un stage, un prim, un path, un type.
Niveau 2 : prédire ce qu'affiche un script (DefinePrim, Traverse, GetPath, GetTypeName).
Niveau 3 : diagnostiquer un arbre qui n'est pas celui qu'on attendait.
"""

from quiz.model import API, api_question, question, statements

LESSON = "stage"

ORDRE = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
stage.DefinePrim("/Pylon", "Cone")
stage.DefinePrim("/Set/Crate", "Cube")
stage.DefinePrim("/Set/Ball", "Sphere")
prims = list(stage.Traverse())
print([prim.GetTypeName() for prim in prims])
"""

ENFANT = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
parent = stage.DefinePrim("/Shot", "Xform")
enfant = stage.DefinePrim(f"{parent.GetPath()}/Ball", "Sphere")
print(enfant.GetPath(), enfant.GetTypeName())
"""

DEUX_FOIS = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
stage.DefinePrim("/Set/Ball", "Sphere")
stage.DefinePrim("/Set/Crate", "Cube")
stage.DefinePrim("/Set/Ball", "Sphere")
prims = list(stage.Traverse())
print(len(prims))
"""

DERNIER = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
stage.DefinePrim("/Ball", "Sphere")
stage.DefinePrim("/Set/Crate", "Cube")
prims = list(stage.Traverse())
print(prims[-1].GetPath())
"""

MEME_NOM = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
stage.DefinePrim("/Set/Ball", "Sphere")
stage.DefinePrim("/Ball", "Sphere")
prims = list(stage.Traverse())
print(len(prims))  # 3
"""

SOUS_LE_ROOT = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
stage.DefinePrim("/Ball", "Sphere")
paths = [str(prim.GetPath()) for prim in stage.Traverse()]
print(paths)  # ['/Set', '/Ball']
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="stage-scene",
        level=1,
        source="concept",
        figure="stageFromFiles",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le {{turquoise:stage}} est vraie ?", "Une seule de ces phrases décrit correctement un {{turquoise:stage}}. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le {{turquoise:stage}} est fausse ?",
            truths=[
                "Le viewport affiche le stage et non les fichiers eux-mêmes.",
                "Le stage est la scène que le logiciel tire des fichiers USD.",
                "Le moteur de rendu reçoit le stage que le logiciel a construit.",
                "Houdini et Maya tirent chacun leur stage des mêmes fichiers USD.",
            ],
            falsehoods=[
                "Un stage n'existe qu'une fois écrit dans un fichier.",
                "Chaque prim de la scène possède un stage qui lui est propre.",
                "Le stage est le format texte dans lequel USD écrit une scène.",
                "Le stage est la fenêtre de usdview qui affiche la scène en 3D.",
                "Le moteur de rendu lit les fichiers USD sans passer par un stage.",
                "Le stage est le fichier que le logiciel enregistre sur le disque.",
            ],
            why=(
                "Pourquoi le stage n'est-il pas un fichier ?",
                "Le logiciel le construit en lisant les fichiers.",
                [
                    "Le stage est un dossier qui regroupe des fichiers.",
                    "Le stage ne contient que les réglages du viewport.",
                    "Les fichiers USD ne sont lus qu'au moment du rendu.",
                    "Un fichier USD ne contient pas plus d'un prim.",
                    "Le stage est écrit sur le disque après le rendu.",
                ],
            ),
            card="Le {{turquoise:stage}} est la scène que le logiciel tire des {{ciel:fichiers USD}} : c'est lui que le viewport affiche.",
            explanation="Un {{ciel:fichier USD}} est ce qui est écrit sur le disque. Le {{turquoise:stage}} est ce que Houdini, Maya ou usdview en tirent quand ils l'ouvrent : la scène telle qu'ils la présentent. Le viewport affiche le stage, et le moteur de rendu le reçoit.",
        ),
        en=statements(
            prompts=["Which of these statements about the {{turquoise:stage}} is true?", "Only one of these sentences describes a {{turquoise:stage}} correctly. Which one?"],
            reverse="Which of these statements about the {{turquoise:stage}} is false?",
            truths=[
                "The viewport shows the stage and not the files themselves.",
                "The stage is the scene the application builds from USD files.",
                "The renderer receives the stage that the application has built.",
                "Houdini and Maya each build their stage from the same USD files.",
            ],
            falsehoods=[
                "A stage does not exist until it is written to a file.",
                "Each prim of the scene owns a stage that belongs to it alone.",
                "The stage is the text format in which USD writes out a scene.",
                "The stage is the usdview window that shows the scene in 3D.",
                "The renderer reads the USD files without ever going through a stage.",
                "The stage is the file that the application writes out to the disk.",
            ],
            why=(
                "Why is the stage not a file?",
                "The application builds it by reading the files.",
                [
                    "The stage is a folder that gathers several files.",
                    "The stage just holds the settings of the viewport.",
                    "USD files are not read until the time of rendering.",
                    "A USD file does not hold more than one prim.",
                    "The stage is written to disk after the render.",
                ],
            ),
            card="The {{turquoise:stage}} is the scene the application builds from {{ciel:USD files}}: it is what the viewport displays.",
            explanation="A {{ciel:USD file}} is what is written on disk. The {{turquoise:stage}} is what Houdini, Maya or usdview build from it when they open it: the scene as they present it. The viewport displays the stage, and the renderer receives it.",
        ),
    ),
    question(
        id="stage-arbre",
        level=1,
        source="concept",
        figure="primTree",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les {{or:prims}} est vraie ?", "Une seule de ces phrases décrit correctement les {{or:prims}} d'un stage. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les {{or:prims}} est fausse ?",
            truths=[
                "Les prims d'un stage sont rangés dans un arbre.",
                "L'arbre des prims s'affiche à gauche dans usdview.",
                "Les enfants s'affichent en retrait sous leur parent.",
                "Un prim peut contenir plusieurs prims qui sont ses enfants.",
            ],
            falsehoods=[
                "Un prim ne contient qu'un seul autre prim.",
                "Un prim a plusieurs parents dans un même stage.",
                "Les prims d'un stage forment une liste à un seul niveau.",
                "Les prims s'affichent par ordre alphabétique dans usdview.",
                "Le premier prim du stage est le seul à avoir des enfants.",
                "Un prim qui a des enfants ne s'affiche pas dans usdview.",
            ],
            card="Les {{or:prims}} d'un stage sont rangés en arbre : un prim peut en contenir d'autres, ses enfants.",
            explanation="Le {{turquoise:stage}} contient des {{or:prims}}, et un prim peut lui-même en contenir d'autres : ses enfants. L'ensemble forme un arbre, celui que usdview affiche à gauche de sa fenêtre, les enfants en retrait sous leur parent. Un prim n'a qu'un seul parent.",
        ),
        en=statements(
            prompts=["Which of these statements about {{or:prims}} is true?", "Only one of these sentences describes the {{or:prims}} of a stage correctly. Which one?"],
            reverse="Which of these statements about {{or:prims}} is false?",
            truths=[
                "The prims of a stage are arranged in a tree.",
                "The tree of prims is shown on the left in usdview.",
                "Children are shown indented under their parent.",
                "A prim can hold several prims which are its children.",
            ],
            falsehoods=[
                "A prim holds no more than one other prim.",
                "A prim has several parents on the same stage.",
                "The prims of a stage form a list with a single level.",
                "The prims are shown in alphabetical order in usdview.",
                "The first prim of the stage is the one that has children.",
                "A prim that has children is not shown in usdview.",
            ],
            card="The {{or:prims}} of a stage are arranged as a tree: a prim can hold other prims, its children.",
            explanation="The {{turquoise:stage}} holds {{or:prims}}, and a prim can itself hold other prims: its children. Together they form a tree, the one usdview shows on the left of its window, children indented under their parent. A prim has a single parent.",
        ),
    ),
    question(
        id="stage-path-type",
        level=1,
        source="concept",
        figure="pathAndType",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le {{vert:path}} et le {{violet:type}} d'un prim est vraie ?", "Une seule de ces phrases sur le {{vert:path}} et le {{violet:type}} est juste. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le {{vert:path}} et le {{violet:type}} d'un prim est fausse ?",
            truths=[
                "Le path est l'adresse du prim dans l'arbre du stage.",
                "Deux prims d'un même stage n'ont pas le même path.",
                "Le type d'un prim est le nom d'un schéma USD.",
                "Le type `Xform` correspond au node transform de Maya.",
            ],
            falsehoods=[
                "Le path est le nom du fichier où le prim est écrit.",
                "Deux prims de types différents peuvent avoir le même path.",
                "Le type d'un prim se lit à la fin de son path.",
                "Le type d'un prim est le nom du logiciel qui l'a créé.",
                "Le path d'un prim change avec son type.",
                "Le type `Xform` désigne une sphère dans le viewport.",
            ],
            why=(
                "Pourquoi deux prims d'un stage n'ont-ils pas le même path ?",
                "Un path désigne un seul emplacement dans l'arbre.",
                [
                    "Le path contient le type qui est propre au prim.",
                    "Le logiciel tire chaque path au hasard.",
                    "Le path est le numéro de ligne du prim dans le fichier.",
                    "Le stage renomme les prims pour les trier par nom.",
                    "Le path est tiré du nom du fichier du prim.",
                ],
            ),
            card="Chaque {{or:prim}} a un {{vert:path}}, son adresse dans l'arbre, et un {{violet:type}}, le nom d'un schéma USD.",
            explanation="Le {{vert:path}} est l'adresse du prim dans l'arbre du stage : aucun autre prim n'a la même. Le {{violet:type}} dit ce qu'est le prim, par le nom d'un schéma USD : `Xform` (le node transform de Maya), `Sphere`, `Mesh`. Ce sont deux informations séparées : le type ne figure pas dans le path.",
        ),
        en=statements(
            prompts=["Which of these statements about the {{vert:path}} and the {{violet:type}} of a prim is true?", "Only one of these sentences about the {{vert:path}} and the {{violet:type}} is right. Which one?"],
            reverse="Which of these statements about the {{vert:path}} and the {{violet:type}} of a prim is false?",
            truths=[
                "The path is the address of the prim in the stage tree.",
                "Two prims on the same stage do not have the same path.",
                "The type of a prim is the name of a USD schema.",
                "The `Xform` type matches the transform node of Maya.",
            ],
            falsehoods=[
                "The path is the name of the file the prim is written in.",
                "Two prims of different types can have the same path.",
                "The type of a prim is read at the end of its path.",
                "The type of a prim is the name of the software that made it.",
                "The path of a prim changes with its type.",
                "The `Xform` type stands for a sphere in the viewport.",
            ],
            why=(
                "Why do two prims on a stage not have the same path?",
                "A path points to a single place in the tree.",
                [
                    "The path holds the type which is unique to the prim.",
                    "The software draws each path at random.",
                    "The path is the line number of the prim in the file.",
                    "The stage renames the prims to sort them by name.",
                    "The path comes from the file name of the prim.",
                ],
            ),
            card="Every {{or:prim}} has a {{vert:path}}, its address in the tree, and a {{violet:type}}, the name of a USD schema.",
            explanation="The {{vert:path}} is the address of the prim in the stage tree: no other prim has the same one. The {{violet:type}} says what the prim is, by the name of a USD schema: `Xform` (the Maya transform node), `Sphere`, `Mesh`. They are two separate pieces of information: the type is not part of the path.",
        ),
    ),
    question(
        id="stage-api",
        level=1,
        source="code",
        figure="pathAndType",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur l'API Python est vraie ?", "Une seule de ces phrases associe le bon appel à ce qu'il fait. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur l'API Python est fausse ?",
            truths=[
                "Un stage vide se crée avec `Usd.Stage.CreateInMemory()`.",
                "Un prim se crée avec `stage.DefinePrim(path, type)`.",
                "Le path d'un prim se lit avec `prim.GetPath()`.",
                "Les prims d'un stage se parcourent avec `stage.Traverse()`.",
            ],
            falsehoods=[
                "Un stage vide se crée avec `Usd.Stage.DefinePrim()`.",
                "Un prim se crée avec `stage.CreateInMemory(path, type)`.",
                "Le type d'un prim se lit avec `prim.GetPath()`.",
                "Le path d'un prim se lit avec `prim.GetTypeName()`.",
                "Les prims d'un stage se parcourent avec `Usd.Stage.GetPath()`.",
                "Les prims d'un stage se parcourent avec `prim.GetTypeName()`.",
            ],
            card="`CreateInMemory()` rend un {{turquoise:stage}} vide, `DefinePrim(path, type)` y crée un {{or:prim}}, `Traverse()` les parcourt.",
            explanation="`Usd.Stage.CreateInMemory()` rend un {{turquoise:stage}} vide gardé en mémoire. `stage.DefinePrim(path, type)` y crée un {{or:prim}} et rend un objet `Usd.Prim`, que l'on interroge ensuite : `GetPath()` pour son {{vert:path}}, `GetTypeName()` pour son {{violet:type}}. `stage.Traverse()` donne les prims du stage un par un.",
        ),
        en=statements(
            prompts=["Which of these statements about the Python API is true?", "Only one of these sentences pairs a call with what it does. Which one?"],
            reverse="Which of these statements about the Python API is false?",
            truths=[
                "A new stage is created with `Usd.Stage.CreateInMemory()`.",
                "A prim is created with `stage.DefinePrim(path, type)`.",
                "The path of a prim is read with `prim.GetPath()`.",
                "The prims of a stage are walked with `stage.Traverse()`.",
            ],
            falsehoods=[
                "A new stage is created with `Usd.Stage.DefinePrim()`.",
                "A prim is created with `stage.CreateInMemory(path, type)`.",
                "The type of a prim is read with `prim.GetPath()`.",
                "The path of the prim is read with `prim.GetTypeName()`.",
                "The prims of a stage are walked with `Usd.Stage.GetPath()`.",
                "The prims of a stage are walked with `prim.GetTypeName()`.",
            ],
            card="`CreateInMemory()` returns an empty {{turquoise:stage}}, `DefinePrim(path, type)` creates a {{or:prim}} on it, `Traverse()` walks them.",
            explanation="`Usd.Stage.CreateInMemory()` returns an empty {{turquoise:stage}} kept in memory. `stage.DefinePrim(path, type)` creates a {{or:prim}} on it and returns a `Usd.Prim` object, which is queried afterwards: `GetPath()` for its {{vert:path}}, `GetTypeName()` for its {{violet:type}}. `stage.Traverse()` yields the prims of the stage one by one.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="stage-ordre",
        level=2,
        source="practice",
        figure="primTree",
        code=ORDRE,
        decoys=[
            "['Xform', 'Cone', 'Cube', 'Sphere']",
            "['Cone', 'Xform', 'Sphere', 'Cube']",
            "['Xform', 'Sphere', 'Cube', 'Cone']",
            "['Cube', 'Sphere', 'Xform', 'Cone']",
            "['Cone', 'Xform', 'Cube', 'Sphere']",
            "['Cone', 'Cube', 'Sphere', 'Xform']",
        ],
        truths=['prims[0].GetPath() == "/Set"', 'prims[1].GetTypeName() == "Cube"', 'prims[3].GetPath() == "/Pylon"', 'prims[2].GetPath() == "/Set/Ball"'],
        falsehoods=['prims[1].GetPath() == "/Pylon"', 'prims[0].GetTypeName() == "Cone"', 'prims[3].GetPath() == "/Set/Ball"', 'prims[2].GetPath() == "/Set"'],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Cone` sort-il en dernier ?",
                "Traverse visite Set et ses enfants avant Pylon.",
                [
                    "Traverse suit l'ordre alphabétique des types.",
                    "Traverse finit par les prims qui n'ont pas d'enfant.",
                    "Traverse visite le dernier prim défini à la fin.",
                    "Traverse visite les prims du root en dernier.",
                ],
            ),
            card="`Traverse()` visite un parent, puis tous ses enfants, avant de passer au {{or:prim}} suivant.",
            explanation="`stage.Traverse()` donne les {{or:prims}} un par un : un parent avant ses enfants, et les enfants dans l'ordre où ils ont été définis. `/Set` passe donc en premier, suivi de `Crate` puis de `Ball`. `/Pylon`, défini en deuxième, n'arrive qu'une fois `/Set` et tous ses enfants visités.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Cone` come out last?",
                "Traverse visits Set and its children before Pylon.",
                [
                    "Traverse follows the alphabetical order of types.",
                    "Traverse ends with the prims that have no children.",
                    "Traverse visits the last prim defined at the end.",
                    "Traverse visits the prims of the root last.",
                ],
            ),
            card="`Traverse()` visits a parent, then all of its children, before moving on to the next {{or:prim}}.",
            explanation="`stage.Traverse()` yields the {{or:prims}} one by one: a parent before its children, and children in the order they were defined. So `/Set` comes first, followed by `Crate` then `Ball`. `/Pylon`, defined second, only comes once `/Set` and all of its children have been visited.",
        ),
    ),
    api_question(
        id="stage-enfant",
        level=2,
        source="practice",
        figure="pathAndType",
        code=ENFANT,
        decoys=["/Ball Sphere", "Shot/Ball Sphere", "/Shot/Ball Xform", "/Shot.Ball Sphere", "/Shot/Ball/Sphere", "/Xform/Ball Sphere", "/Shot/Sphere Ball"],
        truths=['enfant.GetPath() == "/Shot/Ball"', 'parent.GetPath() == "/Shot"', 'enfant.GetTypeName() == "Sphere"', 'parent.GetTypeName() == "Xform"'],
        falsehoods=['enfant.GetPath() == "/Ball"', 'enfant.GetTypeName() == "Xform"', 'parent.GetPath() == "/Shot/Ball"', 'parent.GetTypeName() == "Sphere"'],
        fr=dict(
            **API["fr"],
            card="Le {{vert:path}} d'un enfant est le path de son parent, une barre oblique, puis son nom.",
            explanation="Le {{vert:path}} d'un prim est le path de son parent, une barre oblique, puis son nom. `parent.GetPath()` rend `/Shot` : le script définit donc le prim `/Shot/Ball`. Le {{violet:type}} est une information à part, passée en second à `DefinePrim` : il ne figure pas dans le path.",
        ),
        en=dict(
            **API["en"],
            card="The {{vert:path}} of a child is the path of its parent, a slash, then its name.",
            explanation="The {{vert:path}} of a prim is the path of its parent, a slash, then its name. `parent.GetPath()` returns `/Shot`: so the script defines the prim `/Shot/Ball`. The {{violet:type}} is a separate piece of information, passed second to `DefinePrim`: it is not part of the path.",
        ),
    ),
    api_question(
        id="stage-deux-fois",
        level=2,
        source="practice",
        figure="pathAndType",
        code=DEUX_FOIS,
        numeric=True,
        decoys=["0", "1", "2", "4", "5", "6"],
        truths=['prims[1].GetPath() == "/Set/Ball"', 'prims[2].GetTypeName() == "Cube"', 'prims[0].GetTypeName() == "Xform"', 'prims[2].GetPath() == "/Set/Crate"'],
        falsehoods=['prims[2].GetPath() == "/Set/Ball"', 'prims[1].GetTypeName() == "Cube"', 'prims[-1].GetPath() == "/Set/Ball"'],
        fr=dict(
            prompts=["Quel nombre ce script affiche-t-il ?", "Combien de {{or:prims}} `stage.Traverse()` donne-t-il à la fin de ce script ?"],
            reverse=API["fr"]["reverse"],
            why=(
                "Pourquoi le second `DefinePrim(\"/Set/Ball\", \"Sphere\")` n'ajoute-t-il pas de prim ?",
                "L'appel retrouve le prim qui existe à ce path.",
                [
                    "Traverse ne compte pas les prims de type Sphere.",
                    "Le second appel remplace Crate défini juste avant.",
                    "Traverse ne compte pas Set car il a des enfants.",
                    "Un stage en mémoire ne garde que trois prims.",
                ],
            ),
            card="Un {{vert:path}} désigne un seul {{or:prim}} : définir deux fois le même path ne crée pas un second prim.",
            explanation="Le {{vert:path}} est l'adresse d'un prim : il n'y en a qu'un par path. Le second `DefinePrim(\"/Set/Ball\", \"Sphere\")` retrouve le prim déjà défini à ce path et le rend, sans en créer d'autre. Le stage contient donc trois prims : `/Set`, `/Set/Ball` et `/Set/Crate`.",
        ),
        en=dict(
            prompts=["What number does this script print?", "How many {{or:prims}} does `stage.Traverse()` yield at the end of this script?"],
            reverse=API["en"]["reverse"],
            why=(
                "Why does the second `DefinePrim(\"/Set/Ball\", \"Sphere\")` add no prim?",
                "The call finds the prim that exists at that path.",
                [
                    "Traverse does not count the prims of type Sphere.",
                    "The second call replaces Crate defined just before.",
                    "Traverse does not count Set because it has children.",
                    "A stage kept in memory holds just three prims.",
                ],
            ),
            card="A {{vert:path}} points to a single {{or:prim}}: defining the same path twice does not create a second prim.",
            explanation="The {{vert:path}} is the address of a prim: there is only one per path. The second `DefinePrim(\"/Set/Ball\", \"Sphere\")` finds the prim already defined at that path and returns it, without creating another. So the stage holds three prims: `/Set`, `/Set/Ball` and `/Set/Crate`.",
        ),
    ),
    api_question(
        id="stage-dernier",
        level=2,
        source="practice",
        figure="primTree",
        code=DERNIER,
        decoys=["/Set/Crate", "/Set/Ball", "/Crate", "/Set", "Ball", "/Ball/Crate"],
        truths=['prims[0].GetPath() == "/Set"', 'prims[1].GetPath() == "/Set/Crate"', 'prims[-1].GetTypeName() == "Sphere"', 'prims[1].GetTypeName() == "Cube"'],
        falsehoods=['prims[1].GetPath() == "/Ball"', 'prims[-1].GetTypeName() == "Cube"', 'prims[-1].GetPath() == "/Set/Crate"'],
        fr=dict(
            **API["fr"],
            card="`Traverse()` finit un {{or:prim}} et ses enfants avant de passer au prim suivant du même niveau.",
            explanation="`/Ball` est défini avant `/Set/Crate`, mais `Traverse()` ne suit pas l'ordre des appels : il visite `/Set`, puis son enfant `/Set/Crate`, et seulement ensuite `/Ball`. Le dernier prim est donc `/Ball`. Son {{vert:path}} n'a qu'un nom : il est placé directement sous le root.",
        ),
        en=dict(
            **API["en"],
            card="`Traverse()` finishes a {{or:prim}} and its children before moving on to the next prim of the same level.",
            explanation="`/Ball` is defined before `/Set/Crate`, but `Traverse()` does not follow the order of the calls: it visits `/Set`, then its child `/Set/Crate`, and only then `/Ball`. So the last prim is `/Ball`. Its {{vert:path}} has a single name: it sits directly under the root.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="stage-meme-nom",
        level=3,
        source="concept",
        figure="pathAndType",
        code=MEME_NOM.replace("  # 3", ""),
        checks=["len(prims) == 3", 'prims[1].GetPath() == "/Set/Ball"', 'prims[2].GetPath() == "/Ball"'],
        explanation_code=MEME_NOM,
        fr=statements(
            context="Un graphiste pense que le second `Ball` remplace le premier. Le script affiche pourtant `3`.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases décrit ce que fait ce script. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Les deux Ball n'ont pas le même path et sont deux prims.",
                "Le premier Ball est un enfant de Set et le second est sous le root.",
                "Deux prims peuvent porter le même nom sous des parents différents.",
                "Le path `/Ball` désigne un prim placé directement sous le root.",
            ],
            falsehoods=[
                "Les deux Ball ont le même path et le second remplace le premier.",
                "Le second Ball devient un enfant du premier qui a le même nom.",
                "Deux prims du même stage ne portent pas le même nom.",
                "Traverse compte aussi le root du stage en plus des trois prims définis.",
                "Le second Ball est ignoré car son type est déjà pris par le premier.",
                "Le path `/Ball` désigne les deux prims parce qu'ils ont le même nom.",
            ],
            card="Deux {{or:prims}} peuvent porter le même nom s'ils n'ont pas le même parent : leurs {{vert:paths}} diffèrent.",
            explanation="Ce qui est unique dans un stage, c'est le {{vert:path}}, pas le nom. `/Set/Ball` et `/Ball` sont deux adresses différentes : la première désigne un enfant de `/Set`, la seconde un prim placé sous le root. Le stage contient donc trois prims. Seuls deux enfants du même parent ne peuvent pas porter le même nom.",
        ),
        en=statements(
            context="An artist expects the second `Ball` to replace the first. Yet the script prints `3`.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences describes what this script does. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The two Balls do not have the same path and are two prims.",
                "The first Ball is a child of Set and the second is under the root.",
                "Two prims can have the same name under two different parents.",
                "The path `/Ball` points to a prim placed right under the root.",
            ],
            falsehoods=[
                "Both Balls have the same path and the second replaces the first.",
                "The second Ball becomes a child of the first with the same name.",
                "Two prims on the same stage do not have the same name.",
                "Traverse also counts the stage root on top of the three defined prims.",
                "The second Ball is ignored because its type is already taken by the first.",
                "The path `/Ball` points to both prims because they share one name.",
            ],
            card="Two {{or:prims}} can have the same name if they have different parents: their {{vert:paths}} differ.",
            explanation="What is unique on a stage is the {{vert:path}}, not the name. `/Set/Ball` and `/Ball` are two different addresses: the first points to a child of `/Set`, the second to a prim under the root. So the stage holds three prims. Only two children of the same parent cannot share a name.",
        ),
    ),
    question(
        id="stage-sous-le-root",
        level=3,
        source="practice",
        figure="pathAndType",
        code=SOUS_LE_ROOT.replace("  # ['/Set', '/Ball']", ""),
        checks=['paths == ["/Set", "/Ball"]'],
        explanation_code=SOUS_LE_ROOT,
        fr=statements(
            context="Dans usdview, le graphiste attendait `Ball` en retrait sous `Set`. Les deux prims sont affichés au même niveau.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique ce que montre usdview. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le path `/Ball` place Ball sous le root à côté de Set.",
                "Pour être un enfant de Set le path de Ball doit être `/Set/Ball`.",
                "L'ordre des appels à `DefinePrim` ne décide pas du parent.",
                "Le parent de Ball se lit dans le path passé à `DefinePrim`.",
            ],
            falsehoods=[
                "Le path `/Ball` place Ball sous Set qui est défini juste avant lui.",
                "Pour être un enfant de Set le prim Ball doit avoir le type `Xform`.",
                "L'ordre des appels à `DefinePrim` décide du parent de Ball.",
                "Un prim de type `Sphere` ne peut pas être un enfant de Set.",
                "Il manque un appel à `Traverse` pour ranger Ball sous Set.",
                "Le type `Xform` de Set l'empêche d'avoir un enfant.",
            ],
            card="C'est le {{vert:path}} passé à `DefinePrim` qui décide du parent : `/Set/Ball` est un enfant de `/Set`, `/Ball` est sous le root.",
            explanation="Le parent d'un prim se lit dans son {{vert:path}} : c'est tout ce qui précède la dernière barre oblique. `/Ball` n'a qu'un nom, il est donc placé directement sous le root, au même niveau que `/Set`. Pour en faire un enfant de `/Set`, il faut le définir au path `/Set/Ball`. L'ordre des appels n'y change rien.",
        ),
        en=statements(
            context="In usdview, the artist expected `Ball` indented under `Set`. Both prims are shown at the same level.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains what usdview shows. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The path `/Ball` puts Ball under the root next to Set.",
                "To be a child of Set the path of Ball has to be `/Set/Ball`.",
                "The order of the calls to `DefinePrim` does not set the parent.",
                "The parent of Ball is read in the path passed to `DefinePrim`.",
            ],
            falsehoods=[
                "The path `/Ball` puts Ball under Set which is defined just before it.",
                "To be a child of Set the prim Ball has to be of type `Xform`.",
                "The order of the calls to `DefinePrim` sets the parent of Ball.",
                "A prim of type `Sphere` cannot be a child of Set.",
                "A call to `Traverse` is missing to put Ball under Set.",
                "The `Xform` type of Set prevents it from holding another prim.",
            ],
            card="The {{vert:path}} passed to `DefinePrim` sets the parent: `/Set/Ball` is a child of `/Set`, `/Ball` is under the root.",
            explanation="The parent of a prim can be read in its {{vert:path}}: it is everything before the last slash. `/Ball` has a single name, so it sits directly under the root, at the same level as `/Set`. To make it a child of `/Set`, it must be defined at the path `/Set/Ball`. The order of the calls changes nothing.",
        ),
    ),
]
