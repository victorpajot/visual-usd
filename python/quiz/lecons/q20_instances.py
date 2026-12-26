"""Quiz de la leçon 20, « Instances ».

Niveau 1 : reconnaître ce qu'est une instance, ce que valent ses descendants, ce qui lui reste propre.
Niveau 2 : prédire le nombre de prototypes, ce que le stage parcourt, la valeur lue sous une instance.
Niveau 3 : diagnostiquer une écriture sur un instance proxy, un prim instanceable sans arc de composition.
"""

from quiz.model import API, api_question, question, statements

LESSON = "instances"

ENTETE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
UsdGeom.Xform.Define(stage, "/Chair")
UsdGeom.Cube.Define(stage, "/Chair/Seat")
UsdGeom.Cylinder.Define(stage, "/Chair/Leg")
chaises = []
for nom in ["A", "B", "C"]:
    chaise = stage.DefinePrim("/Room/" + nom)
    chaise.GetReferences().AddInternalReference("/Chair")
    chaises.append(chaise)
"""

PROTOTYPES = ENTETE + """chaises[0].SetInstanceable(True)
chaises[1].SetInstanceable(True)
prototypes = stage.GetPrototypes()
print(len(prototypes), chaises[0].IsInstance(), chaises[2].IsInstance())
"""

PARCOURS = ENTETE + """chaises[0].SetInstanceable(True)
chaises[1].SetInstanceable(True)
court = len(list(stage.Traverse()))
tout = Usd.TraverseInstanceProxies()
complet = len(list(stage.Traverse(tout)))
print(court, complet, len(chaises[0].GetChildren()))
"""

OPINION = ENTETE + """siege = UsdGeom.Cube.Get(stage, "/Room/A/Seat")
siege.GetSizeAttr().Set(4)
avant = siege.GetSizeAttr().Get()
chaises[0].SetInstanceable(True)
siege = UsdGeom.Cube.Get(stage, "/Room/A/Seat")
print(avant, siege.GetSizeAttr().Get(), siege.GetPrim().IsInstanceProxy())
"""

ECRITURE = """
from pxr import Tf, Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
UsdGeom.Xform.Define(stage, "/Chair")
UsdGeom.Cube.Define(stage, "/Chair/Seat")
chaise = stage.DefinePrim("/Room/A")
chaise.GetReferences().AddInternalReference("/Chair")
chaise.SetInstanceable(True)
siege = UsdGeom.Cube.Get(stage, "/Room/A/Seat")
try:
    siege.GetSizeAttr().Set(4)
    ecrit = True
except Tf.ErrorException:
    ecrit = False
