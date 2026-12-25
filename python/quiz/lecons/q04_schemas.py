"""Quiz de la leçon 4, « Schémas et classes Python ».

Niveau 1 : reconnaître la classe d'un schéma, l'objet qu'elle construit, l'arbre d'héritage, un API schema.
Niveau 2 : prédire ce qu'affiche un script (objet invalide, IsA, Apply).
Niveau 3 : diagnostiquer un fichier où rien n'est écrit, un Scope qu'on veut transformer.
"""

from quiz.model import API, api_question, question, statements

LESSON = "schemas"

VALIDE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
balle = stage.DefinePrim("/Set/Ball", "Sphere")
cube = UsdGeom.Cube(balle)
print(bool(cube), balle.IsA(UsdGeom.Gprim))
"""

TRANSFORMABLES = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
stage.DefinePrim("/Set/Ball", "Sphere")
lumieres = stage.DefinePrim("/Set/Lights", "Scope")
stage.DefinePrim("/Set/Pole", "Cylinder")
noms = [prim.GetName() for prim in stage.Traverse() if prim.IsA(UsdGeom.Xformable)]
print(noms)
"""

APPLY = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
balle = stage.DefinePrim("/Set/Ball", "Sphere")
avant = len(balle.GetAttributes())
UsdGeom.VisibilityAPI.Apply(balle)
apres = len(balle.GetAttributes())
print(balle.GetTypeName(), balle.GetAppliedSchemas(), apres - avant)
"""

RIEN_ECRIT = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
balle = stage.DefinePrim("/Set/Ball", "Sphere")
sphere = UsdGeom.Sphere(balle)
rayon = sphere.GetRadiusAttr()
print(rayon.Get(), rayon.HasAuthoredValue())  # 1.0 False
"""

