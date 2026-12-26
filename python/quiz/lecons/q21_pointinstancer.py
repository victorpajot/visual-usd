"""Quiz de la leçon 21, « PointInstancer ».

Niveau 1 : reconnaître ce qu'est un PointInstancer, ce que portent ses tableaux, ce qu'est une copie.
Niveau 2 : prédire le nombre de copies et de prims, le prototype de chaque copie, le masque des copies visibles.
Niveau 3 : diagnostiquer des tableaux de tailles différentes, une copie cachée par son rang alors que des ids sont écrits.
"""

from quiz.model import API, api_question, question, statements

LESSON = "pointinstancer"

ENTETE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
forest = UsdGeom.PointInstancer.Define(stage, "/Forest")
pine = UsdGeom.Cone.Define(stage, "/Forest/Pine")
oak = UsdGeom.Sphere.Define(stage, "/Forest/Oak")
prototypes = forest.CreatePrototypesRel()
prototypes.SetTargets([pine.GetPath(), oak.GetPath()])
forest.CreateProtoIndicesAttr([0, 0, 1, 0])
forest.CreatePositionsAttr([(0, 0, 0), (2, 0, 0), (4, 0, 0), (6, 0, 0)])
time = Usd.TimeCode.Default()
"""

COMPTES = ENTETE + """prims = len(list(stage.Traverse()))
targets = prototypes.GetTargets()
print(forest.GetInstanceCount(), prims, len(targets))
"""

QUEL_PROTOTYPE = ENTETE + """indices = forest.GetProtoIndicesAttr().Get()
targets = prototypes.GetTargets()
names = [targets[index].name for index in indices]
print(names)
"""

MASQUE = ENTETE + """forest.CreateIdsAttr([10, 11, 12, 13])
forest.CreateInvisibleIdsAttr([2, 12])
mask = list(forest.ComputeMaskAtTime(time))
print(mask, forest.GetInstanceCount())
"""

TAILLES = ENTETE + """forest.GetProtoIndicesAttr().Set([0, 0, 1, 0, 1])
matrices = forest.ComputeInstanceTransformsAtTime(time, time)
positions = forest.GetPositionsAttr().Get()
print(forest.GetInstanceCount(), len(positions), len(matrices))  # 5 4 0
"""

PAR_RANG = ENTETE + """forest.CreateIdsAttr([10, 11, 12, 13])
forest.CreateInvisibleIdsAttr([2])
mask = list(forest.ComputeMaskAtTime(time))
print(mask)  # []
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="pointinstancer-prim",
        level=1,
        source="concept",
        figure="onePrim",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un PointInstancer est vraie ?", "Une seule de ces phrases décrit correctement un PointInstancer. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un PointInstancer est fausse ?",
            truths=[
                "Un PointInstancer est un seul prim du stage.",
                "Une copie est une ligne dans les tableaux du prim.",
                "Le nombre de copies est la longueur de protoIndices.",
                "Ajouter des copies ne change pas le nombre de prims du stage.",
            ],
            falsehoods=[
                "Une copie est un prim de plus dans le stage.",
                "Le stage compte un prim par copie du PointInstancer.",
                "Une copie est une reference vers le prim de son prototype.",
                "Le nombre de copies est celui des prototypes du prim.",
                "Un PointInstancer est un layer que le stage charge à la demande.",
                "Ajouter des copies ajoute autant de prims sous le PointInstancer.",
            ],
            card="Un PointInstancer est un seul {{or:prim}} qui place beaucoup de copies. Une copie est une ligne dans ses tableaux, pas un prim.",
            explanation="Un PointInstancer est un {{or:prim}} comme un autre. Ses copies ne sont pas des prims : chacune est une ligne dans ses tableaux, `protoIndices`, `positions`, `scales`. La longueur de `protoIndices` donne le nombre de copies. Passer de cinq copies à cinq mille allonge les tableaux, sans ajouter un prim au stage.",
        ),
        en=statements(
            prompts=["Which of these statements about a PointInstancer is true?", "Only one of these sentences describes a PointInstancer correctly. Which one?"],
            reverse="Which of these statements about a PointInstancer is false?",
            truths=[
                "A PointInstancer is a single prim of the stage.",
                "A copy is a row in the arrays of the prim.",
                "The number of copies is the length of protoIndices.",
                "Adding copies does not change the number of prims of the stage.",
            ],
            falsehoods=[
                "A copy is one more prim in the stage.",
                "The stage has one prim per copy of the PointInstancer.",
                "A copy is a reference to the prim of its prototype.",
                "The number of copies is the one of the prototypes of the prim.",
                "A PointInstancer is a layer that the stage loads on demand when it opens.",
                "Adding copies adds as many prims under the PointInstancer of the stage.",
            ],
            card="A PointInstancer is a single {{or:prim}} that places many copies. A copy is a row in its arrays, not a prim.",
            explanation="A PointInstancer is a {{or:prim}} like any other. Its copies are not prims: each one is a row in its arrays, `protoIndices`, `positions`, `scales`. The length of `protoIndices` gives the number of copies. Going from five copies to five thousand makes the arrays longer, without adding a prim to the stage.",
        ),
    ),
    question(
        id="pointinstancer-tableaux",
        level=1,
        source="concept",
        figure="arrays",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les propriétés d'un PointInstancer est vraie ?", "Une seule de ces phrases décrit correctement les propriétés d'un PointInstancer. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les propriétés d'un PointInstancer est fausse ?",
            truths=[
                "La relationship prototypes désigne des prims.",
                "Le tableau protoIndices donne le rang du prototype de chaque copie.",
                "Les tableaux positions et scales portent une valeur par copie.",
                "L'ordre des cibles de prototypes fixe le rang de chacune.",
            ],
            falsehoods=[
                "Le tableau protoIndices porte des paths.",
                "La relationship prototypes porte la position de chaque copie.",
                "Le tableau positions porte une valeur par prototype.",
                "Le tableau protoIndices donne l'id de chaque copie du prim.",
                "L'ordre des cibles de prototypes est sans effet sur les copies du prim.",
                "Un prototype est un fichier que le PointInstancer charge pour chaque copie.",
            ],
            card="`prototypes` est une relationship : elle désigne les prims à copier. `protoIndices` donne à chaque copie le rang de son prototype ; `positions` et `scales` la placent.",
            explanation="`prototypes` est une relationship : une propriété qui désigne des prims par leur {{vert:path}}. L'ordre de ses cibles leur donne un rang. `protoIndices` porte, pour chaque copie, le rang du prototype qu'elle montre. `positions`, `orientations` et `scales` portent une valeur par copie : même rang, même copie.",
        ),
        en=statements(
            prompts=["Which of these statements about the properties of a PointInstancer is true?", "Only one of these sentences describes the properties of a PointInstancer correctly. Which one?"],
            reverse="Which of these statements about the properties of a PointInstancer is false?",
            truths=[
                "The prototypes relationship points at prims.",
                "The protoIndices array gives the rank of the prototype of each copy.",
                "The positions and scales arrays hold one value per copy.",
                "The order of the targets of prototypes sets the rank of each one.",
            ],
            falsehoods=[
                "The protoIndices array holds some paths.",
                "The prototypes relationship holds the position of each copy.",
                "The positions array holds one value per prototype.",
                "The protoIndices array gives the id of each copy of the prim.",
                "The order of the targets of prototypes has no effect on the copies of the prim.",
                "A prototype is a file that the PointInstancer loads again for each copy.",
            ],
            card="`prototypes` is a relationship: it points at the prims to copy. `protoIndices` gives each copy the rank of its prototype; `positions` and `scales` place it.",
            explanation="`prototypes` is a relationship: a property that points at prims by their {{vert:path}}. The order of its targets gives them a rank. `protoIndices` holds, for each copy, the rank of the prototype it shows. `positions`, `orientations` and `scales` hold one value per copy: same rank, same copy.",
        ),
    ),
    question(
        id="pointinstancer-copie",
        level=1,
        source="concept",
        figure="noPath",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur une copie d'un PointInstancer est vraie ?", "Une seule de ces phrases décrit correctement une copie d'un PointInstancer. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur une copie d'un PointInstancer est fausse ?",
            truths=[
                "Une copie n'a pas de path dans le stage.",
                "Une copie se désigne par son rang ou par son id.",
                "L'attribut invisibleIds cache les copies dont il nomme l'id.",
                "Sans ids écrits l'id d'une copie est son rang dans les tableaux.",
            ],
            falsehoods=[
                "Une copie a un prim spec bien à elle.",
                "Une copie se désigne par le path de son prototype.",
                "L'attribut invisibleIds retire les copies des tableaux.",
                "Une copie reçoit ses propres opinions dans un over.",
                "Sans ids écrits une copie ne peut pas être cachée par l'attribut invisibleIds.",
                "Une copie cachée change le rang des copies qui la suivent dans les tableaux.",
            ],
            card="Une copie n'a pas de {{vert:path}} : elle se désigne par son rang, ou par son id. `invisibleIds` cache les copies qu'il nomme.",
            explanation="Une copie n'est pas un prim : elle n'a ni {{vert:path}} ni opinions à elle. Elle se désigne par son rang dans les tableaux, ou par son id quand `ids` est écrit ; sans `ids`, son id est son rang. `invisibleIds` liste les ids à ne pas dessiner : la copie garde sa ligne dans les tableaux, et les autres gardent leur rang.",
        ),
        en=statements(
            prompts=["Which of these statements about a copy of a PointInstancer is true?", "Only one of these sentences describes a copy of a PointInstancer correctly. Which one?"],
            reverse="Which of these statements about a copy of a PointInstancer is false?",
            truths=[
                "A copy has no path of its own in the stage.",
                "A copy is referred to by its rank or by its id.",
                "The invisibleIds attribute hides the copies whose id it names.",
                "With no ids written the id of a copy is its rank in the arrays.",
            ],
            falsehoods=[
                "A copy has a prim spec of its own.",
                "A copy is referred to by the path of its prototype.",
                "The invisibleIds attribute removes the copies from the arrays.",
                "A copy receives its own opinions in an over.",
                "With no ids written a copy cannot be hidden by the invisibleIds attribute.",
                "A hidden copy changes the rank of the copies that follow it in the arrays.",
            ],
            card="A copy has no {{vert:path}}: it is referred to by its rank, or by its id. `invisibleIds` hides the copies it names.",
            explanation="A copy is not a prim: it has neither a {{vert:path}} nor opinions of its own. It is referred to by its rank in the arrays, or by its id when `ids` is written; without `ids`, its id is its rank. `invisibleIds` lists the ids not to draw: the copy keeps its row in the arrays, and the others keep their rank.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="pointinstancer-comptes",
        level=2,
        source="practice",
        figure="onePrim",
        code=COMPTES,
        decoys=["4 7 2", "2 3 4", "4 5 2", "3 4 2", "4 3 4", "2 7 2", "3 3 2"],
        truths=[
            'forest.GetInstanceCount() > prims',
            'len(targets) == prims - 1',
            'stage.GetPrimAtPath("/Forest/Pine").IsValid()',
            'len(forest.GetPositionsAttr().Get()) == 4',
        ],
        falsehoods=[
            'forest.GetInstanceCount() < prims',
            'len(targets) == prims + 1',
            'stage.GetPrimAtPath("/Forest/Pine_1").IsValid()',
            'len(forest.GetPositionsAttr().Get()) == 2',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le stage compte-t-il moins de prims que de copies ?",
                "Les copies sont des lignes dans les tableaux de Forest et non des prims.",
                [
                    "Traverse ne rend pas les prims de type Cone.",
                    "Les copies sont rangées dans un layer que Traverse ne lit pas.",
                    "Traverse s'arrête au PointInstancer et ne rend pas ses descendants.",
                    "Les copies d'un même prototype sont comptées comme un prim par le stage.",
                    "Le stage compte les copies visibles et la forêt en cache une par défaut.",
                ],
            ),
            card="`GetInstanceCount()` rend le nombre de copies : la longueur de `protoIndices`. Le stage, lui, ne compte que le PointInstancer et ses prototypes.",
            explanation="`protoIndices` porte quatre valeurs : quatre copies. `Traverse()` rend trois prims : Forest, et ses deux prototypes Pine et Oak, qui sont des prims ordinaires. `prototypes` a deux cibles. Les copies ne sont nulle part dans l'arbre.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the stage have fewer prims than copies?",
                "The copies are rows in the arrays of Forest and not prims.",
                [
                    "Traverse does not return the prims of type Cone.",
                    "The copies are stored in a layer that Traverse does not read.",
                    "Traverse stops at the PointInstancer and does not return its descendants.",
                    "The copies of the same prototype are counted as one prim by the stage.",
                    "The stage counts the visible copies and the forest hides one by default.",
                ],
            ),
            card="`GetInstanceCount()` returns the number of copies: the length of `protoIndices`. The stage itself only has the PointInstancer and its prototypes.",
            explanation="`protoIndices` holds four values: four copies. `Traverse()` returns three prims: Forest, and its two prototypes Pine and Oak, which are ordinary prims. `prototypes` has two targets. The copies are nowhere in the tree.",
        ),
    ),
    api_question(
        id="pointinstancer-quel-prototype",
        level=2,
        source="practice",
        figure="arrays",
        code=QUEL_PROTOTYPE,
        decoys=[
            "['Pine', 'Pine', 'Pine', 'Oak']",
            "['Oak', 'Oak', 'Pine', 'Oak']",
            "['Pine', 'Oak', 'Pine', 'Oak']",
            "['Pine', 'Oak', 'Pine', 'Pine']",
            "['Oak', 'Pine', 'Pine', 'Pine']",
            "['Pine', 'Oak', 'Oak', 'Pine']",
            "['Pine', 'Pine', 'Oak', 'Oak']",
        ],
        truths=[
            'names.count("Oak") == 1',
            'targets[0].name == "Pine"',
            'len(names) == forest.GetInstanceCount()',
            'targets[indices[2]] == oak.GetPath()',
        ],
        falsehoods=[
            'names.count("Oak") == 2',
            'targets[0].name == "Oak"',
            'len(names) == len(prototypes.GetTargets())',
            'targets[indices[1]] == oak.GetPath()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi la troisième copie montre-t-elle `Oak` ?",
                "Le tableau protoIndices y porte le rang un et Oak est la deuxième cible.",
                [
                    "Oak est le dernier prim défini sous Forest par le script.",
                    "La troisième position est celle que le prim Oak occupe dans le stage.",
                    "Les copies passent d'un prototype à l'autre à chaque rang impair des tableaux.",
                    "Oak est une Sphere et la troisième copie demande une Sphere par son type.",
                    "Le tableau protoIndices y porte l'id de la copie et Oak porte cet id.",
                ],
            ),
            card="`protoIndices[k]` est le rang, dans les cibles de `prototypes`, du prim que la copie de rang `k` montre.",
            explanation="Les cibles de `prototypes` sont, dans l'ordre, Pine puis Oak : Pine a le rang zéro, Oak le rang un. `protoIndices` vaut `[0, 0, 1, 0]` : les deux premières copies et la dernière montrent Pine, la troisième montre Oak.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the third copy show `Oak`?",
                "The protoIndices array holds the rank one there and Oak is the second target.",
                [
                    "Oak is the last prim defined under Forest by the script.",
                    "The third position is the one that the prim Oak occupies in the stage.",
                    "The copies go from one prototype to the other at each odd rank of the arrays.",
                    "Oak is a Sphere and the third copy asks for a Sphere through its type.",
                    "The protoIndices array holds the id of the copy there and Oak holds that id.",
                ],
            ),
            card="`protoIndices[k]` is the rank, among the targets of `prototypes`, of the prim that the copy of rank `k` shows.",
            explanation="The targets of `prototypes` are, in order, Pine then Oak: Pine has rank zero, Oak rank one. `protoIndices` is `[0, 0, 1, 0]`: the first two copies and the last one show Pine, the third one shows Oak.",
        ),
    ),
    api_question(
        id="pointinstancer-masque",
        level=2,
        source="practice",
        figure="noPath",
        code=MASQUE,
        decoys=[
            "[True, True, False, False] 4",
            "[True, True, False, True] 3",
            "[True, True, True, True] 4",
            "[True, True, False, False] 2",
            "[False, True, False, True] 4",
            "[True, True, True, False] 4",
            "[True, False, False, True] 3",
        ],
        truths=[
            'mask.count(True) == 3',
            'len(mask) == forest.GetInstanceCount()',
            'len(forest.GetPositionsAttr().Get()) == 4',
            'list(forest.GetIdsAttr().Get())[2] == 12',
        ],
        falsehoods=[
            'mask.count(True) == 2',
            'len(mask) < forest.GetInstanceCount()',
            'len(forest.GetPositionsAttr().Get()) == 3',
            'list(forest.GetIdsAttr().Get())[2] == 2',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi une seule copie est-elle cachée par deux valeurs de `invisibleIds` ?",
                "Douze est l'id de la troisième copie et pas une copie ne porte l'id deux.",
                [
                    "L'attribut invisibleIds ne lit que la dernière de ses valeurs.",
                    "Deux et douze désignent la même copie par son rang puis par son id.",
                    "Une copie cachée par deux valeurs redevient visible et la suivante est cachée.",
                    "La première valeur de invisibleIds est le nombre de copies que le prim cache.",
                    "Deux est un rang et ComputeMaskAtTime ne lit un rang que sans tableau positions.",
                ],
            ),
            card="`invisibleIds` nomme des ids. Quand `ids` est écrit, ce sont ses valeurs qui comptent, pas le rang des copies.",
            explanation="`ids` donne aux copies les ids dix, onze, douze et treize. `invisibleIds` nomme deux et douze : douze est l'id de la troisième copie, cachée ; deux n'est l'id d'aucune copie, et ne cache rien. Le masque garde une valeur par copie, et `GetInstanceCount()` compte toujours quatre copies.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is a single copy hidden by two values of `invisibleIds`?",
                "Twelve is the id of the third copy and not one copy holds the id two.",
                [
                    "The invisibleIds attribute reads its last value and no other.",
                    "Two and twelve refer to the same copy by its rank then by its id.",
                    "A copy hidden by two values becomes visible again and the next one is hidden.",
                    "The first value of invisibleIds is the number of copies that the prim hides.",
                    "Two is a rank and ComputeMaskAtTime reads a rank when there is no positions array.",
                ],
            ),
            card="`invisibleIds` names ids. When `ids` is written, its values are what counts, not the rank of the copies.",
            explanation="`ids` gives the copies the ids ten, eleven, twelve and thirteen. `invisibleIds` names two and twelve: twelve is the id of the third copy, hidden; two is the id of no copy, and hides nothing. The mask keeps one value per copy, and `GetInstanceCount()` still counts four copies.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="pointinstancer-tailles",
        level=3,
        source="practice",
        figure="arrays",
        code=TAILLES.replace("  # 5 4 0", ""),
        checks=['forest.GetInstanceCount() == 5', 'len(positions) == 4', 'len(matrices) == 0', 'len(prototypes.GetTargets()) == 2'],
        explanation_code=TAILLES,
        fr=statements(
            context="Le script ajoute une cinquième copie à la forêt. Plus une seule copie n'est dessinée.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi la forêt n'est plus dessinée. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le tableau positions porte quatre valeurs pour cinq copies.",
                "La cinquième copie n'a pas de position dans le tableau.",
                "Le calcul des matrices ne rend rien quand positions est trop court.",
                "Ajouter une cinquième valeur à positions redonne une matrice par copie.",
            ],
            falsehoods=[
                "Le tableau protoIndices porte quatre valeurs.",
                "Le rang un écrit dans protoIndices ne désigne pas de prototype.",
                "La forêt compte quatre copies et le script en demande cinq.",
                "Set remplace les positions des copies par celles des prototypes.",
                "Une cinquième copie demande une troisième cible dans la relationship prototypes.",
                "Le tableau protoIndices ne se modifie plus une fois positions écrit sur le prim.",
            ],
            card="Les tableaux d'un PointInstancer vont ensemble : `positions` doit porter une valeur par copie, autant que `protoIndices`.",
            explanation="`protoIndices` passe à cinq valeurs : cinq copies. `positions` en porte toujours quatre. Les tableaux ne s'accordent plus : `ComputeInstanceTransformsAtTime` avertit, « found [4] positions, but expected [5] », et ne rend aucune matrice. Une copie de plus, c'est une valeur de plus dans chaque tableau.",
        ),
        en=statements(
            context="The script adds a fifth copy to the forest. Not a single copy is drawn any more.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the forest is no longer drawn. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The positions array holds four values for five copies.",
                "The fifth copy has no position of its own in the array.",
                "The computation of the matrices returns nothing when positions is too short.",
                "Adding a fifth value to positions gives one matrix per copy again.",
            ],
            falsehoods=[
                "The protoIndices array still holds four values.",
                "The rank one written in protoIndices points at no prototype.",
                "The forest has four copies and the script asks for five.",
                "Set replaces the positions of the copies with those of the prototypes.",
                "A fifth copy asks for a third target in the prototypes relationship of the forest.",
                "The protoIndices array cannot be edited once positions is written on the prim.",
            ],
            card="The arrays of a PointInstancer go together: `positions` has to hold one value per copy, as many as `protoIndices`.",
            explanation="`protoIndices` goes to five values: five copies. `positions` still holds four. The arrays no longer agree: `ComputeInstanceTransformsAtTime` warns, \"found [4] positions, but expected [5]\", and returns no matrix. One more copy is one more value in each array.",
        ),
    ),
    question(
        id="pointinstancer-par-rang",
        level=3,
        source="code",
        figure="noPath",
        code=PAR_RANG.replace("  # []", ""),
        checks=['mask == []', 'list(forest.GetIdsAttr().Get())[2] == 12', 'list(forest.GetInvisibleIdsAttr().Get()) == [2]', 'forest.GetInstanceCount() == 4'],
        explanation_code=PAR_RANG,
        fr=statements(
            context="Le script veut cacher la troisième copie de la forêt. Elle reste visible.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi la copie reste visible. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "L'attribut invisibleIds nomme des ids et non des rangs.",
                "La troisième copie de la forêt porte l'id douze.",
                "Le script cache l'id deux et pas une copie ne le porte.",
                "Sans le tableau ids la valeur deux aurait caché la troisième copie.",
            ],
            falsehoods=[
                "La troisième copie porte ici l'id deux.",
                "L'attribut invisibleIds nomme le rang des copies à cacher.",
                "Le tableau ids rend visibles les quatre copies du prim.",
                "La méthode ComputeMaskAtTime ne lit pas l'attribut invisibleIds.",
                "L'attribut invisibleIds attend le path du prototype de la copie à cacher.",
                "Une copie se cache par sa visibility et invisibleIds cache les prototypes.",
            ],
            card="Dès que `ids` est écrit, `invisibleIds` nomme ses valeurs : le rang d'une copie ne la désigne plus.",
            explanation="Sans `ids`, l'id d'une copie est son rang, et `[2]` cacherait la troisième. Mais le script écrit `ids` : la troisième copie porte l'id douze. `invisibleIds = [2]` nomme un id que pas une copie ne porte : rien n'est caché, et `ComputeMaskAtTime` rend alors une liste vide. Pour cacher cette copie, `invisibleIds` doit valoir `[12]`.",
        ),
        en=statements(
            context="The script wants to hide the third copy of the forest. It stays visible.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the copy stays visible. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The invisibleIds attribute names ids and not ranks.",
                "The third copy of the forest holds the id twelve.",
                "The script hides the id two and not one copy holds it.",
                "Without the ids array the value two would have hidden the third copy.",
            ],
            falsehoods=[
                "The third copy still holds the id two.",
                "The invisibleIds attribute names the rank of the copies to hide.",
                "The ids array makes the four copies of the prim visible.",
                "The ComputeMaskAtTime method does not read the invisibleIds attribute.",
                "The invisibleIds attribute expects the path of the prototype of a hidden copy.",
                "A copy is hidden through its visibility and invisibleIds hides the prototypes.",
            ],
            card="As soon as `ids` is written, `invisibleIds` names its values: the rank of a copy no longer refers to it.",
            explanation="Without `ids`, the id of a copy is its rank, and `[2]` would hide the third one. But the script writes `ids`: the third copy holds the id twelve. `invisibleIds = [2]` names an id that not one copy holds: nothing is hidden, and `ComputeMaskAtTime` then returns an empty list. To hide this copy, `invisibleIds` has to be `[12]`.",
        ),
    ),
]