print(ecrit, siege.GetSizeAttr().Get())  # False 2.0
"""

SANS_ARC = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
piece = UsdGeom.Xform.Define(stage, "/Room").GetPrim()
UsdGeom.Cube.Define(stage, "/Room/Seat")
UsdGeom.Cylinder.Define(stage, "/Room/Leg")
piece.SetInstanceable(True)
prototypes = stage.GetPrototypes()
print(piece.IsInstanceable(), piece.IsInstance(), len(prototypes))  # True False 0
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="instances-instance",
        level=1,
        source="concept",
        figure="shared",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur une instance est vraie ?", "Une seule de ces phrases décrit correctement une instance. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur une instance est fausse ?",
            truths=[
                "Une instance lit ses descendants dans un prototype.",
                "Deux instances faites des mêmes arcs partagent un prototype.",
                "Un prim devient une instance par instanceable et par un arc de composition.",
                "Le prototype est composé une fois pour les instances qui le partagent.",
            ],
            falsehoods=[
                "Une instance copie son asset dans le plan.",
                "Une instance compose pour elle ses propres descendants dans le stage.",
                "Deux instances partagent un prototype dès qu'elles ont le même parent.",
                "Un prim devient une instance dès qu'il porte une reference.",
                "Le prototype d'une instance est le fichier que sa reference nomme dans le plan.",
                "Une instance est un prim sans type que le stage ajoute sous le root à l'ouverture.",
            ],
            card="Une {{or:instance}} est un prim `instanceable` qui porte un arc de composition. Elle lit ses descendants dans un {{or:prototype}}, partagé avec les instances faites des mêmes arcs.",
            explanation="`instanceable = true` sur un prim qui porte un arc de composition, une reference par exemple, en fait une {{or:instance}}. Ses descendants ne sont pas composés pour elle : le stage les compose une fois, dans un {{or:prototype}}, pour toutes les instances faites des mêmes arcs. Une reference seule ne suffit pas, et deux instances qui visent deux assets ont deux prototypes.",
        ),
        en=statements(
            prompts=["Which of these statements about an instance is true?", "Only one of these sentences describes an instance correctly. Which one?"],
            reverse="Which of these statements about an instance is false?",
            truths=[
                "An instance reads its descendants in a prototype.",
                "Two instances made of the same arcs share a prototype.",
                "A prim becomes an instance through instanceable and a composition arc.",
                "The prototype is composed once for the instances that share it.",
            ],
            falsehoods=[
                "An instance copies its asset into the shot.",
                "An instance composes its own descendants for itself in the stage.",
                "Two instances share a prototype as soon as they have the same parent.",
                "A prim becomes an instance as soon as it holds a reference.",
                "The prototype of an instance is the file that its reference names in the shot.",
                "An instance is a prim with no type that the stage adds under the root on opening.",
            ],
            card="An {{or:instance}} is an `instanceable` prim that holds a composition arc. It reads its descendants in a {{or:prototype}}, shared with the instances made of the same arcs.",
            explanation="`instanceable = true` on a prim that holds a composition arc, a reference for example, makes it an {{or:instance}}. Its descendants are not composed for it: the stage composes them once, in a {{or:prototype}}, for all the instances made of the same arcs. A reference alone is not enough, and two instances that target two assets have two prototypes.",
        ),
    ),
    question(
        id="instances-proxies",
        level=1,
        source="concept",
        figure="readOnly",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les descendants d'une instance est vraie ?", "Une seule de ces phrases décrit correctement les descendants d'une instance. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les descendants d'une instance est fausse ?",
            truths=[
                "Un instance proxy se lit comme un prim du stage.",
                "Écrire sur un instance proxy lève une erreur.",
                "Une opinion écrite sous une instance n'est plus lue par le stage.",
                "Traverse sans option s'arrête aux instances et laisse leurs descendants.",
            ],
            falsehoods=[
                "Un instance proxy n'a pas de path à lui.",
                "Un instance proxy se modifie comme un prim du stage.",
                "Une opinion écrite sous une instance passe avant le prototype.",
                "Traverse sans option rend les descendants des instances.",
                "GetPrimAtPath ne rend rien pour le path d'un descendant d'une instance du stage.",
                "Les descendants d'une instance sont retirés du stage et ne sont plus dessinés.",
            ],
            card="Un descendant d'une {{or:instance}} se lit comme un prim, en instance proxy. Rien ne s'écrit sur lui, et une opinion écrite sous l'instance n'est plus lue.",
            explanation="Les descendants d'une {{or:instance}} viennent du prototype. Le stage les rend à leur path sous l'instance, comme instance proxies : leur type, leurs attributs et leur position se lisent. Écrire sur l'un d'eux lève une erreur, et une opinion déjà écrite sous l'instance n'est plus lue. `Traverse()` s'arrête aux instances ; `Usd.TraverseInstanceProxies()` ajoute leurs descendants.",
        ),
        en=statements(
            prompts=["Which of these statements about the descendants of an instance is true?", "Only one of these sentences describes the descendants of an instance correctly. Which one?"],
            reverse="Which of these statements about the descendants of an instance is false?",
            truths=[
                "An instance proxy reads like a prim of the stage.",
                "Writing on an instance proxy raises an error.",
                "An opinion written under an instance is no longer read by the stage.",
                "Traverse with no option stops at the instances and leaves their descendants.",
            ],
            falsehoods=[
                "An instance proxy has no path of its own.",
                "An instance proxy is edited like a prim of the stage.",
                "An opinion written under an instance comes before the prototype.",
                "Traverse with no option returns the descendants of the instances.",
                "GetPrimAtPath returns nothing for the path of a descendant of an instance of the stage.",
                "The descendants of an instance are removed from the stage and are no longer drawn.",
            ],
            card="A descendant of an {{or:instance}} reads like a prim, as an instance proxy. Nothing is written on it, and an opinion written under the instance is no longer read.",
            explanation="The descendants of an {{or:instance}} come from the prototype. The stage returns them at their path under the instance, as instance proxies: their type, their attributes and their position can be read. Writing on one of them raises an error, and an opinion already written under the instance is no longer read. `Traverse()` stops at the instances; `Usd.TraverseInstanceProxies()` adds their descendants.",
        ),
    ),
    question(
        id="instances-propre",
        level=1,
        source="concept",
        figure="own",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur ce qu'une instance garde pour elle est vraie ?", "Une seule de ces phrases décrit correctement ce qui reste propre à une instance. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce qu'une instance garde pour elle est fausse ?",
            truths=[
                "Une instance garde sa propre position dans le plan.",
                "La visibility écrite sur une instance reste lue.",
                "Deux instances d'un même prototype peuvent être placées à deux endroits.",
                "Repasser instanceable à False rend au prim ses propres descendants.",
            ],
            falsehoods=[
                "Une instance n'a pas d'attribut à elle.",
                "Deux instances d'un prototype ont la même position.",
                "La position d'une instance est écrite dans son prototype.",
                "Une opinion écrite sur le prim d'une instance est refusée.",
                "Repasser instanceable à False efface les opinions écrites sous le prim dans le plan.",
                "Changer la position d'une instance déplace les instances qui partagent son prototype.",
            ],
            card="Ce qui est écrit sur le prim d'une {{or:instance}} reste lu : sa position, sa visibility. Seuls ses descendants sont partagés.",
            explanation="Le prototype ne contient que les descendants. Le prim de l'{{or:instance}} garde ses propres opinions : ses xformOps, sa visibility. Deux instances d'un même prototype se placent donc où elles veulent. Pour changer les descendants d'une seule, `SetInstanceable(False)` lui rend les siens : les opinions écrites sous elle sont lues de nouveau.",
        ),
        en=statements(
            prompts=["Which of these statements about what an instance keeps for itself is true?", "Only one of these sentences describes what stays specific to an instance correctly. Which one?"],
            reverse="Which of these statements about what an instance keeps for itself is false?",
            truths=[
                "An instance keeps its own position in the shot.",
                "The visibility written on an instance is still read.",
                "Two instances of the same prototype can be placed in two locations.",
                "Switching instanceable back to False gives the prim its own descendants.",
            ],
            falsehoods=[
                "An instance has no attribute of its own.",
                "Two instances of a prototype have the same position.",
                "The position of an instance is written in its prototype.",
                "An opinion written on the prim of an instance is refused.",
                "Switching instanceable back to False erases the opinions written under the prim.",
                "Changing the position of an instance moves the instances that share its prototype.",
            ],
            card="What is written on the prim of an {{or:instance}} is still read: its position, its visibility. Its descendants alone are shared.",
            explanation="The prototype holds the descendants and nothing else. The prim of the {{or:instance}} keeps its own opinions: its xformOps, its visibility. Two instances of the same prototype therefore sit where they want. To change the descendants of a single one, `SetInstanceable(False)` gives it back its own: the opinions written under it are read again.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="instances-prototypes",
        level=2,
        source="practice",
        figure="shared",
        code=PROTOTYPES,
        decoys=["2 True False", "1 True True", "3 True True", "0 False False", "2 True True", "1 False False", "3 True False"],
        truths=[
            'chaises[1].IsInstance() is True',
            'not chaises[2].IsInstanceable()',
            'len(prototypes[0].GetInstances()) == 2',
            'chaises[0].GetPrototype() == prototypes[0]',
        ],
        falsehoods=[
            'chaises[1].IsInstance() is False',
            'not chaises[0].IsInstanceable()',
            'len(prototypes[0].GetInstances()) == 3',
            'chaises[2].GetPrototype() == prototypes[0]',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le stage ne compte-t-il qu'un prototype ?",
                "A et B sont instanceable et sont faites de la même reference.",
                [
                    "Un stage compte un prototype par layer de son layer stack.",
                    "Les trois chaises ont le même parent et le partagent.",
                    "Le prototype est le prim Chair que les chaises référencent.",
                    "GetPrototypes rend le premier prototype et laisse les suivants de côté.",
                    "C est la seule instance du stage et les deux autres chaises la lisent.",
                ],
            ),
            card="`stage.GetPrototypes()` rend les prototypes du stage : un par groupe d'instances faites des mêmes arcs. `prim.IsInstance()` dit si un prim en lit un.",
            explanation="A et B portent `instanceable = true` et la même reference vers `/Chair` : ce sont deux instances, qui partagent un prototype. C porte la même reference, mais pas `instanceable` : elle compose ses propres descendants, et `IsInstance()` rend `False`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the stage have a single prototype?",
                "A and B are instanceable and are made of the same reference.",
                [
                    "A stage has one prototype per layer of its layer stack.",
                    "The three chairs have the same parent and share it.",
                    "The prototype is the prim Chair that the chairs reference.",
                    "GetPrototypes returns the first prototype and leaves the next ones out.",
                    "C is the single instance of the stage and the two other chairs read it.",
                ],
            ),
            card="`stage.GetPrototypes()` returns the prototypes of the stage: one per group of instances made of the same arcs. `prim.IsInstance()` tells whether a prim reads one.",
            explanation="A and B hold `instanceable = true` and the same reference to `/Chair`: they are two instances, which share one prototype. C holds the same reference, but not `instanceable`: it composes its own descendants, and `IsInstance()` returns `False`.",
        ),
    ),
    api_question(
        id="instances-parcours",
        level=2,
        source="practice",
        figure="readOnly",
        code=PARCOURS,
        decoys=["13 13 0", "9 13 2", "13 9 0", "9 9 0", "7 13 0", "13 13 2", "11 13 0"],
        truths=[
            'len(stage.GetPrototypes()) == 1',
            'len(chaises[2].GetChildren()) == 2',
            'stage.GetPrimAtPath("/Room/A/Seat").IsValid()',
            'stage.GetPrimAtPath("/Room/A/Leg").IsInstanceProxy()',
        ],
        falsehoods=[
            'len(stage.GetPrototypes()) == 2',
            'len(chaises[2].GetChildren()) == 0',
            'not stage.GetPrimAtPath("/Room/A/Seat").IsValid()',
            'stage.GetPrimAtPath("/Room/C/Leg").IsInstanceProxy()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Traverse()` rend-il moins de prims que le parcours complet ?",
                "Il s'arrête aux instances A et B et ne rend pas leurs descendants.",
                [
                    "Il ne rend pas les prims sans type comme Room et ses enfants.",
                    "Il ne rend pas les prims qui portent une reference vers Chair.",
                    "Il retire du stage les descendants des prims instanceable.",
                    "Il compte une seule fois les prims qui portent le même nom sous Room.",
                    "Il s'arrête au premier prim instanceable et ne rend pas les prims qui le suivent.",
                ],
            ),
            card="`stage.Traverse()` s'arrête aux instances. `stage.Traverse(Usd.TraverseInstanceProxies())` parcourt aussi leurs descendants, les instance proxies.",
            explanation="Le stage compte treize prims : Chair et ses deux enfants, Room, et trois chaises de deux enfants. A et B sont des instances : `Traverse()` ne rend pas leurs quatre descendants, et `GetChildren()` rend une liste vide. Avec `Usd.TraverseInstanceProxies()`, le parcours les rend, en instance proxies.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Traverse()` return fewer prims than the full traversal?",
                "It stops at the instances A and B and does not return their descendants.",
                [
                    "It does not return the prims with no type such as Room and its children.",
                    "It does not return the prims that hold a reference to Chair.",
                    "It removes the descendants of the instanceable prims from the stage.",
                    "It counts once the prims that hold the same name under Room.",
                    "It stops at the first instanceable prim and does not return the prims that follow it.",
                ],
            ),
            card="`stage.Traverse()` stops at the instances. `stage.Traverse(Usd.TraverseInstanceProxies())` also traverses their descendants, the instance proxies.",
            explanation="The stage has thirteen prims: Chair and its two children, Room, and three chairs of two children. A and B are instances: `Traverse()` does not return their four descendants, and `GetChildren()` returns an empty list. With `Usd.TraverseInstanceProxies()`, the traversal returns them, as instance proxies.",
        ),
    ),
    api_question(
        id="instances-opinion",
        level=2,
        source="practice",
        figure="readOnly",
        code=OPINION,
        decoys=["4.0 4.0 True", "2.0 2.0 True", "4.0 4.0 False", "4.0 2.0 False", "2.0 4.0 True", "4.0 None True", "2.0 2.0 False"],
        truths=[
            'not chaises[1].IsInstance()',
            'chaises[0].IsInstance() is True',
            'len(stage.GetPrototypes()) == 1',
            'avant != siege.GetSizeAttr().Get()',
        ],
        falsehoods=[
            'chaises[1].IsInstance() is True',
            'chaises[0].IsInstance() is False',
            'len(stage.GetPrototypes()) == 0',
            'avant == siege.GetSizeAttr().Get()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi la taille de `Seat` change-t-elle après `SetInstanceable(True)` ?",
                "L'opinion écrite sous A n'est plus lue et Seat est celui du prototype.",
                [
                    "SetInstanceable efface les attributs du prim.",
                    "SetInstanceable remet chaque attribut du stage à son fallback.",
                    "Le prototype garde la plus petite des valeurs écrites sous ses instances.",
                    "La taille écrite sous A est déplacée dans le prototype que les chaises partagent.",
                    "Seat est recréé sans type et son attribut size rend la valeur d'un Cube vide.",
                ],
            ),
            card="Une instance ne lit plus les opinions écrites sous elle : ses descendants ont les valeurs du prototype.",
            explanation="`Set(4)` écrit une opinion sous `/Room/A` : avant, `Seat` a la taille quatre. Dès que A est une instance, ses descendants sont ceux du prototype, composés sans les opinions écrites sous A : `Seat` retrouve le fallback de `size`. L'opinion reste dans le layer ; elle serait lue de nouveau avec `SetInstanceable(False)`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the size of `Seat` change after `SetInstanceable(True)`?",
                "The opinion written under A is no longer read and Seat is the one of the prototype.",
                [
                    "SetInstanceable erases the attributes of the prim.",
                    "SetInstanceable resets each attribute of the stage to its fallback.",
                    "The prototype keeps the smallest of the values written under its instances.",
                    "The size written under A is moved into the prototype that the chairs share.",
                    "Seat is created again with no type and its size attribute returns the value of an empty Cube.",
                ],
            ),
            card="An instance no longer reads the opinions written under it: its descendants have the values of the prototype.",
            explanation="`Set(4)` writes an opinion under `/Room/A`: before, `Seat` has the size four. As soon as A is an instance, its descendants are those of the prototype, composed without the opinions written under A: `Seat` gets the fallback of `size` back. The opinion stays in the layer; it would be read again with `SetInstanceable(False)`.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="instances-ecriture",
        level=3,
        source="practice",
        figure="readOnly",
        code=ECRITURE.replace("  # False 2.0", ""),
        checks=['ecrit is False', 'siege.GetSizeAttr().Get() == 2', 'siege.GetPrim().IsInstanceProxy()', 'chaise.IsInstance()'],
        explanation_code=ECRITURE,
        fr=statements(
            context="Le script veut agrandir le siège de la chaise A. La taille de Seat ne change pas.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi la taille ne change pas. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Seat est un instance proxy sous la chaise A.",
                "Écrire sur un instance proxy lève une erreur.",
                "La chaise A est une instance et lit Seat dans son prototype.",
                "Sans SetInstanceable le script écrirait la taille sous la chaise A.",
            ],
            falsehoods=[
                "Le Cube Seat n'a pas d'attribut size.",
                "Set attend ici une taille écrite sous la forme d'un double.",
                "La taille est écrite mais le prototype passe avant elle.",
                "La chaise A porte une reference et une reference se lit sans se modifier.",
                "Le script devait écrire la taille avec Get avant de la lire avec Set.",
                "Un stage en mémoire refuse les opinions écrites après une reference interne.",
            ],
            card="Rien ne s'écrit sur un instance proxy : `Set` y lève `Tf.ErrorException`.",
            explanation="`SetInstanceable(True)` fait de la chaise A une instance : `Seat` est un instance proxy, lu dans le prototype. `Set(4)` lève `Tf.ErrorException`, « authoring to an instance proxy is not allowed », et rien n'est écrit. Pour agrandir ce siège seulement, la chaise A ne doit pas être instanceable.",
        ),
        en=statements(
            context="The script wants to make the seat of chair A bigger. The size of Seat does not change.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the size does not change. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Seat is an instance proxy under the chair A.",
                "Writing on an instance proxy raises an error.",
                "Chair A is an instance and reads Seat in its prototype.",
                "Without SetInstanceable the script would write the size under chair A.",
            ],
            falsehoods=[
                "The Cube Seat has no size attribute.",
                "Set expects here a size written in the form of a double.",
                "The size is written but the prototype comes before it.",
                "Chair A holds a reference and a reference is read without being edited.",
                "The script had to write the size with Get before reading it with Set.",
                "A stage in memory refuses the opinions written after an internal reference.",
            ],
            card="Nothing is written on an instance proxy: `Set` raises `Tf.ErrorException` there.",
            explanation="`SetInstanceable(True)` makes chair A an instance: `Seat` is an instance proxy, read in the prototype. `Set(4)` raises `Tf.ErrorException`, \"authoring to an instance proxy is not allowed\", and nothing is written. To make this seat alone bigger, chair A cannot be instanceable.",
        ),
    ),
    question(
        id="instances-sans-arc",
        level=3,
        source="code",
        figure="shared",
        code=SANS_ARC.replace("  # True False 0", ""),
        checks=['piece.IsInstanceable()', 'not piece.IsInstance()', 'len(prototypes) == 0', 'len(piece.GetChildren()) == 2'],
        explanation_code=SANS_ARC,
        fr=statements(
            context="Le script veut que Room partage ses descendants par un prototype. Le stage ne compte pas de prototype.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi le stage n'a pas de prototype. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le prim Room ne porte pas d'arc de composition.",
                "Room est instanceable sans être une instance.",
                "Une instance a besoin d'un arc de composition comme une reference.",
                "Les enfants de Room sont écrits sous lui et restent les siens.",
            ],
            falsehoods=[
                "Room n'est pas instanceable dans ce stage.",
                "Room est une instance dont le prototype est vide.",
                "SetInstanceable devait être appelé avant de définir Seat.",
                "Un prim de type Xform ne peut pas devenir une instance.",
                "Un prototype apparaît au premier Save du stage et pas avant cet appel.",
                "Le stage range le prototype sous Room où GetPrototypes ne le voit pas.",
            ],
            card="`instanceable` seul ne fait pas une instance : il faut aussi un arc de composition, dont le prototype reprend le contenu.",
            explanation="`SetInstanceable(True)` écrit la métadonnée, et `IsInstanceable()` rend `True`. Mais Room ne porte pas d'arc de composition : ses enfants sont écrits sous lui, dans le layer, et rien ne peut être partagé. `IsInstance()` rend `False`, et le stage n'a pas de prototype. Une instance partage ce qu'un arc lui apporte : une reference, un payload, un inherit.",
        ),
        en=statements(
            context="The script wants Room to share its descendants through a prototype. The stage has no prototype.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the stage has no prototype. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The prim Room holds no composition arc.",
                "Room is instanceable without being an instance.",
                "An instance needs a composition arc such as a reference.",
                "The children of Room are written under it and stay its own.",
            ],
            falsehoods=[
                "Room is not instanceable in this stage.",
                "Room is an instance whose prototype is empty.",
                "SetInstanceable had to be called before defining Seat.",
                "A prim of type Xform cannot become an instance.",
                "A prototype appears at the first Save of the stage and not before it.",
                "The stage stores the prototype under Room where GetPrototypes misses it.",
            ],
            card="`instanceable` alone does not make an instance: a composition arc is also needed, whose content the prototype takes.",
            explanation="`SetInstanceable(True)` writes the metadata, and `IsInstanceable()` returns `True`. But Room holds no composition arc: its children are written under it, in the layer, and nothing can be shared. `IsInstance()` returns `False`, and the stage has no prototype. An instance shares what an arc brings to it: a reference, a payload, an inherit.",
        ),
    ),
]