SCOPE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
lumieres = UsdGeom.Scope.Define(stage, "/Set/Lights").GetPrim()
xform = UsdGeom.Xformable(lumieres)
print(bool(xform), lumieres.IsA(UsdGeom.Imageable))  # False True
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="schemas-classe",
        level=1,
        source="concept",
        figure="schemaClass",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur `UsdGeom.Cube` est vraie ?", "Une seule de ces phrases décrit correctement `UsdGeom.Cube`. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur `UsdGeom.Cube` est fausse ?",
            truths=[
                "UsdGeom est un module de la librairie USD.",
                "Cube est une classe Python du module UsdGeom.",
                "La classe Cube porte les fonctions du schéma Cube.",
                "Le type Cube écrit après def nomme le schéma de cette classe.",
            ],
            falsehoods=[
                "UsdGeom est le nom d'un prim du stage.",
                "Cube est une fonction du prim nommé UsdGeom.",
                "UsdGeom est un fichier que le stage référence.",
                "Le module UsdGeom apparaît dans l'arbre des prims.",
                "La classe Cube est écrite dans le fichier du stage.",
                "Un prim du stage crée son propre module UsdGeom à l'ouverture.",
                "Le stage contient un objet UsdGeom dès sa création par CreateInMemory.",
            ],
            card="`UsdGeom` est un module de la librairie USD, `Cube` une classe de ce module : la classe Python du {{violet:schéma}} `Cube`. Rien de cela n'est dans le {{turquoise:stage}}.",
            explanation="`from pxr import UsdGeom` importe un module de la librairie USD, comme `Usd`. `Cube` est une classe de ce module : la classe Python du {{violet:schéma}} `Cube`, celui que le {{ciel:fichier}} nomme après `def`. Le module et la classe vivent dans Python : le {{turquoise:stage}} ne contient que des {{or:prims}}.",
        ),
        en=statements(
            prompts=["Which of these statements about `UsdGeom.Cube` is true?", "Only one of these sentences describes `UsdGeom.Cube` correctly. Which one?"],
            reverse="Which of these statements about `UsdGeom.Cube` is false?",
            truths=[
                "UsdGeom is a module of the USD library.",
                "Cube is a Python class of the UsdGeom module.",
                "The Cube class carries the functions of the Cube schema.",
                "The Cube type written after def names the schema of that class.",
            ],
            falsehoods=[
                "UsdGeom is a prim found on the stage.",
                "Cube is a function of the prim named UsdGeom.",
                "UsdGeom is a file that the stage references.",
                "The UsdGeom module shows up in the tree of prims.",
                "The Cube class is written in the file of the stage.",
                "A prim of the stage creates its own UsdGeom module when opened.",
                "The stage holds a UsdGeom object as soon as CreateInMemory makes it.",
            ],
            card="`UsdGeom` is a module of the USD library, `Cube` a class of that module: the Python class of the `Cube` {{violet:schema}}. None of this is on the {{turquoise:stage}}.",
            explanation="`from pxr import UsdGeom` imports a module of the USD library, like `Usd`. `Cube` is a class of that module: the Python class of the `Cube` {{violet:schema}}, the one the {{ciel:file}} names after `def`. The module and the class live in Python: the {{turquoise:stage}} holds prims and nothing else.",
        ),
    ),
    question(
        id="schemas-objet",
        level=1,
        source="concept",
        figure="schemaObject",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur `cube = UsdGeom.Cube(caisse)` est vraie ?", "Une seule de ces phrases décrit ce que fait `cube = UsdGeom.Cube(caisse)`. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur `cube = UsdGeom.Cube(caisse)` est fausse ?",
            truths=[
                "Cette ligne construit un objet Python.",
                "L'objet obtenu pointe vers le prim caisse.",
                "Cette ligne laisse le fichier du stage inchangé.",
                "L'objet obtenu porte les fonctions du schéma Cube.",
            ],
            falsehoods=[
                "Cette ligne crée un nouveau prim.",
                "Cette ligne change le type du prim caisse.",
                "L'objet obtenu est une copie du prim caisse.",
                "Cette ligne écrit l'attribut size dans le fichier.",
                "L'objet obtenu remplace le prim caisse dans le stage.",
                "Cette ligne ajoute au prim caisse un enfant nommé cube.",
                "L'objet obtenu reste valide quel que soit le type du prim caisse.",
            ],
            card="`Classe(prim)` construit un objet Python qui pointe vers le {{or:prim}}. Le {{ciel:fichier}} ne change pas : ce sont les fonctions de l'objet qui écrivent.",
            explanation="`UsdGeom.Cube(caisse)` appelle le constructeur de la classe `Cube` : il rend un objet Python qui pointe vers le même {{or:prim}} et porte les fonctions du {{violet:schéma}}, comme `GetSizeAttr()`. Aucun prim n'est créé et le {{ciel:fichier}} ne change pas. Si le prim n'est pas un Cube, l'objet est invalide.",
        ),
        en=statements(
            prompts=["Which of these statements about `cube = UsdGeom.Cube(caisse)` is true?", "Only one of these sentences describes what `cube = UsdGeom.Cube(caisse)` does. Which one?"],
            reverse="Which of these statements about `cube = UsdGeom.Cube(caisse)` is false?",
            truths=[
                "This line builds a Python object.",
                "The object obtained points to the prim caisse.",
                "This line leaves the file of the stage unchanged.",
                "The object obtained has the functions of the Cube schema.",
            ],
            falsehoods=[
                "This line creates a new prim.",
                "This line changes the type of the prim caisse.",
                "The object obtained is a copy of the prim caisse.",
                "This line writes the size attribute to the file.",
                "The object obtained replaces the prim caisse on the stage.",
                "This line adds to the prim caisse a new child named cube.",
                "The object obtained stays valid whatever the type of the prim caisse.",
            ],
            card="`Class(prim)` builds a Python object that points to the {{or:prim}}. The {{ciel:file}} does not change: the functions of the object are what write.",
            explanation="`UsdGeom.Cube(caisse)` calls the constructor of the `Cube` class: it returns a Python object that points to the same {{or:prim}} and carries the functions of the {{violet:schema}}, such as `GetSizeAttr()`. No prim is created and the {{ciel:file}} does not change. If the prim is not a Cube, the object is invalid.",
        ),
    ),
    question(
        id="schemas-heritage",
        level=1,
        source="concept",
        figure="schemaTree",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur l'héritage des {{violet:schémas}} est vraie ?", "Une seule de ces phrases sur l'arbre des {{violet:schémas}} est juste. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur l'héritage des {{violet:schémas}} est fausse ?",
            truths=[
                "Un prim de type Sphere est aussi un Xformable.",
                "Un étage de l'arbre peut apporter ses propres attributs.",
                "Un Scope hérite de Imageable sans passer par Xformable.",
                "IsA répond True pour une classe dont le type du prim hérite.",
            ],
            falsehoods=[
                "Un Scope est aussi un prim Xformable.",
                "Une Sphere hérite de la classe Cube du même module.",
                "Un Xform hérite de Boundable et porte un extent.",
                "Un Scope porte les attributs de transformation de Xformable.",
                "IsA répond False pour une classe dont le type du prim hérite.",
                "Une classe de base comme Gprim s'écrit après def dans le fichier.",
                "Un prim de type Sphere perd les attributs de Imageable dans l'arbre.",
            ],
            card="Les {{violet:schémas}} héritent les uns des autres. `prim.IsA(Classe)` répond `True` pour le type du prim et pour toutes les classes dont il hérite.",
            explanation="Les {{violet:schémas}} forment un arbre. Une `Sphere` hérite de `Gprim`, `Boundable`, `Xformable` et `Imageable` : elle cumule les {{orange:attributs}} de chaque étage, et `IsA` répond `True` pour chacun. Un `Scope` hérite de `Imageable` sans passer par `Xformable` : il a une visibilité, pas de transformation. Seuls les types concrets s'écrivent après `def`.",
        ),
        en=statements(
            prompts=["Which of these statements about the inheritance of {{violet:schemas}} is true?", "Only one of these sentences about the tree of {{violet:schemas}} is right. Which one?"],
            reverse="Which of these statements about the inheritance of {{violet:schemas}} is false?",
            truths=[
                "A prim of type Sphere is also an Xformable.",
                "A level of the tree can bring its own attributes.",
                "A Scope inherits from Imageable and skips Xformable.",
                "IsA answers True for a class the type of the prim inherits from.",
            ],
            falsehoods=[
                "A Scope is also an Xformable prim.",
                "A Sphere inherits from the Cube class of the same module.",
                "An Xform inherits from Boundable and has an extent.",
                "A Scope carries the transform attributes of Xformable.",
                "IsA answers False for a class the type of the prim inherits from.",
                "A base class such as Gprim is written after def in the file of a stage.",
                "A prim of type Sphere loses the attributes of Imageable in the tree.",
            ],
            card="{{violet:Schemas}} inherit from one another. `prim.IsA(Class)` answers `True` for the type of the prim and for every class it inherits from.",
            explanation="{{violet:Schemas}} form a tree. A `Sphere` inherits from `Gprim`, `Boundable`, `Xformable` and `Imageable`: it adds up the {{orange:attributes}} of each level, and `IsA` answers `True` for each of them. A `Scope` inherits from `Imageable` and skips `Xformable`: it has a visibility, no transform. Concrete types are the ones written after `def`.",
        ),
    ),
    question(
        id="schemas-api",
        level=1,
        source="concept",
        figure="apiSchema",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un {{violet:API schema}} est vraie ?", "Une seule de ces phrases décrit correctement un {{violet:API schema}}. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un {{violet:API schema}} est fausse ?",
            truths=[
                "Un API schema apporte des attributs au prim.",
                "Un prim peut recevoir plusieurs API schemas.",
                "Un prim garde son type quand il reçoit un API schema.",
                "Le fichier liste les API schemas de chaque prim dans apiSchemas.",
            ],
            falsehoods=[
                "Un prim peut avoir plusieurs types.",
                "Un API schema remplace le type écrit sur le prim.",
                "Un API schema crée un prim enfant sous celui qui le reçoit.",
                "Le fichier écrit un API schema après def à la place du type.",
                "HasAPI répond True pour un API schema que le prim n'a pas reçu.",
                "Un prim perd ses attributs de type quand il reçoit un API schema.",
                "Un API schema reste dans le script sans rien inscrire dans le fichier.",
            ],
            card="Un {{violet:API schema}} s'ajoute à côté du type : le {{or:prim}} garde son type, gagne des {{orange:attributs}}, et le {{ciel:fichier}} l'inscrit dans `apiSchemas`.",
            explanation="Un {{or:prim}} n'a qu'un {{violet:type}}, écrit après `def`. Un API schema s'ajoute à côté : `Apply` l'inscrit dans la liste `apiSchemas` du prim, dans le {{ciel:fichier}}, et il apporte ses {{orange:attributs}}. Un même prim peut en recevoir plusieurs. `prim.HasAPI(Classe)` dit s'il l'a reçu.",
        ),
        en=statements(
            prompts=["Which of these statements about an {{violet:API schema}} is true?", "Only one of these sentences describes an {{violet:API schema}} correctly. Which one?"],
            reverse="Which of these statements about an {{violet:API schema}} is false?",
            truths=[
                "An API schema brings attributes to the prim.",
                "A prim can receive several API schemas.",
                "A prim keeps its type when it receives an API schema.",
                "The file lists the API schemas of each prim under apiSchemas.",
            ],
            falsehoods=[
                "A prim can have several types.",
                "An API schema replaces the type of the prim.",
                "An API schema creates a child prim under the one that got it.",
                "The file writes an API schema after def in place of the type.",
                "HasAPI answers True for an API schema the prim did not get.",
                "A prim loses the attributes of its type when it gets an API schema.",
                "An API schema stays in the script and records nothing in the file.",
            ],
            card="An {{violet:API schema}} is added next to the type: the {{or:prim}} keeps its type, gains {{orange:attributes}}, and the {{ciel:file}} records it in `apiSchemas`.",
            explanation="A {{or:prim}} has a single {{violet:type}}, written after `def`. An API schema is added next to it: `Apply` records it in the `apiSchemas` list of the prim, in the {{ciel:file}}, and it brings its {{orange:attributes}}. One prim can receive several. `prim.HasAPI(Class)` tells whether it received it.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="schemas-objet-invalide",
        level=2,
        source="practice",
        figure="schemaObject",
        code=VALIDE,
        decoys=["True True", "False False", "True False", "None True", "False Sphere", "Cube True", "Sphere True"],
        truths=[
            'cube.GetPrim() == balle',
            'balle.GetTypeName() == "Sphere"',
            'bool(UsdGeom.Sphere(balle)) == True',
            'balle.IsA(UsdGeom.Xformable) == True',
        ],
        falsehoods=[
            'cube.GetPrim() == None',
            'balle.GetTypeName() == "Cube"',
            'bool(UsdGeom.Gprim(balle)) == False',
            'balle.IsA(UsdGeom.Cube) == True',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `bool(cube)` vaut-il `False` ?",
                "Le type de Ball est Sphere et Sphere n'hérite pas de Cube.",
                [
                    "La classe Cube attend un path à la place d'un prim.",
                    "Un objet de schéma vaut False avant son premier Set.",
                    "Le stage en mémoire refuse les classes du module UsdGeom.",
                    "Ball a été créé par DefinePrim et non par la fonction Define de sa classe.",
                    "IsA a été appelé après la construction de l'objet au lieu de l'être avant.",
                ],
            ),
            card="`Classe(prim)` rend un objet valide si le {{violet:type}} du prim est cette classe ou en hérite. `bool(objet)` le dit.",
            explanation="`UsdGeom.Cube(balle)` construit un objet même si `Ball` n'est pas un Cube : il est alors invalide, et `bool(cube)` vaut `False`. `IsA` remonte la lignée du {{violet:type}} : une Sphere est un Gprim, un Boundable, un Xformable et un Imageable. `balle.IsA(UsdGeom.Gprim)` vaut donc `True`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `bool(cube)` equal to `False`?",
                "The type of Ball is Sphere and Sphere does not inherit from Cube.",
                [
                    "The Cube class expects a path in place of a prim.",
                    "A schema object is False before its first Set.",
                    "The in-memory stage refuses the classes of the UsdGeom module.",
                    "Ball was created by DefinePrim and not by the Define function of its class.",
                    "IsA was called after the object was built instead of before it.",
                ],
            ),
            card="`Class(prim)` returns a valid object if the {{violet:type}} of the prim is that class or inherits from it. `bool(object)` tells.",
            explanation="`UsdGeom.Cube(balle)` builds an object even though `Ball` is not a Cube: it is then invalid, and `bool(cube)` is `False`. `IsA` walks up the lineage of the {{violet:type}}: a Sphere is a Gprim, a Boundable, an Xformable and an Imageable. So `balle.IsA(UsdGeom.Gprim)` is `True`.",
        ),
    ),
    api_question(
        id="schemas-transformables",
        level=2,
        source="practice",
        figure="schemaTree",
        code=TRANSFORMABLES,
        decoys=["['Set', 'Ball', 'Lights', 'Pole']", "['Ball', 'Pole']", "['Set', 'Lights']", "['Ball', 'Lights', 'Pole']", "['Set', 'Ball', 'Lights']", "['Lights', 'Pole']", "['Set', 'Pole']"],
        truths=[
            'noms == ["Set", "Ball", "Pole"]',
            '("Lights" in noms) == False',
            'lumieres.IsA(UsdGeom.Imageable) == True',
            'lumieres.IsA(UsdGeom.Xformable) == False',
        ],
        falsehoods=[
            'noms == ["Set", "Lights", "Pole"]',
            '("Pole" in noms) == False',
            'lumieres.IsA(UsdGeom.Imageable) == False',
            'lumieres.IsA(UsdGeom.Xformable) == True',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Lights` manque-t-il à la liste ?",
                "Un Scope hérite de Imageable sans passer par Xformable.",
                [
                    "Le Traverse saute les prims de type Scope.",
                    "Lights n'a pas d'enfant dans ce stage.",
                    "DefinePrim crée le prim après la fin du Traverse.",
                    "Un prim sans attribut écrit dans le fichier répond False à IsA.",
                    "IsA répond False pour un prim dont le parent est un prim de type Xform.",
                ],
            ),
            card="`prim.IsA(Classe)` répond `True` si le {{violet:type}} du prim est cette classe ou en hérite. Un Scope n'hérite pas de `Xformable`.",
            explanation="`Xform`, `Sphere` et `Cylinder` héritent tous de `Xformable` : `Set`, `Ball` et `Pole` répondent `True`. `Scope` hérite de `Imageable` sans passer par `Xformable` : `Lights` répond `False`. C'est la différence entre un Scope et un Xform : le premier regroupe, le second regroupe et se transforme.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `Lights` missing from the list?",
                "A Scope inherits from Imageable and skips Xformable.",
                [
                    "Traverse skips the prims of type Scope.",
                    "Lights has no child on this stage.",
                    "DefinePrim creates the prim after the end of Traverse.",
                    "A prim with no attribute written in the file answers False to IsA.",
                    "IsA answers False for a prim whose parent is a prim of type Xform.",
                ],
            ),
            card="`prim.IsA(Class)` answers `True` if the {{violet:type}} of the prim is that class or inherits from it. A Scope does not inherit from `Xformable`.",
            explanation="`Xform`, `Sphere` and `Cylinder` all inherit from `Xformable`: `Set`, `Ball` and `Pole` answer `True`. `Scope` inherits from `Imageable` and skips `Xformable`: `Lights` answers `False`. That is the difference between a Scope and an Xform: the first one groups, the second one groups and can be transformed.",
        ),
    ),
    api_question(
        id="schemas-apply",
        level=2,
        source="practice",
        figure="apiSchema",
        code=APPLY,
        decoys=[
            "Sphere ['VisibilityAPI'] 0",
            "VisibilityAPI ['Sphere'] 3",
            "Sphere ['Sphere'] 3",
            "VisibilityAPI [] 0",
            "Sphere ['VisibilityAPI'] 1",
            "VisibilityAPI ['VisibilityAPI'] 3",
            "Sphere ['Sphere', 'VisibilityAPI'] 3",
        ],
        truths=[
            'len(balle.GetAppliedSchemas()) == 1',
            'balle.IsA(UsdGeom.Sphere) == True',
            'balle.HasAPI(UsdGeom.VisibilityAPI) == True',
            'balle.HasAttribute("guideVisibility") == True',
        ],
        falsehoods=[
            'len(balle.GetAppliedSchemas()) == 0',
            'balle.IsA(UsdGeom.VisibilityAPI) == True',
            'balle.HasAPI(UsdGeom.VisibilityAPI) == False',
            'balle.HasAttribute("radius") == False',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `GetTypeName()` rend-il encore `Sphere` ?",
                "Un API schema s'ajoute à côté du type sans le changer.",
                [
                    "Apply a échoué sans lever la moindre erreur.",
                    "Le type se met à jour au prochain export du fichier.",
                    "GetTypeName rend le type lu avant le premier appel de Apply.",
                    "VisibilityAPI hérite de Sphere dans l'arbre des schémas de UsdGeom.",
                    "Un prim créé par DefinePrim garde son type même après SetTypeName.",
                ],
            ),
            card="`Apply` inscrit l'API schema sur le {{or:prim}} : il garde son {{violet:type}} et gagne les {{orange:attributs}} de l'API schema.",
            explanation="`UsdGeom.VisibilityAPI.Apply(balle)` inscrit `VisibilityAPI` dans la liste `apiSchemas` de `Ball`. Le {{violet:type}} du prim reste `Sphere` : un API schema s'ajoute à côté du type. Il apporte trois {{orange:attributs}} : `guideVisibility`, `proxyVisibility` et `renderVisibility`. `GetAppliedSchemas()` liste les API schemas reçus.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `GetTypeName()` still return `Sphere`?",
                "An API schema is added next to the type without changing it.",
                [
                    "Apply failed without raising any error.",
                    "The type is updated at the next export of the file.",
                    "GetTypeName returns the type read before the first call of Apply.",
                    "VisibilityAPI inherits from Sphere in the tree of UsdGeom schemas.",
                    "A prim created by DefinePrim keeps its type even after SetTypeName.",
                ],
            ),
            card="`Apply` records the API schema on the {{or:prim}}: it keeps its {{violet:type}} and gains the {{orange:attributes}} of the API schema.",
            explanation="`UsdGeom.VisibilityAPI.Apply(balle)` records `VisibilityAPI` in the `apiSchemas` list of `Ball`. The {{violet:type}} of the prim is still `Sphere`: an API schema is added next to the type. It brings three {{orange:attributes}}: `guideVisibility`, `proxyVisibility` and `renderVisibility`. `GetAppliedSchemas()` lists the API schemas received.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="schemas-rien-ecrit",
        level=3,
        source="practice",
        figure="schemaObject",
        code=RIEN_ECRIT.replace("  # 1.0 False", ""),
        checks=['rayon.Get() == 1.0', 'rayon.HasAuthoredValue() == False', '("radius" in stage.GetRootLayer().ExportToString()) == False'],
        explanation_code=RIEN_ECRIT,
        fr=statements(
            context="Le graphiste construit l'objet `sphere`, puis cherche la ligne `radius` dans le fichier exporté. Elle n'y est pas.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi le fichier n'écrit pas `radius`. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le script lit le fallback du schéma Sphere.",
                "Construire l'objet sphere laisse le fichier inchangé.",
                "Un appel à Set sur rayon écrirait la ligne dans le fichier.",
                "GetRadiusAttr rend le même attribut que GetAttribute avec le nom radius.",
            ],
            falsehoods=[
                "Le script écrit un rayon de 1 dans le fichier.",
                "Construire l'objet sphere efface la ligne du rayon.",
                "Le fichier écrit le rayon sous le nom de la classe Sphere.",
                "Un appel à Get sur rayon écrirait la ligne dans le fichier.",
                "Le rayon manque car Ball est invalide pour la classe Sphere.",
                "L'objet sphere garde le rayon pour lui tant que le script ne l'exporte pas.",
                "GetRadiusAttr crée un attribut neuf que le prim Ball ne connaît pas encore.",
            ],
            card="`Classe(prim)` et `Get…Attr()` n'écrivent rien. Le {{ciel:fichier}} reçoit une ligne au `Set`.",
            explanation="`UsdGeom.Sphere(balle)` construit un objet Python : rien n'est écrit dans le {{ciel:fichier}}. `GetRadiusAttr()` rend l'{{orange:attribut}} `radius` du prim, le même que `balle.GetAttribute(\"radius\")`. `Get()` lit le fallback du schéma, `1.0`, et `HasAuthoredValue()` vaut `False`. La ligne `double radius` apparaît après un `Set`.",
        ),
        en=statements(
            context="The artist builds the `sphere` object, then looks for the `radius` line in the exported file. It is not there.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the file does not write `radius`. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The script reads the fallback of the Sphere schema.",
                "Building the sphere object leaves the file unchanged.",
                "A call to Set on rayon would write the line to the file.",
                "GetRadiusAttr returns the attribute that GetAttribute finds as radius.",
            ],
            falsehoods=[
                "The script writes a radius of 1 to the file.",
                "Building the sphere object erases the line of the radius.",
                "The file writes the radius under the name of the Sphere class.",
                "A call to Get on rayon would write the line to the file.",
                "The radius is missing because Ball is invalid for the Sphere class.",
                "The sphere object keeps the radius to itself until the script exports it.",
                "GetRadiusAttr creates a new attribute that the prim Ball does not know yet.",
            ],
            card="`Class(prim)` and `Get…Attr()` write nothing. The {{ciel:file}} gets a line at `Set`.",
            explanation="`UsdGeom.Sphere(balle)` builds a Python object: nothing is written to the {{ciel:file}}. `GetRadiusAttr()` returns the `radius` {{orange:attribute}} of the prim, the same one as `balle.GetAttribute(\"radius\")`. `Get()` reads the fallback of the schema, `1.0`, and `HasAuthoredValue()` is `False`. The `double radius` line shows up after a `Set`.",
        ),
    ),
    question(
        id="schemas-scope",
        level=3,
        source="practice",
        figure="schemaTree",
        code=SCOPE.replace("  # False True", ""),
        checks=['bool(xform) == False', 'lumieres.IsA(UsdGeom.Imageable) == True', 'lumieres.GetTypeName() == "Scope"'],
        explanation_code=SCOPE,
        fr=statements(
            context="Le graphiste veut déplacer le groupe `Lights` d'un bloc. L'objet `xform` est invalide.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi `xform` est invalide. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Lights est un prim de type Scope dans ce stage.",
                "Un Scope hérite de Imageable et non de Xformable.",
                "Un groupe de type Xform aurait donné un objet valide.",
                "L'objet est invalide car le type de Lights n'hérite pas de Xformable.",
            ],
            falsehoods=[
                "Lights est un prim sans type dans ce stage.",
                "Un Scope hérite de Xformable et non de Imageable.",
                "Un groupe de type Xform aurait donné un objet invalide.",
                "L'objet est invalide car Lights n'a pas encore d'enfant.",
                "L'objet est invalide car Define rend un objet que GetPrim détruit.",
                "L'objet devient valide dès que Lights reçoit un attribut de visibilité.",
                "Un Scope devient un Xformable quand son parent est un prim de type Xform.",
            ],
            card="Un `Scope` regroupe des {{or:prims}} sans transformation : il n'hérite pas de `Xformable`. Pour un groupe qui se déplace, le {{violet:type}} est `Xform`.",
            explanation="`Lights` est de {{violet:type}} `Scope`. Dans l'arbre des schémas, `Scope` hérite de `Imageable` : il a une visibilité, pas de transformation. `UsdGeom.Xformable(lumieres)` rend donc un objet invalide, et `bool(xform)` vaut `False`. Pour déplacer le groupe d'un bloc, il faut le créer avec le type `Xform`.",
        ),
        en=statements(
            context="The artist wants to move the `Lights` group as a whole. The `xform` object is invalid.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why `xform` is invalid. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Lights is a prim of type Scope on this stage.",
                "A Scope inherits from Imageable and not from Xformable.",
                "A group of type Xform would have given a valid object.",
                "The object is invalid because Lights does not inherit from Xformable.",
            ],
            falsehoods=[
                "Lights is a prim with no type on this stage.",
                "A Scope inherits from Xformable and not from Imageable.",
                "A group of type Xform would have given an invalid object.",
                "The object is invalid because Lights has no child yet.",
                "The object is invalid because Define returns an object GetPrim destroys.",
                "The object becomes valid as soon as Lights gets a visibility attribute.",
                "A Scope becomes an Xformable when its parent is a prim of type Xform.",
            ],
            card="A `Scope` groups {{or:prims}} with no transform: it does not inherit from `Xformable`. For a group that moves, the {{violet:type}} is `Xform`.",
            explanation="`Lights` is of {{violet:type}} `Scope`. In the tree of schemas, `Scope` inherits from `Imageable`: it has a visibility, no transform. So `UsdGeom.Xformable(lumieres)` returns an invalid object, and `bool(xform)` is `False`. To move the group as a whole, create it with the type `Xform`.",
        ),
    ),
]
