"""Un petit fichier de questions, pour les tests du générateur, de l'audit et du moteur.

Il produit tests/quiz/exemple.json (python/tests/test_quiz.py vérifie que ce fichier est à jour).
Les vraies questions des leçons sont dans python/quiz/lecons/.
"""

from quiz.model import api_question, question, statements

LESSON = "exemple"

COMPTER = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
stage.DefinePrim("/Set/Props", "Xform")
stage.DefinePrim("/Set/Props/Ball", "Sphere")
path = stage.GetPrimAtPath("/Set/Props/Ball").GetPath()
print(path.pathElementCount)
"""

FALLBACK = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
stage.DefinePrim("/Set", "Xform")
balle = stage.DefinePrim("/Set/Ball", "Sphere")
rayon = balle.GetAttribute("radius")
print(rayon.Get(), rayon.HasAuthoredValue())  # 1.0 False
"""

QUESTIONS = [
    question(
        id="exemple-prim",
        level=1,
        source="concept",
        figure="pathAndType",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les {{or:prims}} est vraie ?", "Une seule de ces phrases décrit correctement un {{or:prim}}. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les {{or:prims}} est fausse ?",
            truths=[
                "Deux prims d'un même stage n'ont jamais le même path.",
                "Le path d'un prim contient le nom de chacun de ses ancêtres.",
                "Le type d'un prim est le nom d'un schéma USD comme `Sphere`.",
                "Les enfants d'un prim sont les prims que ce prim contient.",
            ],
            falsehoods=[
                "Deux prims d'un même stage peuvent avoir le même path.",
                "Le path d'un prim ne contient que son nom et celui du parent.",
                "Le type d'un prim se déduit de la dernière partie de son path.",
                "Un prim qui a des enfants ne peut pas avoir de type.",
                "Renommer un prim ne change jamais le path de ses enfants.",
                "Le path d'un prim change toujours quand on modifie son type.",
            ],
            why=(
                "Pourquoi deux prims ne peuvent-ils pas avoir le même path ?",
                "Le path est l'adresse du prim dans l'arbre du stage.",
                [
                    "Le path est tiré au hasard à la création du prim.",
                    "Le path contient le type et diffère pour chaque prim.",
                    "Le stage renomme les prims pour les trier par nom.",
                    "Le path est le numéro de ligne du prim dans le fichier.",
                ],
            ),
            card="Un {{or:prim}} a un {{vert:path}}, son adresse unique dans le stage, et un {{violet:type}}, le nom d'un schéma.",
            explanation="Le {{vert:path}} d'un prim est fait du nom de ses ancêtres puis du sien : c'est son adresse dans l'arbre du stage, et deux prims ne peuvent pas occuper la même. Le {{violet:type}} est une information à part : le changer ne déplace pas le prim.",
        ),
        en=statements(
            prompts=["Which of these statements about {{or:prims}} is true?", "Only one of these sentences describes a {{or:prim}} correctly. Which one?"],
            reverse="Which of these statements about {{or:prims}} is false?",
            truths=[
                "Two prims on the same stage never have the same path.",
                "The path of a prim holds the name of each of its ancestors.",
                "The type of a prim is the name of a schema such as `Sphere`.",
                "The children of a prim are the prims which that prim holds.",
            ],
            falsehoods=[
                "Two prims on the same stage can share the same path.",
                "The path of a prim only holds its name and its parent's name.",
                "The type of a prim is deduced from the last part of its path.",
                "A prim that has children cannot have a type of its own.",
                "Renaming a prim never changes the path of any of its children.",
                "The path of a prim always changes when its type is edited.",
            ],
            why=(
                "Why can two prims not have the same path?",
                "The path is the address of the prim in the stage tree.",
                [
                    "The path is drawn at random when the prim is created.",
                    "The path holds the type and so differs for every prim.",
                    "The stage renames the prims to sort them by name.",
                    "The path is the line number of the prim in the file.",
                ],
            ),
            card="A {{or:prim}} has a {{vert:path}}, its unique address on the stage, and a {{violet:type}}, the name of a schema.",
            explanation="The {{vert:path}} of a prim is made of the names of its ancestors, then its own: it is its address in the stage tree, and two prims cannot sit at the same one. The {{violet:type}} is a separate piece of information: changing it does not move the prim.",
        ),
    ),
    api_question(
        id="exemple-compter",
        level=2,
        source="practice",
        figure="pathAddress",
        code=COMPTER,
        numeric=True,
        decoys=["0", "1", "2", "4", "5", "6"],
        truths=[
            'path.name == "Ball"',
            'path.pathElementCount == 3',
            'str(path.GetParentPath()) == "/Set/Props"',
            'len(list(stage.Traverse())) == 3',
        ],
        falsehoods=[
            'path.name == "/Ball"',
            'path.pathElementCount == 4',
            'str(path.GetParentPath()) == "/Set"',
        ],
        fr=dict(
            prompts=["Quel nombre ce script affiche-t-il ?", "Que vaut `path.pathElementCount` à la fin de ce script ?"],
            reverse="Après ce script, laquelle de ces comparaisons est fausse ?",
            card="`pathElementCount` compte les noms d'un {{vert:path}} : un par niveau de l'arbre.",
            explanation="`pathElementCount` compte les noms que contient le {{vert:path}}, un par `/`. `/Set/Props/Ball` en contient trois : `Set`, `Props` et `Ball`. Le root, dont le path est `/`, n'en contient aucun.",
        ),
        en=dict(
            prompts=["What number does this script print?", "What is `path.pathElementCount` at the end of this script?"],
            reverse="After this script, which of these comparisons is false?",
            card="`pathElementCount` counts the names of a {{vert:path}}: one per level of the tree.",
            explanation="`pathElementCount` counts the names held by the {{vert:path}}, one per `/`. `/Set/Props/Ball` holds three: `Set`, `Props` and `Ball`. The root, whose path is `/`, holds none.",
        ),
    ),
    question(
        id="exemple-fallback",
        level=3,
        source="practice",
        figure="schemaFallback",
        code=FALLBACK.replace("  # 1.0 False", ""),
        checks=["rayon.Get() == 1.0", "rayon.HasAuthoredValue() is False"],
        explanation_code=FALLBACK,
        fr=statements(
            context="Ce script affiche `1.0 False`, alors qu'aucune de ses lignes n'écrit de rayon.",
            prompts=["Laquelle de ces affirmations l'explique ?", "Une seule de ces affirmations sur ce script est vraie. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le `1.0` est le fallback que le schéma `Sphere` donne à `radius`.",
                "Le fichier `.usda` de ce stage n'écrit pas de valeur pour `radius`.",
                "Après un `rayon.Set(2)`, `HasAuthoredValue()` rendrait `True`.",
            ],
            falsehoods=[
                "Le `1.0` a été écrit dans le fichier par `DefinePrim`.",
                "Le `1.0` vient du prim parent `/Set`, dont Ball reprend le rayon.",
                "Le `False` signifie que ce prim n'a pas d'attribut `radius`.",
                "Sans valeur écrite, `Get()` rend `None` et Python affiche `1.0`.",
                "Le `False` vient de ce que le stage est en mémoire, sans fichier.",
                "Le `1.0` est la valeur que `GetAttribute` écrit quand il crée `radius`.",
            ],
            card="Sans valeur écrite dans le {{ciel:fichier}}, `Get()` rend le fallback du {{violet:schéma}}.",
            explanation="Le type `Sphere` est le nom d'un {{violet:schéma}}, qui apporte l'attribut `radius` et son fallback, `1.0`. Tant que le {{ciel:fichier}} n'écrit rien pour `radius`, `Get()` rend ce fallback et `HasAuthoredValue()` rend `False`. `DefinePrim` et `GetAttribute` n'écrivent aucune valeur.",
        ),
        en=statements(
            context="This script prints `1.0 False`, although none of its lines writes a radius.",
            prompts=["Which of these statements explains it?", "Only one of these statements about this script is true. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The `1.0` is the fallback the `Sphere` schema gives to `radius`.",
                "The file of this stage writes no value for `radius`.",
                "After a call to `rayon.Set(2)`, `HasAuthoredValue()` would return `True`.",
            ],
            falsehoods=[
                "The `1.0` was written into the file by `DefinePrim`.",
                "The `1.0` comes from the parent prim `/Set`, whose radius Ball reuses.",
                "The `False` means that this prim has no `radius` attribute.",
                "With no value written, `Get()` returns `None` and Python prints `1.0`.",
                "The `False` is there because the stage has no file yet.",
                "The `1.0` is the value `GetAttribute` writes when it creates `radius`.",
            ],
            card="With no value written in the {{ciel:file}}, `Get()` returns the fallback of the {{violet:schema}}.",
            explanation="The type `Sphere` is the name of a {{violet:schema}}, which brings the `radius` attribute and its fallback, `1.0`. As long as the {{ciel:file}} writes nothing for `radius`, `Get()` returns that fallback and `HasAuthoredValue()` returns `False`. `DefinePrim` and `GetAttribute` write no value.",
        ),
    ),
]
