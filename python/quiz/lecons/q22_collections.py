"""Quiz de la leçon 22, « Collections ».

Niveau 1 : reconnaître ce qu'est une collection, ce que disent includes et excludes, ce que règle expansionRule.
Niveau 2 : prédire les membres d'une inclusion, d'une exclusion, d'une collection en explicitOnly.
Niveau 3 : diagnostiquer une requête calculée trop tôt, une inclusion placée sous une exclusion.
"""

from quiz.model import API, api_question, question, statements

LESSON = "collections"

ENTETE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
ville = UsdGeom.Xform.Define(stage, "/City").GetPrim()
UsdGeom.Xform.Define(stage, "/City/Cars")
UsdGeom.Cube.Define(stage, "/City/Cars/Bus")
UsdGeom.Cube.Define(stage, "/City/Cars/Taxi")
UsdGeom.Xform.Define(stage, "/City/Trees")
UsdGeom.Cone.Define(stage, "/City/Trees/Oak")
wet = Usd.CollectionAPI.Apply(ville, "wet")
"""

MEMBRES = ENTETE + """wet.IncludePath("/City/Cars")
query = wet.ComputeMembershipQuery()
membres = Usd.CollectionAPI.ComputeIncludedPaths(query, stage)
cibles = wet.GetIncludesRel().GetTargets()
print(len(membres), len(cibles))
"""

EXCLUSION = ENTETE + """wet.IncludePath("/City")
wet.ExcludePath("/City/Cars")
query = wet.ComputeMembershipQuery()
paths = ["/City/Cars/Bus", "/City/Trees/Oak", "/City"]
print([query.IsPathIncluded(path) for path in paths])
"""

EXPLICITE = ENTETE + """wet.IncludePath("/City/Cars")
wet.IncludePath("/City/Trees/Oak")
wet.CreateExpansionRuleAttr(Usd.Tokens.explicitOnly)
query = wet.ComputeMembershipQuery()
membres = Usd.CollectionAPI.ComputeIncludedPaths(query, stage)
print(len(membres), query.IsPathIncluded("/City/Cars/Bus"))
"""

REQUETE = ENTETE + """wet.IncludePath("/City/Cars")
query = wet.ComputeMembershipQuery()
wet.IncludePath("/City/Trees")
print(query.IsPathIncluded("/City/Trees/Oak"))  # False
"""

SOUS_EXCLUSION = ENTETE + """wet.IncludePath("/City")
wet.ExcludePath("/City/Cars")
wet.IncludePath("/City/Cars/Taxi")
query = wet.ComputeMembershipQuery()
paths = ["/City/Cars/Taxi", "/City/Cars/Bus"]
print([query.IsPathIncluded(path) for path in paths])  # [True, False]
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="collections-liste",
        level=1,
        source="concept",
        figure="named",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur une collection est vraie ?", "Une seule de ces phrases décrit correctement une collection. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur une collection est fausse ?",
            truths=[
                "Une collection est une liste nommée de prims.",
                "Une collection est portée par un prim du stage.",
                "Une collection désigne des prims sans changer leur path.",
                "Un prim peut porter plusieurs collections de noms différents.",
            ],
            falsehoods=[
                "Une collection est un layer du stage.",
                "Une collection est le parent des prims qu'elle contient.",
                "Un prim membre d'une collection change de path.",
                "Une collection copie ses membres sous son prim.",
                "Une collection est un fichier que le stage charge quand un prim le demande.",
                "Un prim qui porte une collection ne peut pas en recevoir une deuxième.",
            ],
            card="Une collection est une liste nommée de {{or:prims}}, portée par un prim. Elle désigne ses membres sans les déplacer.",
            explanation="Une collection est une liste nommée de {{or:prims}}. Elle s'écrit sur un prim, par l'API schema `CollectionAPI`, qui s'applique plusieurs fois : un prim porte autant de collections qu'il veut, chacune sous son nom. Ses membres restent où ils sont, avec leur {{vert:path}} : la collection les désigne, sans les contenir.",
        ),
        en=statements(
            prompts=["Which of these statements about a collection is true?", "Only one of these sentences describes a collection correctly. Which one?"],
            reverse="Which of these statements about a collection is false?",
            truths=[
                "A collection is a named list of prims.",
                "A collection is held by a prim of the stage.",
                "A collection points at prims without changing their path.",
                "A prim can hold several collections with different names.",
            ],
            falsehoods=[
                "A collection is a layer of the stage.",
                "A collection is the parent of the prims it contains.",
                "A prim that is a member of a collection changes path.",
                "A collection copies its members under its prim.",
                "A collection is a file that the stage loads when a prim asks for it.",
                "A prim that holds a collection cannot receive a second one.",
            ],
            card="A collection is a named list of {{or:prims}}, held by a prim. It points at its members without moving them.",
            explanation="A collection is a named list of {{or:prims}}. It is written on a prim, through the `CollectionAPI` API schema, which is applied several times: a prim holds as many collections as it wants, each under its name. Its members stay where they are, with their {{vert:path}}: the collection points at them, without containing them.",
        ),
    ),
    question(
        id="collections-relationships",
        level=1,
        source="concept",
        figure="inOut",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur `includes` et `excludes` est vraie ?", "Une seule de ces phrases décrit correctement `includes` et `excludes`. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur `includes` et `excludes` est fausse ?",
            truths=[
                "La relationship includes désigne les prims inclus.",
                "Inclure un prim inclut aussi ses descendants.",
                "La relationship excludes retire des prims de la collection.",
                "Un prim exclu sort de la collection avec ses descendants.",
            ],
            falsehoods=[
                "Inclure un prim le change de parent.",
                "La relationship excludes supprime des prims du stage.",
                "Un prim exclu devient invisible dans le stage.",
                "La relationship includes porte le nom des prims.",
                "Exclure un prim retire aussi son parent de la collection qui l'inclut.",
                "La relationship includes désigne les fichiers que la collection charge.",
            ],
            card="`includes` désigne ce qui entre dans la collection, descendants compris. `excludes` en retire une partie.",
            explanation="Deux relationships décrivent une collection. `includes` désigne des prims par leur {{vert:path}} : chacun entre dans la collection, avec ses descendants. `excludes` désigne ce qui en sort, descendants compris. Ni l'une ni l'autre ne touche aux prims : rien n'est déplacé, caché ou supprimé.",
        ),
        en=statements(
            prompts=["Which of these statements about `includes` and `excludes` is true?", "Only one of these sentences describes `includes` and `excludes` correctly. Which one?"],
            reverse="Which of these statements about `includes` and `excludes` is false?",
            truths=[
                "The includes relationship points at the included prims.",
                "Including a prim also includes its descendants.",
                "The excludes relationship removes prims from the collection.",
                "An excluded prim leaves the collection with its descendants.",
            ],
            falsehoods=[
                "Including a prim changes its parent.",
                "The excludes relationship deletes prims from the stage.",
                "An excluded prim becomes invisible in the stage.",
                "The includes relationship holds the name of the prims.",
                "Excluding a prim also removes its parent from the collection that includes it.",
                "The includes relationship points at the files that the collection loads.",
            ],
            card="`includes` points at what enters the collection, descendants included. `excludes` removes a part of it.",
            explanation="Two relationships describe a collection. `includes` points at prims by their {{vert:path}}: each one enters the collection, with its descendants. `excludes` points at what leaves it, descendants included. Neither of them touches the prims: nothing is moved, hidden or deleted.",
        ),
    ),
    question(
        id="collections-regle",
        level=1,
        source="concept",
        figure="howFar",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur `expansionRule` est vraie ?", "Une seule de ces phrases décrit correctement `expansionRule`. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur `expansionRule` est fausse ?",
            truths=[
                "Sans valeur écrite la règle est expandPrims.",
                "La règle expansionRule dit jusqu'où va une inclusion.",
                "Avec expandPrims les descendants d'un prim inclus sont membres.",
                "Avec explicitOnly les descendants d'un prim inclus restent dehors.",
            ],
            falsehoods=[
                "Sans valeur écrite la collection est vide.",
                "Sans valeur écrite la règle est explicitOnly.",
                "La règle expansionRule dit quels prims sont exclus.",
                "Avec explicitOnly les descendants d'un prim inclus sont membres.",
                "Avec expandPrims les ancêtres d'un prim inclus deviennent membres de la collection.",
                "La règle expansionRule se choisit à part pour chaque cible de la relationship includes.",
            ],
            card="`expansionRule` dit jusqu'où va une inclusion : `expandPrims`, le fallback, prend les descendants ; `explicitOnly` s'arrête au prim nommé.",
            explanation="`expansionRule` est un attribut de la collection : une seule règle pour toutes ses inclusions. Son fallback, `expandPrims`, étend chaque inclusion aux descendants du prim nommé. `explicitOnly` ne retient que les prims nommés. `expandPrimsAndProperties` ajoute les propriétés des descendants.",
        ),
        en=statements(
            prompts=["Which of these statements about `expansionRule` is true?", "Only one of these sentences describes `expansionRule` correctly. Which one?"],
            reverse="Which of these statements about `expansionRule` is false?",
            truths=[
                "With no value written the rule is expandPrims.",
                "The expansionRule rule says how far an inclusion goes.",
                "With expandPrims the descendants of an included prim are members.",
                "With explicitOnly the descendants of an included prim stay outside.",
            ],
            falsehoods=[
                "With no value written the collection is empty.",
                "With no value written the rule is explicitOnly.",
                "The expansionRule rule says which prims are excluded.",
                "With explicitOnly the descendants of an included prim are members.",
                "With expandPrims the ancestors of an included prim become members of the collection.",
                "The expansionRule rule is chosen separately for each target of the includes relationship.",
            ],
            card="`expansionRule` says how far an inclusion goes: `expandPrims`, the fallback, takes the descendants; `explicitOnly` stops at the named prim.",
            explanation="`expansionRule` is an attribute of the collection: a single rule for all its inclusions. Its fallback, `expandPrims`, extends each inclusion to the descendants of the named prim. `explicitOnly` keeps the named prims and nothing else. `expandPrimsAndProperties` adds the properties of the descendants.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="collections-membres",
        level=2,
        source="practice",
        figure="named",
        code=MEMBRES,
        decoys=["1 1", "2 1", "3 3", "2 2", "1 3", "5 1", "3 2"],
        truths=[
            'query.IsPathIncluded("/City/Cars/Bus")',
            'query.IsPathIncluded("/City/Cars/Taxi")',
            'not query.IsPathIncluded("/City/Trees")',
            'not query.IsPathIncluded("/City/Trees/Oak")',
        ],
        falsehoods=[
            'query.IsPathIncluded("/City/Trees/Oak")',
            'not query.IsPathIncluded("/City/Cars")',
            'not query.IsPathIncluded("/City/Cars/Bus")',
            'not query.IsPathIncluded("/City/Cars/Taxi")',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Bus` et `Taxi` sont-ils membres alors que le script ne les nomme pas ?",
                "Inclure Cars inclut ses descendants avec la règle expandPrims.",
                [
                    "Apply inclut les prims de type Cube du stage.",
                    "Bus et Taxi sont les premiers prims que le stage définit.",
                    "ComputeIncludedPaths rend les prims du stage sans lire la collection.",
                    "Une collection posée sur City contient les prims placés sous City.",
                    "Le script inclut Cars et IncludePath écrit un path par descendant dans includes.",
                ],
            ),
            card="`IncludePath` écrit une cible dans `includes`. Avec la règle `expandPrims`, le prim nommé entre dans la collection avec ses descendants.",
            explanation="`includes` n'a qu'une cible, `/City/Cars`. Rien n'écrit `expansionRule` : la règle est son fallback, `expandPrims`, qui étend l'inclusion aux descendants. `ComputeIncludedPaths` rend donc Cars, Bus et Taxi : trois membres pour une cible. Trees et Oak ne sont sous aucun path inclus.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why are `Bus` and `Taxi` members when the script does not name them?",
                "Including Cars includes its descendants with the expandPrims rule.",
                [
                    "Apply includes the prims of type Cube of the stage.",
                    "Bus and Taxi are the first prims that the stage defines.",
                    "ComputeIncludedPaths returns the prims of the stage without reading the collection.",
                    "A collection put on City contains the prims placed under City.",
                    "The script includes Cars and IncludePath writes one path per descendant in includes.",
                ],
            ),
            card="`IncludePath` writes one target in `includes`. With the `expandPrims` rule, the named prim enters the collection with its descendants.",
            explanation="`includes` has a single target, `/City/Cars`. Nothing writes `expansionRule`: the rule is its fallback, `expandPrims`, which extends the inclusion to the descendants. `ComputeIncludedPaths` therefore returns Cars, Bus and Taxi: three members for one target. Trees and Oak are under no included path.",
        ),
    ),
    api_question(
        id="collections-exclusion",
        level=2,
        source="practice",
        figure="inOut",
        code=EXCLUSION,
        decoys=[
            "[True, True, True]",
            "[False, False, True]",
            "[False, True, False]",
            "[True, False, True]",
            "[False, False, False]",
            "[True, True, False]",
            "[True, False, False]",
        ],
        truths=[
            'query.IsPathIncluded("/City/Trees")',
            'not query.IsPathIncluded("/City/Cars")',
            'not query.IsPathIncluded("/City/Cars/Taxi")',
            'len(wet.GetExcludesRel().GetTargets()) == 1',
        ],
        falsehoods=[
            'query.IsPathIncluded("/City/Cars")',
            'not query.IsPathIncluded("/City/Trees")',
            'query.IsPathIncluded("/City/Cars/Taxi")',
            'len(wet.GetExcludesRel().GetTargets()) == 3',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Bus` n'est-il pas membre alors que City est inclus ?",
                "Son plus proche ancêtre nommé est Cars et Cars est exclu.",
                [
                    "ExcludePath retire City de la relationship includes.",
                    "Un Cube ne peut pas être membre d'une collection.",
                    "IsPathIncluded ne répond True que pour les paths que includes nomme.",
                    "Bus est défini avant la collection et le script ne l'inclut pas ensuite.",
                    "La collection est posée sur City et ne voit pas les petits-enfants de City.",
                ],
            ),
            card="Le path nommé le plus proche décide. Sous un prim exclu, les descendants sont dehors, même si un ancêtre plus haut est inclus.",
            explanation="La collection nomme deux paths : `/City`, inclus, et `/City/Cars`, exclu. Pour Bus, le plus proche est Cars : exclu. Pour Oak, le plus proche est City : inclus. City lui-même est nommé par `includes`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `Bus` not a member when City is included?",
                "Its closest named ancestor is Cars and Cars is excluded.",
                [
                    "ExcludePath removes City from the includes relationship.",
                    "A Cube cannot be a member of a collection.",
                    "IsPathIncluded answers True for the paths that includes names and no other.",
                    "Bus is defined before the collection and the script does not include it afterwards.",
                    "The collection is put on City and does not see the grandchildren of City.",
                ],
            ),
            card="The closest named path decides. Under an excluded prim, the descendants are out, even if a higher ancestor is included.",
            explanation="The collection names two paths: `/City`, included, and `/City/Cars`, excluded. For Bus, the closest one is Cars: excluded. For Oak, the closest one is City: included. City itself is named by `includes`.",
        ),
    ),
    api_question(
        id="collections-explicite",
        level=2,
        source="practice",
        figure="howFar",
        code=EXPLICITE,
        decoys=["4 True", "4 False", "2 True", "1 False", "3 True", "3 False", "1 True"],
        truths=[
            'query.IsPathIncluded("/City/Cars")',
            'query.IsPathIncluded("/City/Trees/Oak")',
            'not query.IsPathIncluded("/City/Cars/Taxi")',
            'len(wet.GetIncludesRel().GetTargets()) == 2',
        ],
        falsehoods=[
            'not query.IsPathIncluded("/City/Cars")',
            'query.IsPathIncluded("/City/Cars/Taxi")',
            'not query.IsPathIncluded("/City/Trees/Oak")',
            'len(wet.GetIncludesRel().GetTargets()) == 4',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Bus` n'est-il pas membre alors que Cars est inclus ?",
                "La règle explicitOnly ne retient que les prims nommés par includes.",
                [
                    "Inclure Oak retire Cars de la relationship includes.",
                    "La règle explicitOnly exclut les prims de type Cube du stage.",
                    "Bus est défini avant la collection et IncludePath ne le voit pas.",
                    "CreateExpansionRuleAttr vide la relationship includes avant d'écrire la règle.",
                    "La règle explicitOnly ne garde que la dernière cible écrite dans includes.",
                ],
            ),
            card="Avec `explicitOnly`, la collection contient les prims que `includes` nomme, sans leurs descendants.",
            explanation="`includes` nomme deux paths, `/City/Cars` et `/City/Trees/Oak`. Le script écrit `explicitOnly` : une inclusion ne s'étend plus aux descendants. Cars et Oak sont membres : deux membres. Bus et Taxi, sous Cars, ne le sont pas.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `Bus` not a member when Cars is included?",
                "The explicitOnly rule keeps the prims named by includes and no other.",
                [
                    "Including Oak removes Cars from the includes relationship.",
                    "The explicitOnly rule excludes the prims of type Cube of the stage.",
                    "Bus is defined before the collection and IncludePath does not see it.",
                    "CreateExpansionRuleAttr empties the includes relationship before writing the rule.",
                    "The explicitOnly rule keeps the last target written in includes and drops the rest.",
                ],
            ),
            card="With `explicitOnly`, the collection contains the prims that `includes` names, without their descendants.",
            explanation="`includes` names two paths, `/City/Cars` and `/City/Trees/Oak`. The script writes `explicitOnly`: an inclusion no longer extends to the descendants. Cars and Oak are members: two members. Bus and Taxi, under Cars, are not.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="collections-requete",
        level=3,
        source="code",
        figure="named",
        code=REQUETE.replace("  # False", ""),
        checks=['not query.IsPathIncluded("/City/Trees/Oak")', 'wet.ComputeMembershipQuery().IsPathIncluded("/City/Trees/Oak")', 'len(wet.GetIncludesRel().GetTargets()) == 2', 'query.IsPathIncluded("/City/Cars/Bus")'],
        explanation_code=REQUETE,
        fr=statements(
            context="Le script inclut Trees dans la collection. La requête répond pourtant que Oak n'est pas membre.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique la réponse de la requête. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "La relationship includes a deux cibles.",
                "La requête est calculée avant l'inclusion de Trees.",
                "Une requête ne suit pas les changements de la collection.",
                "Recalculer la requête après la deuxième inclusion rend True pour Oak.",
            ],
            falsehoods=[
                "La relationship includes a une cible.",
                "Le deuxième IncludePath remplace la cible Cars.",
                "La collection ne peut pas inclure deux prims voisins.",
                "Oak est exclu par la règle expandPrims de la collection.",
                "La requête suit la collection et Oak est exclu par son type de prim Cone.",
                "Inclure Trees ne suffit pas car il faut aussi inclure son enfant Oak par son path.",
            ],
            card="Une requête décrit la collection au moment où elle est calculée. Après un changement, `ComputeMembershipQuery()` se rappelle.",
            explanation="`ComputeMembershipQuery()` lit la collection une fois et rend une requête. Le script la calcule quand `includes` ne nomme que Cars, puis inclut Trees : la relationship a bien deux cibles, mais la requête ne le sait pas. Rappeler `wet.ComputeMembershipQuery()` après la deuxième inclusion rend une requête où Oak est membre.",
        ),
        en=statements(
            context="The script includes Trees in the collection. Yet the query answers that Oak is not a member.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains the answer of the query. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The includes relationship has two targets.",
                "The query is computed before the inclusion of Trees.",
                "A query does not follow the changes of the collection.",
                "Recomputing the query after the second inclusion returns True for Oak.",
            ],
            falsehoods=[
                "The includes relationship has one target.",
                "The second IncludePath replaces the Cars target.",
                "The collection cannot include two sibling prims.",
                "Oak is excluded by the expandPrims rule of the collection.",
                "The query follows the collection and Oak is excluded by its Cone prim type.",
                "Including Trees is not enough because its child Oak has to be included by its path too.",
            ],
            card="A query describes the collection at the moment it is computed. After a change, `ComputeMembershipQuery()` is called again.",
            explanation="`ComputeMembershipQuery()` reads the collection once and returns a query. The script computes it when `includes` names Cars and nothing else, then includes Trees: the relationship does have two targets, but the query does not know it. Calling `wet.ComputeMembershipQuery()` again after the second inclusion returns a query where Oak is a member.",
        ),
    ),
    question(
        id="collections-sous-exclusion",
        level=3,
        source="practice",
        figure="inOut",
        code=SOUS_EXCLUSION.replace("  # [True, False]", ""),
        checks=['query.IsPathIncluded("/City/Cars/Taxi")', 'not query.IsPathIncluded("/City/Cars/Bus")', 'not query.IsPathIncluded("/City/Cars")', 'len(wet.GetIncludesRel().GetTargets()) == 2'],
        explanation_code=SOUS_EXCLUSION,
        fr=statements(
            context="Le script exclut Cars de la collection. Taxi, un enfant de Cars, est pourtant membre.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi Taxi est membre. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Taxi est nommé par la relationship includes.",
                "Le path nommé le plus proche de Taxi est Taxi lui-même.",
                "Bus suit son parent Cars que la relationship excludes nomme.",
                "Une inclusion écrite sous un prim exclu reste lue par la requête.",
            ],
            falsehoods=[
                "Taxi est nommé par la relationship excludes.",
                "Inclure Taxi retire Cars de la relationship excludes.",
                "Le dernier appel du script efface les exclusions écrites avant lui.",
                "Bus est membre comme Taxi car ils ont le même parent.",
                "Le path nommé le plus proche de Taxi est City et City est inclus par le script.",
                "Une exclusion ne vaut que pour le prim nommé et laisse ses enfants dans la collection.",
            ],
            card="Le path nommé le plus proche décide, et un path nommé décide pour lui-même : une inclusion peut se loger sous une exclusion.",
            explanation="La collection nomme trois paths : City et Taxi, inclus, et Cars, exclu. Pour chaque path, le path nommé le plus proche décide. Taxi est nommé : il décide pour lui-même, il est membre. Bus ne l'est pas : son plus proche path nommé est Cars, exclu.",
        ),
        en=statements(
            context="The script excludes Cars from the collection. Yet Taxi, a child of Cars, is a member.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why Taxi is a member. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Taxi is named by the includes relationship.",
                "The closest named path to Taxi is Taxi itself.",
                "Bus follows its parent Cars that the excludes relationship names.",
                "An inclusion written under an excluded prim is still read by the query.",
            ],
            falsehoods=[
                "Taxi is named by the excludes relationship.",
                "Including Taxi removes Cars from the excludes relationship.",
                "The last call of the script erases the exclusions written before it.",
                "Bus is a member like Taxi because they have the same parent.",
                "The closest named path to Taxi is City and City is included by the script.",
                "An exclusion holds for the named prim and leaves its children in the collection.",
            ],
            card="The closest named path decides, and a named path decides for itself: an inclusion can sit under an exclusion.",
            explanation="The collection names three paths: City and Taxi, included, and Cars, excluded. For each path, the closest named path decides. Taxi is named: it decides for itself, it is a member. Bus is not: its closest named path is Cars, excluded.",
        ),
    ),
]
