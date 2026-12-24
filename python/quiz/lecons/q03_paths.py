"""Quiz de la leçon 3, « Paths et hiérarchie ».

Niveau 1 : reconnaître un path, le path d'un attribut, parent et enfants, ce qui s'hérite.
Niveau 2 : prédire ce qu'affiche un script (Sdf.Path, GetChildrenNames, Usd.PrimRange, ComputeVisibility).
Niveau 3 : diagnostiquer un prim qui reste caché, un path qui ne désigne pas ce qu'on voulait.
"""

from quiz.model import API, api_question, question, statements

LESSON = "paths"

LIRE = """
from pxr import Sdf

path = Sdf.Path("/Set/Props/Ball")
print(path.name, path.GetParentPath())
"""

CONSTRUIRE = """
from pxr import Sdf

path = Sdf.Path("/Set").AppendChild("Ball")
print(path.AppendProperty("radius"))
"""

COMPTER = """
from pxr import Sdf

path = Sdf.Path("/Set/Props")
path_du_rayon = path.AppendChild("Ball").AppendProperty("radius")
print(path_du_rayon.GetPrimPath().pathElementCount)
"""

SCENE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
stage.DefinePrim("/Set/Props", "Xform")
stage.DefinePrim("/Set/Props/Ball", "Sphere")
stage.DefinePrim("/Set/Props/Crate", "Cube")
stage.DefinePrim("/Set/Pole", "Cylinder")
"""

ENFANTS = SCENE + """
decor = stage.GetPrimAtPath("/Set")
print(decor.GetChildrenNames())
"""

SOUS_ARBRE = SCENE + """
groupe = stage.GetPrimAtPath("/Set/Props")
print([prim.GetName() for prim in Usd.PrimRange(groupe)])
"""

VISIBILITE = SCENE + """
groupe = stage.GetPrimAtPath("/Set/Props")
balle = stage.GetPrimAtPath("/Set/Props/Ball")
groupe.GetAttribute("visibility").Set("invisible")
visibilite = balle.GetAttribute("visibility").Get()
calculee = UsdGeom.Imageable(balle).ComputeVisibility()
print(visibilite, calculee)
"""

RESTE_CACHE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
groupe = stage.DefinePrim("/Set/Props", "Xform")
balle = stage.DefinePrim("/Set/Props/Ball", "Sphere")
groupe.GetAttribute("visibility").Set("invisible")
balle.GetAttribute("visibility").Set("inherited")
print(UsdGeom.Imageable(balle).ComputeVisibility())  # invisible
"""

MAUVAIS_PATH = """
from pxr import Sdf

path = Sdf.Path("/Set/Ball")
path_du_rayon = path.AppendChild("radius")
print(path_du_rayon)  # /Set/Ball/radius
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="paths-adresse",
        level=1,
        source="concept",
        figure="pathAddress",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le {{vert:path}} d'un prim est vraie ?", "Une seule de ces phrases décrit correctement un {{vert:path}}. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le {{vert:path}} d'un prim est fausse ?",
            truths=[
                "Chaque `/` descend d'un niveau dans l'arbre.",
                "Un path se lit de gauche à droite en partant du root.",
                "Le dernier nom d'un path est celui du prim qu'il désigne.",
                "Un path contient les noms des ancêtres du prim puis le sien.",
            ],
            falsehoods=[
                "Chaque `/` sépare deux attributs du prim.",
                "Chaque `/` d'un path remonte d'un niveau vers le root.",
                "Un path se lit de droite à gauche en partant du root.",
                "Le premier nom d'un path est celui du prim qu'il désigne.",
                "Un path contient les noms des enfants du prim puis le sien.",
                "Un path contient le type de chaque ancêtre du prim qu'il désigne.",
                "Le dernier nom d'un path est celui du fichier qui contient le prim.",
            ],
            card="Un {{vert:path}} est l'adresse d'un {{or:prim}} : les noms de ses ancêtres, puis le sien. Chaque `/` descend d'un niveau.",
            explanation="Un {{vert:path}} est l'adresse d'un {{or:prim}} : les noms de ses ancêtres, puis le sien. Chaque `/` descend d'un niveau dans l'arbre, en partant du root. Le path se lit donc de gauche à droite, du plus haut prim jusqu'à celui qu'il désigne : dans `/Set/Props/Ball`, le prim désigné est `Ball`.",
        ),
        en=statements(
            prompts=["Which of these statements about the {{vert:path}} of a prim is true?", "Only one of these sentences describes a {{vert:path}} correctly. Which one?"],
            reverse="Which of these statements about the {{vert:path}} of a prim is false?",
            truths=[
                "Each `/` goes one level further down the tree.",
                "A path reads from left to right starting at the root.",
                "The last name of a path is that of the prim it points to.",
                "A path holds the names of the prim's ancestors then its own.",
            ],
            falsehoods=[
                "Each `/` splits two attributes of a prim.",
                "Each `/` of a path goes one level back up to the root.",
                "A path reads from right to left starting at the root.",
                "The first name of a path is that of the prim it points to.",
                "A path holds the names of the children of the prim then its own.",
                "A path holds the type of each ancestor of the prim it points to.",
                "The last name of a path is that of the file which holds the prim.",
            ],
            card="A {{vert:path}} is the address of a {{or:prim}}: the names of its ancestors, then its own. Each `/` goes one level down.",
            explanation="A {{vert:path}} is the address of a {{or:prim}}: the names of its ancestors, then its own. Each `/` goes one level down the tree, starting from the root. So the path reads from left to right, from the topmost prim down to the one it points to: in `/Set/Props/Ball`, the prim pointed to is `Ball`.",
        ),
    ),
    question(
        id="paths-attribut",
        level=1,
        source="concept",
        figure="attributePath",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le {{vert:path}} d'un {{orange:attribut}} est vraie ?", "Une seule de ces phrases sur le {{vert:path}} d'un {{orange:attribut}} est juste. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le {{vert:path}} d'un {{orange:attribut}} est fausse ?",
            truths=[
                "Le path `/Set/Ball.radius` désigne le radius du prim Ball.",
                "Le path d'un attribut désigne une seule valeur du stage.",
                "Un message d'erreur nomme un attribut par son path.",
                "Le path d'un attribut ajoute un point puis le nom de l'attribut.",
            ],
            falsehoods=[
                "Deux attributs de même nom ont le même path.",
                "Un attribut n'a pas de path car il n'est pas un prim.",
                "Le path d'un attribut est son nom suivi de sa valeur.",
                "Le path `/Set.Ball` désigne le prim Ball placé sous Set.",
                "Le path `/Set/Ball.radius` désigne un prim nommé radius.",
                "Le path d'un attribut ajoute un `/` puis le nom de l'attribut.",
                "Le path d'un attribut ajoute deux points puis le type de valeur.",
                "Le path d'un attribut désigne les attributs du même nom du stage.",
            ],
            card="Le {{vert:path}} d'un {{orange:attribut}} : le path du {{or:prim}}, un point, le nom de l'attribut. Il désigne une seule {{rose:valeur}}.",
            explanation="Le {{vert:path}} d'un {{orange:attribut}} est le path de son {{or:prim}}, un point, puis le nom de l'attribut : `/Set/Ball.radius`. Il désigne une seule {{rose:valeur}} du {{turquoise:stage}}, le `radius` de ce prim-là. C'est sous cette forme qu'un message d'erreur de USD nomme un attribut.",
        ),
        en=statements(
            prompts=["Which of these statements about the {{vert:path}} of an {{orange:attribute}} is true?", "Only one of these sentences about the {{vert:path}} of an {{orange:attribute}} is right. Which one?"],
            reverse="Which of these statements about the {{vert:path}} of an {{orange:attribute}} is false?",
            truths=[
                "The path `/Set/Ball.radius` points to the radius of the prim Ball.",
                "The path of an attribute points to a single value on the stage.",
                "A USD error message names an attribute by its path.",
                "The path of an attribute adds a dot then the attribute name.",
            ],
            falsehoods=[
                "Two attributes of the same name have the same path.",
                "An attribute has no path because it is not a prim.",
                "The path of an attribute is its name followed by its value.",
                "The path `/Set.Ball` points to the prim Ball placed under Set.",
                "The path `/Set/Ball.radius` points to a prim named radius.",
                "The path of an attribute adds a `/` then the name of the attribute.",
                "The path of an attribute adds a colon then the type of its value.",
                "The path of an attribute points to the attributes of that name on the stage.",
            ],
            card="The {{vert:path}} of an {{orange:attribute}}: the path of the {{or:prim}}, a dot, the name of the attribute. It points to a single {{rose:value}}.",
            explanation="The {{vert:path}} of an {{orange:attribute}} is the path of its {{or:prim}}, a dot, then the name of the attribute: `/Set/Ball.radius`. It points to a single {{rose:value}} on the {{turquoise:stage}}, the `radius` of that very prim. This is the form a USD error message uses to name an attribute.",
        ),
    ),
    question(
        id="paths-famille",
        level=1,
        source="concept",
        figure="parentChildren",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le parent et les enfants d'un {{or:prim}} est vraie ?", "Une seule de ces phrases sur la hiérarchie des {{or:prims}} est juste. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le parent et les enfants d'un {{or:prim}} est fausse ?",
            truths=[
                "Le path du root du stage est `/`.",
                "Un prim a un seul parent dans le stage.",
                "Le parent du prim `/Set` est le root du stage.",
                "Deux enfants du même parent ne portent pas le même nom.",
                "Depuis un prim on monte à son parent et on descend à ses enfants.",
            ],
            falsehoods=[
                "Le prim `/Set` n'a pas de parent.",
                "Le path du root du stage est `/root`.",
                "Un prim a un seul enfant dans le stage.",
                "Deux enfants du même parent ont le même path.",
                "Un prim change de parent quand on change son type.",
                "Le parent d'un prim est le dernier nom de son path.",
                "Le parent du prim `/Set` est le prim `/Set` lui-même.",
                "Deux prims d'un même stage ne portent pas le même nom.",
                "Depuis un prim on monte à ses enfants et on descend à son parent.",
                "Deux enfants du même parent portent le même nom si leurs types diffèrent.",
            ],
            why=(
                "Pourquoi deux enfants du même parent ne portent-ils pas le même nom ?",
                "Ils auraient l'un et l'autre le même path.",
                [
                    "Le nom d'un prim sert aussi de type.",
                    "Le fichier usda refuse les noms répétés.",
                    "Un parent ne garde qu'un enfant par type.",
                    "Le stage trie les enfants par ordre alphabétique.",
                    "Deux noms identiques ne s'affichent pas dans usdview.",
                ],
            ),
            card="Un {{or:prim}} a un seul parent. Deux enfants du même parent ne portent pas le même nom : ils auraient le même {{vert:path}}.",
            explanation="Depuis un {{or:prim}}, on monte à son parent et on descend à ses enfants. Un prim a un seul parent ; celui d'un prim placé en haut de l'arbre, comme `/Set`, est le root du stage, dont le {{vert:path}} est `/`. Deux enfants du même parent ne portent pas le même nom : ils auraient le même path.",
        ),
        en=statements(
            prompts=["Which of these statements about the parent and the children of a {{or:prim}} is true?", "Only one of these sentences about the hierarchy of {{or:prims}} is right. Which one?"],
            reverse="Which of these statements about the parent and the children of a {{or:prim}} is false?",
            truths=[
                "The path of the root of the stage is `/`.",
                "A prim has a single parent on the stage.",
                "The parent of the prim `/Set` is the root of the stage.",
                "Two children of the same parent do not share a name.",
                "From a prim you go up to its parent and down to its children.",
            ],
            falsehoods=[
                "The prim `/Set` has no parent on the stage.",
                "The path of the root of the stage is `/root`.",
                "A prim has a single child on the stage.",
                "Two children of the same parent have the same path.",
                "A prim changes parent when its type is changed.",
                "The parent of a prim is the last name of its path.",
                "The parent of the prim `/Set` is the prim `/Set` itself.",
                "Two prims on the same stage do not share a name.",
                "From a prim you go up to its children and down to its parent.",
                "Two children of the same parent share a name if their types differ.",
            ],
            why=(
                "Why do two children of the same parent not share a name?",
                "They would both have the same path.",
                [
                    "The name of a prim is also used as its type.",
                    "The usda file refuses repeated names.",
                    "A parent keeps one child per type.",
                    "The stage sorts children in alphabetical order.",
                    "Two identical names cannot be shown in usdview.",
                ],
            ),
            card="A {{or:prim}} has a single parent. Two children of the same parent do not share a name: they would have the same {{vert:path}}.",
            explanation="From a {{or:prim}}, you go up to its parent and down to its children. A prim has a single parent; the parent of a prim at the top of the tree, like `/Set`, is the root of the stage, whose {{vert:path}} is `/`. Two children of the same parent do not share a name: they would have the same path.",
        ),
    ),
    question(
        id="paths-herite",
        level=1,
        source="concept",
        figure="inheritedVisibility",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur la `visibility` est vraie ?", "Une seule de ces phrases sur ce qu'un parent transmet à ses descendants est juste. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur la `visibility` est fausse ?",
            truths=[
                "Ce qu'un parent décide vaut pour ses descendants.",
                "Un groupe rendu invisible cache ce qu'il contient.",
                "Cacher un groupe ne change pas la visibility de ses enfants.",
                "La valeur `inherited` veut dire la même que celle de mon parent.",
            ],
            falsehoods=[
                "Ce qu'un enfant décide vaut pour ses ancêtres.",
                "La valeur `inherited` veut dire que le prim est visible.",
                "Un prim caché par son parent a la visibility invisible.",
                "Cacher un groupe écrit invisible sur chacun de ses enfants.",
                "Un groupe rendu invisible supprime les prims qu'il contient.",
                "La valeur `inherited` est écrite par le parent sur ses enfants.",
                "La valeur `inherited` veut dire la même que celle de mes enfants.",
                "Un groupe invisible cache ses enfants et pas leurs propres enfants.",
            ],
            card="Un groupe rendu `invisible` cache tout ce qu'il contient. `inherited` veut dire : la même {{rose:valeur}} que celle de mon parent.",
            explanation="Ce qu'un parent décide vaut pour ses descendants : un groupe rendu `invisible` cache tout ce qu'il contient. L'{{orange:attribut}} `visibility` des descendants ne change pas pour autant : il vaut `inherited`, c'est-à-dire la même {{rose:valeur}} que celle de mon parent. Rien n'est écrit sur eux, et rien n'est supprimé.",
        ),
        en=statements(
            prompts=["Which of these statements about `visibility` is true?", "Only one of these sentences about what a parent passes on to its descendants is right. Which one?"],
            reverse="Which of these statements about `visibility` is false?",
            truths=[
                "What a parent decides holds for its descendants.",
                "A group made invisible hides what it contains.",
                "Hiding a group does not change the visibility of its children.",
                "The value `inherited` means the same as that of my parent.",
            ],
            falsehoods=[
                "What a child decides holds for its ancestors.",
                "The value `inherited` means that the prim is visible.",
                "A prim hidden by its parent has the visibility invisible.",
                "Hiding a group writes invisible on each of its children.",
                "A group made invisible deletes the prims it contains.",
                "The value `inherited` is written by the parent on each of its children.",
                "The value `inherited` means the same as that of my children.",
                "An invisible group hides its children and not their own children.",
            ],
            card="A group made `invisible` hides everything it contains. `inherited` means: the same {{rose:value}} as that of my parent.",
            explanation="What a parent decides holds for its descendants: a group made `invisible` hides everything it contains. The `visibility` {{orange:attribute}} of the descendants does not change for all that: it reads `inherited`, that is the same {{rose:value}} as that of my parent. Nothing is written on them, and nothing is deleted.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="paths-lire",
        level=2,
        source="practice",
        figure="pathAddress",
        code=LIRE,
        decoys=["Ball /Set", "Props /Set/Props", "/Ball /Set/Props", "Ball /Set/Props/", "Ball Props", "Ball /Props", "Props /Set", "Ball /Set/Props/Ball"],
        truths=['path.name == "Ball"', 'path.pathElementCount == 3', 'path.GetParentPath() == "/Set/Props"', 'path.GetParentPath().name == "Props"'],
        falsehoods=['path.name == "/Ball"', 'path.pathElementCount == 2', 'path.GetParentPath() == "/Set"', 'path.GetParentPath().name == "Set"'],
        fr=dict(
            **API["fr"],
            card="Sur un `Sdf.Path`, `name` rend le dernier nom et `GetParentPath()` le {{vert:path}} du parent.",
            explanation="Un `Sdf.Path` n'est pas une chaîne de caractères : il sait se découper. `path.name` rend son dernier nom, celui du {{or:prim}} qu'il désigne : `Ball`. `path.GetParentPath()` rend le {{vert:path}} du parent, c'est-à-dire tout ce qui précède le dernier `/` : `/Set/Props`.",
        ),
        en=dict(
            **API["en"],
            card="On an `Sdf.Path`, `name` returns the last name and `GetParentPath()` the {{vert:path}} of the parent.",
            explanation="An `Sdf.Path` is not a string: it knows how to split itself. `path.name` returns its last name, that of the {{or:prim}} it points to: `Ball`. `path.GetParentPath()` returns the {{vert:path}} of the parent, that is everything before the last `/`: `/Set/Props`.",
        ),
    ),
    api_question(
        id="paths-construire",
        level=2,
        source="practice",
        figure="attributePath",
        code=CONSTRUIRE,
        decoys=["/Set/Ball/radius", "/Set.Ball.radius", "/Set/Ball:radius", "/Set/radius.Ball", "/Ball/Set.radius", "Set/Ball.radius", "/Set/Ball radius", "/Set.radius"],
        truths=['path == "/Set/Ball"', 'path.name == "Ball"', 'path.GetParentPath() == "/Set"', 'path.pathElementCount == 2'],
        falsehoods=['path == "/Set/Ball.radius"', 'path.name == "radius"', 'path.GetParentPath() == "/"', 'path.pathElementCount == 3'],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `path` vaut-il encore `/Set/Ball` après `AppendProperty` ?",
                "Chaque appel rend un nouveau path.",
                [
                    "Le print remet le path à zéro.",
                    "Un Sdf.Path ne garde que deux noms.",
                    "AppendProperty échoue sans stage.",
                    "AppendProperty modifie le path du parent.",
                    "AppendProperty ne change que le nom du prim.",
                ],
            ),
            card="`AppendChild(nom)` descend d'un niveau, `AppendProperty(nom)` ajoute un point et le nom de l'{{orange:attribut}}. Chaque appel rend un nouveau {{vert:path}}.",
            explanation="`AppendChild(\"Ball\")` descend d'un niveau : `/Set/Ball`. `AppendProperty(\"radius\")` désigne un {{orange:attribut}} de ce prim : le {{vert:path}} du prim, un point, le nom de l'attribut. Chaque appel rend un nouveau path : `path` vaut encore `/Set/Ball` après le `print`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `path` still `/Set/Ball` after `AppendProperty`?",
                "Each call returns a new path.",
                [
                    "The print resets the path.",
                    "An Sdf.Path keeps just two names.",
                    "AppendProperty fails with no stage.",
                    "AppendProperty edits the parent path.",
                    "AppendProperty renames the prim.",
                ],
            ),
            card="`AppendChild(name)` goes one level down, `AppendProperty(name)` adds a dot and the name of the {{orange:attribute}}. Each call returns a new {{vert:path}}.",
            explanation="`AppendChild(\"Ball\")` goes one level down: `/Set/Ball`. `AppendProperty(\"radius\")` points to an {{orange:attribute}} of that prim: the {{vert:path}} of the prim, a dot, the name of the attribute. Each call returns a new path: `path` is still `/Set/Ball` after the `print`.",
        ),
    ),
    api_question(
        id="paths-compter",
        level=2,
        source="practice",
        figure="attributePath",
        code=COMPTER,
        numeric=True,
        decoys=["0", "1", "2", "4", "5", "6"],
        truths=['path == "/Set/Props"', 'path_du_rayon.name == "radius"', 'path_du_rayon.GetPrimPath().name == "Ball"', 'path.pathElementCount == 2'],
        falsehoods=['path == "/Set/Props/Ball"', 'path_du_rayon.name == "Ball"', 'path.pathElementCount == 3', 'path_du_rayon.GetPrimPath().name == "Set"'],
        fr=dict(
            prompts=["Quel nombre ce script affiche-t-il ?", "Combien de noms contient le {{vert:path}} que rend `GetPrimPath()` à la fin de ce script ?"],
            reverse=API["fr"]["reverse"],
            card="`GetPrimPath()` revient du {{vert:path}} d'un {{orange:attribut}} à celui de son {{or:prim}}. `pathElementCount` compte les noms du path.",
            explanation="`AppendChild(\"Ball\")` rend `/Set/Props/Ball`, puis `AppendProperty(\"radius\")` rend le {{vert:path}} de l'{{orange:attribut}} : `/Set/Props/Ball.radius`. `GetPrimPath()` revient au path du {{or:prim}}, `/Set/Props/Ball`, et `pathElementCount` compte ses noms : `Set`, `Props`, `Ball`. Le nom de l'attribut n'en fait pas partie.",
        ),
        en=dict(
            prompts=["What number does this script print?", "How many names are in the {{vert:path}} that `GetPrimPath()` returns at the end of this script?"],
            reverse=API["en"]["reverse"],
            card="`GetPrimPath()` goes back from the {{vert:path}} of an {{orange:attribute}} to that of its {{or:prim}}. `pathElementCount` counts the names of the path.",
            explanation="`AppendChild(\"Ball\")` returns `/Set/Props/Ball`, then `AppendProperty(\"radius\")` returns the {{vert:path}} of the {{orange:attribute}}: `/Set/Props/Ball.radius`. `GetPrimPath()` goes back to the path of the {{or:prim}}, `/Set/Props/Ball`, and `pathElementCount` counts its names: `Set`, `Props`, `Ball`. The name of the attribute is not one of them.",
        ),
    ),
    api_question(
        id="paths-enfants",
        level=2,
        source="practice",
        figure="parentChildren",
        code=ENFANTS,
        decoys=["['Props', 'Ball', 'Pole']", "['Pole', 'Props']", "['Props', 'Ball']", "['/Set/Props', '/Set/Pole']", "['Ball', 'Pole']", "['Set', 'Props', 'Pole']", "['Ball', 'Crate']"],
        truths=['decor.GetParent().GetPath() == "/"', 'decor.GetChild("Props").GetPath() == "/Set/Props"', 'len(decor.GetChildren()) == 2', 'decor.GetChild("Pole").GetParent() == decor'],
        falsehoods=['decor.GetParent().GetPath() == "/Set"', 'len(decor.GetChildren()) == 3', 'decor.GetChild("Pole").GetPath() == "/Pole"'],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Ball` n'est-il pas dans la liste ?",
                "Ball est un enfant de Props et non de Set.",
                [
                    "Ball est rangé sous le root et non sous Set.",
                    "GetChildrenNames ne rend que les Xform.",
                    "Une Sphere ne peut pas avoir de parent.",
                    "Ball n'apparaît qu'après un appel à Traverse.",
                    "GetChildrenNames s'arrête au deuxième nom.",
                ],
            ),
            card="`GetChildren()` et `GetChildrenNames()` rendent les enfants directs d'un {{or:prim}}, pas ses autres descendants.",
            explanation="`GetChildrenNames()` rend les noms des enfants du {{or:prim}}, dans l'ordre où ils ont été définis : pour `/Set`, ce sont `Props` et `Pole`. `Ball` et `Crate` sont des enfants de `Props` : ce sont des descendants de `/Set`, pas ses enfants. Pour tout parcourir sous un prim, on utilise `Usd.PrimRange`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `Ball` not in the list?",
                "Ball is a child of Props and not of Set.",
                [
                    "Ball sits under the root and not under Set.",
                    "GetChildrenNames just returns the Xforms.",
                    "A Sphere cannot have a parent.",
                    "Ball shows up after a call to Traverse.",
                    "GetChildrenNames stops at the second name.",
                ],
            ),
            card="`GetChildren()` and `GetChildrenNames()` return the direct children of a {{or:prim}}, not its other descendants.",
            explanation="`GetChildrenNames()` returns the names of the children of the {{or:prim}}, in the order they were defined: for `/Set`, they are `Props` and `Pole`. `Ball` and `Crate` are children of `Props`: they are descendants of `/Set`, not its children. To visit everything under a prim, use `Usd.PrimRange`.",
        ),
    ),
    api_question(
        id="paths-sous-arbre",
        level=2,
        source="practice",
        figure="parentChildren",
        code=SOUS_ARBRE,
        decoys=["['Ball', 'Crate']", "['Set', 'Props', 'Ball', 'Crate']", "['Props', 'Ball', 'Crate', 'Pole']", "['Props', 'Crate', 'Ball']", "['Ball', 'Crate', 'Pole']", "['Set', 'Props', 'Pole']", "['Ball', 'Crate', 'Props']"],
        truths=['len(list(Usd.PrimRange(groupe))) == 3', 'groupe.GetParent().GetPath() == "/Set"', 'groupe.GetChildrenNames() == ["Ball", "Crate"]', 'groupe.GetPath().pathElementCount == 2'],
        falsehoods=['len(list(Usd.PrimRange(groupe))) == 2', 'groupe.GetParent().GetPath() == "/"', 'groupe.GetChildrenNames() == ["Props", "Ball"]', 'groupe.GetPath().pathElementCount == 3'],
        fr=dict(
            **API["fr"],
            card="`Usd.PrimRange(prim)` parcourt le {{or:prim}} lui-même, puis tous ses descendants.",
            explanation="`Usd.PrimRange(groupe)` parcourt le {{or:prim}} `Props` lui-même, puis tous ses descendants : `Ball` et `Crate`, dans l'ordre où ils ont été définis. `Set` est son parent et `Pole` est un autre enfant de `Set` : ils ne sont pas sous `Props`, le parcours ne les donne pas.",
        ),
        en=dict(
            **API["en"],
            card="`Usd.PrimRange(prim)` visits the {{or:prim}} itself, then all of its descendants.",
            explanation="`Usd.PrimRange(groupe)` visits the {{or:prim}} `Props` itself, then all of its descendants: `Ball` and `Crate`, in the order they were defined. `Set` is its parent and `Pole` is another child of `Set`: they are not under `Props`, so the walk does not yield them.",
        ),
    ),
    api_question(
        id="paths-visibilite",
        level=2,
        source="practice",
        figure="inheritedVisibility",
        code=VISIBILITE,
        decoys=["invisible invisible", "inherited inherited", "invisible inherited", "inherited visible", "visible invisible", "None invisible", "inherited None"],
        truths=['visibilite == "inherited"', 'calculee == "invisible"', 'groupe.GetPath() == "/Set/Props"', 'balle.GetParent() == groupe'],
        falsehoods=['visibilite == "invisible"', 'calculee == "inherited"', 'groupe.GetPath() == "/Set"', 'balle.GetPath() == "/Set/Ball"'],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi l'attribut `visibility` de `Ball` vaut-il encore `inherited` ?",
                "Le Set a écrit sur Props et non sur Ball.",
                [
                    "Le Set est refusé sur un prim de type Xform.",
                    "Get rend le fallback même après un Set.",
                    "Ball est un enfant de Set et non de Props.",
                    "ComputeVisibility a remis la valeur de Ball.",
                    "Une Sphere n'a pas d'attribut visibility.",
                ],
            ),
            card="Cacher un groupe ne change pas l'{{orange:attribut}} de ses descendants : il reste `inherited`. `ComputeVisibility()` tient compte des ancêtres.",
            explanation="Le `Set` écrit `invisible` sur `Props`, pas sur `Ball`. L'{{orange:attribut}} `visibility` de `Ball` vaut donc encore son fallback, `inherited` : la même {{rose:valeur}} que celle de mon parent. `ComputeVisibility()` donne le résultat pour ce prim une fois ses ancêtres pris en compte : `Props` est invisible, donc `Ball` aussi.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the `visibility` attribute of `Ball` still read `inherited`?",
                "The Set wrote on Props and not on Ball.",
                [
                    "The Set is refused on a prim of type Xform.",
                    "Get returns the fallback even after a Set.",
                    "Ball is a child of Set and not of Props.",
                    "ComputeVisibility restored the value of Ball.",
                    "A Sphere has no visibility attribute.",
                ],
            ),
            card="Hiding a group does not change the {{orange:attribute}} of its descendants: it stays `inherited`. `ComputeVisibility()` takes the ancestors into account.",
            explanation="The `Set` writes `invisible` on `Props`, not on `Ball`. So the `visibility` {{orange:attribute}} of `Ball` still reads its fallback, `inherited`: the same {{rose:value}} as that of my parent. `ComputeVisibility()` gives the result for this prim once its ancestors are taken into account: `Props` is invisible, so `Ball` is too.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="paths-reste-cache",
        level=3,
        source="practice",
        figure="inheritedVisibility",
        code=RESTE_CACHE.replace("  # invisible", ""),
        checks=['UsdGeom.Imageable(balle).ComputeVisibility() == "invisible"', 'balle.GetAttribute("visibility").Get() == "inherited"'],
        explanation_code=RESTE_CACHE,
        fr=statements(
            context="Le graphiste a caché `Props`. Pour revoir `Ball`, il écrit `inherited` sur sa `visibility`. `Ball` reste caché.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi `Ball` reste caché. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Ball reste caché car son parent Props est invisible.",
                "ComputeVisibility tient compte des ancêtres de Ball.",
                "Pour revoir Ball il faut changer la visibility de Props.",
                "La valeur inherited veut dire la même que celle de mon parent.",
            ],
            falsehoods=[
                "Le fallback de visibility est invisible.",
                "Pour revoir Ball il faut un Clear sur sa visibility.",
                "Ball reste caché tant que le fichier n'est pas rechargé.",
                "Le Set sur Ball est refusé car une valeur est déjà écrite.",
                "Ball reste caché car son type Sphere n'a pas de visibility.",
                "ComputeVisibility lit l'attribut de Ball sans regarder Props.",
                "La valeur inherited veut dire la même que celle de mes enfants.",
                "Le Set sur Ball a rendu son parent Props invisible une seconde fois.",
            ],
            card="`inherited` ne veut pas dire visible : c'est la même {{rose:valeur}} que celle du parent. Pour revoir un prim, on change le groupe qui le cache.",
            explanation="`inherited` ne veut pas dire visible : c'est la même {{rose:valeur}} que celle de mon parent. `Props` est `invisible`, donc `Ball` l'est aussi, quoi qu'on écrive sur lui. `ComputeVisibility()` le confirme : il tient compte des ancêtres. Pour revoir `Ball`, il faut remettre la `visibility` de `Props` à `inherited`.",
        ),
        en=statements(
            context="The artist has hidden `Props`. To see `Ball` again, they write `inherited` on its `visibility`. `Ball` stays hidden.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why `Ball` stays hidden. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Ball stays hidden because Props is invisible.",
                "ComputeVisibility takes the ancestors of Ball into account.",
                "To see Ball again the visibility of Props has to change.",
                "The value inherited means the same as that of my parent.",
            ],
            falsehoods=[
                "The fallback of visibility is invisible.",
                "To see Ball again its visibility needs a call to Clear.",
                "Ball stays hidden until the file is loaded once again.",
                "The Set on Ball is refused because a value is already written.",
                "Ball stays hidden because its Sphere type has no visibility.",
                "ComputeVisibility reads the attribute of Ball without looking at Props.",
                "The value inherited means the same as that of my children.",
                "The Set on Ball made its parent Props invisible a second time.",
            ],
            card="`inherited` does not mean visible: it is the same {{rose:value}} as that of the parent. To see a prim again, change the group that hides it.",
            explanation="`inherited` does not mean visible: it is the same {{rose:value}} as that of my parent. `Props` is `invisible`, so `Ball` is too, whatever is written on it. `ComputeVisibility()` confirms it: it takes the ancestors into account. To see `Ball` again, the `visibility` of `Props` has to go back to `inherited`.",
        ),
    ),
    question(
        id="paths-mauvais-path",
        level=3,
        source="practice",
        figure="attributePath",
        code=MAUVAIS_PATH.replace("  # /Set/Ball/radius", ""),
        checks=['path_du_rayon == "/Set/Ball/radius"', "path_du_rayon.IsPrimPath()", 'path.AppendProperty("radius") == "/Set/Ball.radius"'],
        explanation_code=MAUVAIS_PATH,
        fr=statements(
            context="Le graphiste veut le path de l'attribut `radius` de `Ball`. Avec ce path, `stage.GetAttributeAtPath` ne trouve pas d'attribut.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique ce qui ne va pas dans ce path. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le path de cet attribut s'écrit `/Set/Ball.radius`.",
                "AppendChild a construit le path d'un prim nommé radius.",
                "Le path d'un attribut s'écrit avec un point avant son nom.",
                "Il fallait appeler AppendProperty pour désigner l'attribut.",
            ],
            falsehoods=[
                "Le prim Ball n'a pas d'attribut radius.",
                "Le path de cet attribut s'écrit `/Set/radius.Ball`.",
                "Le path d'un attribut s'écrit avec un `/` avant son nom.",
                "AppendChild a changé le path de départ en `/Set/radius`.",
                "AppendChild ajoute un point puis le nom qu'on lui passe.",
                "Il fallait appeler GetParentPath pour désigner l'attribut.",
                "Un path construit avec Sdf.Path ne désigne pas un attribut.",
                "Le path d'un attribut ne se construit pas et se lit dans usdview.",
            ],
            card="`AppendChild` rend le {{vert:path}} d'un prim enfant. Pour un {{orange:attribut}}, c'est `AppendProperty` : un point, puis son nom.",
            explanation="`AppendChild(\"radius\")` descend d'un niveau : il rend `/Set/Ball/radius`, le {{vert:path}} d'un {{or:prim}} nommé `radius` sous `Ball`. Ce prim n'existe pas. Le path d'un {{orange:attribut}} s'écrit avec un point : `/Set/Ball.radius`. C'est `AppendProperty(\"radius\")` qui le construit.",
        ),
        en=statements(
            context="The artist wants the path of the `radius` attribute of `Ball`. With this path, `stage.GetAttributeAtPath` finds no attribute.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains what is wrong with this path. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The path of this attribute is written `/Set/Ball.radius`.",
                "AppendChild built the path of a prim named radius.",
                "The path of an attribute is written with a dot before its name.",
                "AppendProperty was the call needed to point to the attribute.",
            ],
            falsehoods=[
                "The prim Ball has no radius attribute.",
                "The path of this attribute is written `/Set/radius.Ball`.",
                "The path of an attribute is written with a `/` right before its name.",
                "AppendChild changed the starting path into `/Set/radius`.",
                "AppendChild adds a dot then the name passed to it.",
                "GetParentPath was the call needed to point to the attribute.",
                "A path built with Sdf.Path does not point to an attribute.",
                "The path of an attribute cannot be built and is read in usdview.",
            ],
            card="`AppendChild` returns the {{vert:path}} of a child prim. For an {{orange:attribute}}, use `AppendProperty`: a dot, then its name.",
            explanation="`AppendChild(\"radius\")` goes one level down: it returns `/Set/Ball/radius`, the {{vert:path}} of a {{or:prim}} named `radius` under `Ball`. That prim does not exist. The path of an {{orange:attribute}} is written with a dot: `/Set/Ball.radius`. `AppendProperty(\"radius\")` is the call that builds it.",
        ),
    ),
]
