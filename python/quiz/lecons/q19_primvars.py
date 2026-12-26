"""Quiz de la leçon 19, « Primvars et interpolation ».

Niveau 1 : reconnaître ce qu'est un primvar, ce que dit son interpolation, ce qu'un descendant reçoit.
Niveau 2 : prédire les tailles d'un mesh, l'interpolation et le nombre de valeurs, ce que rend la recherche avec héritage.
Niveau 3 : diagnostiquer un nombre de valeurs qui ne correspond pas à l'interpolation, un primvar non constant écrit sur un parent.
"""

from quiz.model import API, api_question, question, statements

LESSON = "primvars"

ENTETE = """
from pxr import Sdf, Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
decor = UsdGeom.Xform.Define(stage, "/Set")
toit = UsdGeom.Mesh.Define(stage, "/Set/Roof")
toit.CreatePointsAttr([(0, 0, 0), (2, 0, 0), (4, 0, 0), (0, 0, 2), (2, 0, 2), (4, 0, 2)])
toit.CreateFaceVertexCountsAttr([4, 4])
toit.CreateFaceVertexIndicesAttr([0, 3, 4, 1, 1, 4, 5, 2])
"""

TAILLES = ENTETE + """points = len(toit.GetPointsAttr().Get())
coins = len(toit.GetFaceVertexIndicesAttr().Get())
print(points, toit.GetFaceCount(), coins)
"""

UNE_PAR_FACE = ENTETE + """couleur = toit.CreateDisplayColorPrimvar(UsdGeom.Tokens.uniform)
couleur.Set([(1, 0, 0), (0, 0, 1)])
print(couleur.GetInterpolation(), len(couleur.Get()), couleur.GetName())
"""

HERITAGE = ENTETE + """api = UsdGeom.PrimvarsAPI(decor)
api.CreatePrimvar("dust", Sdf.ValueTypeNames.Float).Set(0.25)
recu = UsdGeom.PrimvarsAPI(toit)
trouve = recu.FindPrimvarWithInheritance("dust")
print(recu.HasPrimvar("dust"), trouve.Get(), trouve.GetInterpolation())
"""

MAUVAIS_NOMBRE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
toit = UsdGeom.Mesh.Define(stage, "/Roof")
toit.CreatePointsAttr([(0, 0, 0), (2, 0, 0), (4, 0, 0), (0, 0, 2), (2, 0, 2), (4, 0, 2)])
toit.CreateFaceVertexCountsAttr([4, 4])
toit.CreateFaceVertexIndicesAttr([0, 3, 4, 1, 1, 4, 5, 2])
couleur = toit.CreateDisplayColorPrimvar(UsdGeom.Tokens.vertex)
couleur.Set([(1, 0, 0), (0, 0, 1)])
points = len(toit.GetPointsAttr().Get())
print(couleur.GetInterpolation(), len(couleur.Get()), points)  # vertex 2 6
"""

PAS_CONSTANT = """
from pxr import Sdf, Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
decor = UsdGeom.Xform.Define(stage, "/Set")
toit = UsdGeom.Mesh.Define(stage, "/Set/Roof")
api = UsdGeom.PrimvarsAPI(decor)
poussiere = api.CreatePrimvar("dust", Sdf.ValueTypeNames.FloatArray, UsdGeom.Tokens.vertex)
poussiere.Set([0.25])
recu = UsdGeom.PrimvarsAPI(toit)
trouve = recu.FindPrimvarWithInheritance("dust")
print(bool(trouve), poussiere.GetInterpolation())  # False vertex
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="primvars-primvar",
        level=1,
        source="concept",
        figure="named",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un primvar est vraie ?", "Une seule de ces phrases décrit correctement un primvar. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un primvar est fausse ?",
            truths=[
                "Le nom d'un primvar commence par primvars.",
                "La couleur d'affichage d'un prim est un primvar.",
                "Un primvar est un attribut que le moteur de rendu transmet aux shaders.",
                "Un primvar peut porter un nom libre qu'un shader lira.",
            ],
            falsehoods=[
                "Un primvar est une métadonnée du stage.",
                "Les points d'un mesh sont un primvar de ce mesh.",
                "Un primvar est un prim placé sous la géométrie qu'il décrit.",
                "Le nom d'un primvar est choisi dans une liste que le schéma annonce.",
                "Un primvar est un attribut que le moteur de rendu ignore au moment du rendu.",
                "La couleur d'affichage d'un prim est écrite dans le kind que porte ce prim.",
            ],
            card="Un {{orange:primvar}} est un attribut du namespace `primvars:`, que le moteur de rendu transmet aux shaders. `primvars:displayColor` en est un.",
            explanation="Un {{orange:primvar}} est un attribut comme un autre dans le fichier, à ceci près : son nom commence par `primvars:`, et le moteur de rendu le transmet aux shaders. `primvars:displayColor` est la couleur d'affichage. Un primvar peut aussi porter un nom libre, qu'un shader lira. `points` et `faceVertexIndices` décrivent la géométrie : ce ne sont pas des primvars.",
        ),
        en=statements(
            prompts=["Which of these statements about a primvar is true?", "Only one of these sentences describes a primvar correctly. Which one?"],
            reverse="Which of these statements about a primvar is false?",
            truths=[
                "The name of a primvar starts with primvars.",
                "The display colour of a prim is a primvar.",
                "A primvar is an attribute that the renderer passes to the shaders.",
                "A primvar can hold a free name that a shader will read.",
            ],
            falsehoods=[
                "A primvar is a metadata of the stage.",
                "The points of a mesh are a primvar of that mesh.",
                "A primvar is a prim placed under the geometry it describes.",
                "The name of a primvar is picked from a list that the schema announces.",
                "A primvar is an attribute that the renderer ignores at render time.",
                "The display colour of a prim is written in the kind that the prim holds.",
            ],
            card="A {{orange:primvar}} is an attribute of the `primvars:` namespace, which the renderer passes to the shaders. `primvars:displayColor` is one of them.",
            explanation="A {{orange:primvar}} is an attribute like any other in the file, except that its name starts with `primvars:`, and the renderer passes it to the shaders. `primvars:displayColor` is the display colour. A primvar can also hold a free name, which a shader will read. `points` and `faceVertexIndices` describe the geometry: they are not primvars.",
        ),
    ),
    question(
        id="primvars-interpolation",
        level=1,
        source="concept",
        figure="fourWays",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur l'interpolation d'un primvar est vraie ?", "Une seule de ces phrases décrit correctement l'interpolation d'un primvar. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur l'interpolation d'un primvar est fausse ?",
            truths=[
                "Un primvar uniform porte une valeur par face du mesh.",
                "Un primvar constant porte une valeur pour le prim entier.",
                "Un primvar vertex porte une valeur par point du mesh.",
                "Un primvar faceVarying porte une valeur par coin de chaque face.",
            ],
            falsehoods=[
                "Un primvar uniform porte une valeur par point.",
                "Un primvar constant porte une valeur par face du mesh.",
                "Un primvar vertex porte une valeur par coin de chaque face.",
                "L'interpolation d'un primvar est écrite dans le type du prim qui le porte.",
                "Un primvar faceVarying porte une valeur pour le prim entier.",
                "L'interpolation dit à quel time code le primvar change de valeur.",
            ],
            card="L'interpolation d'un {{orange:primvar}} dit combien de valeurs il porte : `constant` une, `uniform` une par face, `vertex` une par point, `faceVarying` une par coin de face.",
            explanation="L'interpolation est une métadonnée du {{orange:primvar}}. `constant` : une valeur pour tout le prim. `uniform` : une par face. `vertex` : une par point, avec un dégradé entre les points. `faceVarying` : une par coin de face, si bien que deux faces voisines peuvent avoir des valeurs différentes au même point.",
        ),
        en=statements(
            prompts=["Which of these statements about the interpolation of a primvar is true?", "Only one of these sentences describes the interpolation of a primvar correctly. Which one?"],
            reverse="Which of these statements about the interpolation of a primvar is false?",
            truths=[
                "A uniform primvar holds one value per face of the mesh.",
                "A constant primvar holds one value for the whole prim.",
                "A vertex primvar holds one value per point of the mesh.",
                "A faceVarying primvar holds one value per corner of each face.",
            ],
            falsehoods=[
                "A uniform primvar holds one value per point.",
                "A constant primvar holds one value per face of the mesh.",
                "A vertex primvar holds one value per corner of each face.",
                "The interpolation of a primvar is written in the type of the prim that holds it.",
                "A faceVarying primvar holds one value for the whole prim.",
                "The interpolation states at which time code the primvar changes value.",
            ],
            card="The interpolation of a {{orange:primvar}} states how many values it holds: `constant` one, `uniform` one per face, `vertex` one per point, `faceVarying` one per face corner.",
            explanation="The interpolation is a metadata of the {{orange:primvar}}. `constant`: one value for the whole prim. `uniform`: one per face. `vertex`: one per point, with a gradient between the points. `faceVarying`: one per face corner, so that two neighbouring faces can have different values at the same point.",
        ),
    ),
    question(
        id="primvars-recu",
        level=1,
        source="concept",
        figure="received",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un primvar écrit sur un parent est vraie ?", "Une seule de ces phrases décrit correctement ce qu'un descendant reçoit. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un primvar écrit sur un parent est fausse ?",
            truths=[
                "Un primvar constant vaut pour les descendants du prim.",
                "Un primvar vertex reste sur le prim qui l'écrit.",
                "Un descendant qui écrit le même primvar garde sa propre valeur.",
                "Un primvar sans interpolation écrite est constant et passe aux descendants.",
            ],
            falsehoods=[
                "Un primvar uniform vaut pour les descendants.",
                "Un primvar constant reste sur le prim qui l'écrit.",
                "Un descendant reçoit le primvar du parent même quand il écrit le sien.",
                "Un primvar écrit sur un parent est recopié dans le fichier sous chaque enfant.",
                "Un primvar se transmet aux prims voisins qui ont le même parent.",
                "Un primvar sans interpolation écrite est vertex et reste sur le prim qui l'écrit.",
            ],
            card="Un {{orange:primvar}} `constant` écrit sur un {{or:prim}} vaut pour ses descendants, tant qu'ils n'écrivent pas le leur. Les autres interpolations restent sur leur prim.",
            explanation="Un {{orange:primvar}} `constant`, c'est une valeur pour tout un prim : elle a un sens pour ses descendants aussi, qui la reçoivent. Un descendant qui écrit le même primvar garde le sien. Une valeur par face ou par point n'a de sens que pour la géométrie qui a ces faces et ces points : `uniform`, `vertex` et `faceVarying` restent sur leur prim. Sans interpolation écrite, un primvar est `constant`.",
        ),
        en=statements(
            prompts=["Which of these statements about a primvar written on a parent is true?", "Only one of these sentences describes what a descendant receives correctly. Which one?"],
            reverse="Which of these statements about a primvar written on a parent is false?",
            truths=[
                "A constant primvar holds for the descendants of the prim.",
                "A vertex primvar stays on the prim that writes it.",
                "A descendant that writes the same primvar keeps its own value.",
                "A primvar with no written interpolation is constant and passes to the descendants.",
            ],
            falsehoods=[
                "A uniform primvar holds for the descendants.",
                "A constant primvar stays on the prim that writes it.",
                "A descendant receives the primvar of the parent even when it writes its own.",
                "A primvar written on a parent is copied again in the file under each one of its children.",
                "A primvar is passed to the neighbouring prims that have the same parent.",
                "A primvar with no written interpolation is vertex and stays on the prim that writes it.",
            ],
            card="A `constant` {{orange:primvar}} written on a {{or:prim}} holds for its descendants, as long as they do not write their own. The other interpolations stay on their prim.",
            explanation="A `constant` {{orange:primvar}} is one value for a whole prim: it makes sense for its descendants too, which receive it. A descendant that writes the same primvar keeps its own. A value per face or per point only makes sense for the geometry that has those faces and points: `uniform`, `vertex` and `faceVarying` stay on their prim. With no written interpolation, a primvar is `constant`.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="primvars-tailles",
        level=2,
        source="practice",
        figure="fourWays",
        code=TAILLES,
        decoys=["6 2 4", "6 4 8", "8 2 6", "6 2 6", "4 2 8", "6 8 2", "8 2 8"],
        truths=[
            'toit.GetFaceCount() == 2',
            'coins == points + 2',
            'points == 3 * toit.GetFaceCount()',
            'coins == 4 * toit.GetFaceCount()',
        ],
        falsehoods=[
            'toit.GetFaceCount() == 4',
            'coins == points + 4',
            'points == 4 * toit.GetFaceCount()',
            'coins == 3 * toit.GetFaceCount()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le mesh compte-t-il plus de coins que de points ?",
                "Les deux faces partagent deux points et chacune compte ses propres coins.",
                [
                    "Chaque point est compté une fois par face du mesh.",
                    "Un coin est un point que la subdivision ajoute au rendu.",
                    "La liste des points contient deux doublons que le mesh retire.",
                    "Les coins comptent aussi le centre de chaque face en plus de ses points.",
                    "Le nombre de coins est celui des arêtes du mesh et non celui de ses points.",
                ],
            ),
            card="Un mesh a des points, des faces et des coins de face : `faceVertexCounts` compte les coins de chaque face, `faceVertexIndices` donne le point de chaque coin.",
            explanation="`points` porte six positions. `faceVertexCounts = [4, 4]` annonce deux faces de quatre coins : huit coins, donc huit numéros dans `faceVertexIndices`. Les points numéro un et quatre servent aux deux faces : ils comptent pour un point chacun, mais pour deux coins. Ce sont ces trois nombres que l'interpolation d'un primvar regarde.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the mesh have more corners than points?",
                "The two faces share two points and each one counts its own corners.",
                [
                    "Each point is counted once per face of the mesh.",
                    "A corner is a point that subdivision adds at render time.",
                    "The list of points contains two duplicates that the mesh removes.",
                    "The corners also count the centre of each face on top of its points.",
                    "The number of corners is the one of the edges of the mesh and not of its points.",
                ],
            ),
            card="A mesh has points, faces and face corners: `faceVertexCounts` counts the corners of each face, `faceVertexIndices` gives the point of each corner.",
            explanation="`points` holds six positions. `faceVertexCounts = [4, 4]` announces two faces of four corners: eight corners, so eight indices in `faceVertexIndices`. Points number one and four are used by both faces: they count as one point each, but as two corners. Those three numbers are what the interpolation of a primvar looks at.",
        ),
    ),
    api_question(
        id="primvars-une-par-face",
        level=2,
        source="practice",
        figure="fourWays",
        code=UNE_PAR_FACE,
        decoys=[
            "uniform 2 displayColor",
            "constant 2 primvars:displayColor",
            "uniform 1 primvars:displayColor",
            "vertex 2 primvars:displayColor",
            "uniform 6 primvars:displayColor",
            "constant 1 primvars:displayColor",
            "uniform 2 color3f[]",
        ],
        truths=[
            'toit.GetFaceCount() == len(couleur.Get())',
            'couleur.GetPrimvarName() == "displayColor"',
            'couleur.HasAuthoredInterpolation()',
            'couleur.GetInterpolation() != "constant"',
        ],
        falsehoods=[
            'toit.GetFaceCount() != len(couleur.Get())',
            'couleur.GetPrimvarName() == "primvars"',
            'not couleur.HasAuthoredInterpolation()',
            'couleur.GetInterpolation() == "constant"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi deux couleurs suffisent-elles à ce primvar ?",
                "Son interpolation est uniform et le mesh compte deux faces.",
                [
                    "Un primvar de couleur porte deux valeurs.",
                    "Le mesh compte deux points par arête et le primvar les suit.",
                    "L'interpolation uniform répète les deux valeurs sur chaque point du mesh.",
                    "Les deux couleurs sont le début et la fin d'un dégradé sur le prim entier.",
                    "Set garde les deux premières valeurs et laisse les suivantes de côté.",
                ],
            ),
            card="`CreateDisplayColorPrimvar(interpolation)` rend le primvar `primvars:displayColor` ; en `uniform`, il lui faut une valeur par face.",
            explanation="`CreateDisplayColorPrimvar(UsdGeom.Tokens.uniform)` crée l'attribut `primvars:displayColor` et écrit son interpolation. `uniform` demande une valeur par face : le mesh a deux faces, donc deux couleurs. `GetName()` rend le nom complet de l'attribut, avec son namespace ; `GetPrimvarName()` rendrait `displayColor`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why are two colours enough for this primvar?",
                "Its interpolation is uniform and the mesh has two faces.",
                [
                    "A colour primvar holds two values.",
                    "The mesh has two points per edge and the primvar follows them.",
                    "The uniform interpolation repeats the two values on each point of the mesh.",
                    "The two colours are the start and the end of a gradient over the whole prim.",
                    "Set keeps the first two values and leaves the next ones out.",
                ],
            ),
            card="`CreateDisplayColorPrimvar(interpolation)` returns the primvar `primvars:displayColor`; in `uniform`, it needs one value per face.",
            explanation="`CreateDisplayColorPrimvar(UsdGeom.Tokens.uniform)` creates the attribute `primvars:displayColor` and writes its interpolation. `uniform` asks for one value per face: the mesh has two faces, so two colours. `GetName()` returns the full name of the attribute, with its namespace; `GetPrimvarName()` would return `displayColor`.",
        ),
    ),
    api_question(
        id="primvars-heritage",
        level=2,
        source="practice",
        figure="received",
        code=HERITAGE,
        decoys=["True 0.25 constant", "False None constant", "False 0.25 vertex", "True 0.25 vertex", "False 0.25 faceVarying", "False 0.25 uniform", "True None constant"],
        truths=[
            'api.GetPrimvar("dust").IsDefined()',
            'not recu.GetPrimvar("dust").IsDefined()',
            'recu.HasPossiblyInheritedPrimvar("dust")',
            'trouve.GetAttr().GetPrim().GetName() == "Set"',
        ],
        falsehoods=[
            'not api.GetPrimvar("dust").IsDefined()',
            'recu.GetPrimvar("dust").IsDefined()',
            'not recu.HasPossiblyInheritedPrimvar("dust")',
            'trouve.GetAttr().GetPrim().GetName() == "Roof"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Roof` a-t-il une valeur pour `dust` sans l'écrire ?",
                "Le primvar est constant sur Set et les descendants de Set le reçoivent.",
                [
                    "CreatePrimvar écrit dust sur chaque enfant de Set.",
                    "Un Mesh a dust dans son schéma avec ce fallback.",
                    "FindPrimvarWithInheritance écrit le primvar sur Roof avant de le lire.",
                    "Le primvar dust est écrit dans le root layer et vaut pour chaque prim du stage.",
                    "Roof est le premier enfant de Set et reçoit ses attributs.",
                ],
            ),
            card="`FindPrimvarWithInheritance(nom)` rend le primvar du {{or:prim}}, ou celui du plus proche ancêtre qui l'écrit en `constant`. `HasPrimvar(nom)` ne regarde que le prim.",
            explanation="`dust` est écrit sur `Set`, sans interpolation : il est `constant`. `Roof` ne l'écrit pas, `HasPrimvar` rend `False`. `FindPrimvarWithInheritance` remonte les ancêtres et rend le primvar de `Set` : sa valeur, et son attribut `/Set.primvars:dust`. Rien n'est écrit sur `Roof`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Roof` have a value for `dust` without writing it?",
                "The primvar is constant on Set and the descendants of Set receive it.",
                [
                    "CreatePrimvar writes dust on each child of Set.",
                    "A Mesh has dust in its schema with that fallback.",
                    "FindPrimvarWithInheritance writes the primvar on Roof before reading it.",
                    "The primvar dust is written in the root layer and holds for each prim of the stage.",
                    "Roof is the first child of Set and receives its attributes.",
                ],
            ),
            card="`FindPrimvarWithInheritance(name)` returns the primvar of the {{or:prim}}, or the one of the nearest ancestor that writes it as `constant`. `HasPrimvar(name)` looks at the prim alone.",
            explanation="`dust` is written on `Set`, with no interpolation: it is `constant`. `Roof` does not write it, `HasPrimvar` returns `False`. `FindPrimvarWithInheritance` goes up the ancestors and returns the primvar of `Set`: its value, and its attribute `/Set.primvars:dust`. Nothing is written on `Roof`.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="primvars-mauvais-nombre",
        level=3,
        source="practice",
        figure="fourWays",
        code=MAUVAIS_NOMBRE.replace("  # vertex 2 6", ""),
        checks=['couleur.GetInterpolation() == "vertex"', 'len(couleur.Get()) == 2', 'points == 6', 'toit.GetFaceCount() == 2'],
        explanation_code=MAUVAIS_NOMBRE,
        fr=statements(
            context="Le script veut une couleur par face du toit. Le script tourne sans erreur, mais le moteur de rendu refuse ce primvar.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi le primvar est refusé. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "L'interpolation vertex demande une valeur par point.",
                "Le primvar porte deux valeurs pour un mesh qui a six points.",
                "L'interpolation uniform serait la bonne pour ces deux valeurs.",
                "Set écrit les valeurs sans comparer leur nombre à l'interpolation.",
            ],
            falsehoods=[
                "Le toit compte deux points et le primvar en demande six.",
                "L'interpolation vertex demande une valeur par face.",
                "Set refuse une liste dont la taille diffère du nombre de points du mesh.",
                "Le primvar porte six valeurs pour un mesh qui a deux faces.",
                "Une couleur d'affichage accepte l'interpolation constant et refuse les autres.",
                "L'interpolation faceVarying conviendrait à ces deux valeurs.",
            ],
            card="Le nombre de valeurs d'un {{orange:primvar}} doit être celui que son interpolation demande. `Set` ne le vérifie pas.",
            explanation="Le script écrit deux couleurs, une par face, mais annonce `vertex` : une valeur par point, et le toit a six points. `Set` écrit la liste telle quelle, sans erreur. C'est au rendu que le désaccord se voit. Pour une couleur par face, l'interpolation est `uniform`.",
        ),
        en=statements(
            context="The script wants one colour per face of the roof. The script runs with no error, but the renderer rejects this primvar.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the primvar is rejected. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The vertex interpolation asks for one value per point.",
                "The primvar holds two values for a mesh that has six points.",
                "The uniform interpolation would be the right one for these two values.",
                "Set writes the values without comparing their count to the interpolation.",
            ],
            falsehoods=[
                "The roof has two points and the primvar asks for six of them.",
                "The vertex interpolation asks for one value per face.",
                "Set refuses a list whose size differs from the number of points of the mesh.",
                "The primvar holds six values for a mesh that has two faces.",
                "A display colour accepts the constant interpolation and refuses the others.",
                "The faceVarying interpolation would suit these two values.",
            ],
            card="The number of values of a {{orange:primvar}} has to be the one its interpolation asks for. `Set` does not check it.",
            explanation="The script writes two colours, one per face, but announces `vertex`: one value per point, and the roof has six points. `Set` writes the list as is, with no error. The mismatch shows at render time. For one colour per face, the interpolation is `uniform`.",
        ),
    ),
    question(
        id="primvars-pas-constant",
        level=3,
        source="code",
        figure="received",
        code=PAS_CONSTANT.replace("  # False vertex", ""),
        checks=['not trouve', 'poussiere.GetInterpolation() == "vertex"', 'api.HasPrimvar("dust")', 'not recu.HasPrimvar("dust")'],
        explanation_code=PAS_CONSTANT,
        fr=statements(
            context="Le script écrit dust sur Set pour que toute la géométrie du décor le reçoive. Roof ne reçoit rien.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi Roof ne reçoit rien. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le primvar dust est écrit avec l'interpolation vertex.",
                "Un primvar vertex reste sur le prim qui l'écrit.",
                "Sans interpolation écrite Roof recevrait le primvar dust.",
                "Le primvar dust existe sur Set mais Roof ne le reçoit pas de lui.",
            ],
            falsehoods=[
                "Le primvar dust est constant sur le prim Set.",
                "Roof reçoit le primvar dust mais sa valeur est une liste vide.",
                "Un primvar écrit sur un Xform est ignoré par le stage.",
                "Un Mesh sans points ne peut recevoir de primvar de son parent.",
                "Le script devait appeler FindPrimvarWithInheritance avant CreatePrimvar.",
                "Un primvar de type float ne se transmet pas aux descendants d'un prim.",
            ],
            card="Seul un {{orange:primvar}} `constant` passe d'un {{or:prim}} à ses descendants : une valeur par point ou par face reste sur son prim.",
            explanation="`CreatePrimvar` reçoit ici `UsdGeom.Tokens.vertex` : le primvar annonce une valeur par point. Une telle valeur n'a de sens que sur la géométrie qui a ces points : elle ne passe pas aux descendants, et `FindPrimvarWithInheritance` ne rend rien pour `Roof`. Sans interpolation, ou avec `constant`, `Roof` recevrait `dust`.",
        ),
        en=statements(
            context="The script writes dust on Set so that all the geometry of the set receives it. Roof receives nothing.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why Roof receives nothing. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The primvar dust is written with the vertex interpolation.",
                "A vertex primvar stays on the prim that writes it.",
                "With no written interpolation Roof would receive the primvar dust.",
                "The primvar dust exists on Set but Roof does not receive it from Set.",
            ],
            falsehoods=[
                "The primvar dust is constant on the prim Set.",
                "Roof receives the primvar dust but its value is an empty list.",
                "A primvar written on an Xform is ignored by the stage.",
                "A Mesh with no points cannot receive a primvar from its parent.",
                "The script had to call FindPrimvarWithInheritance before CreatePrimvar.",
                "A primvar of type float is not passed on to the descendants of a prim.",
            ],
            card="Only a `constant` {{orange:primvar}} passes from a {{or:prim}} to its descendants: a value per point or per face stays on its prim.",
            explanation="`CreatePrimvar` receives `UsdGeom.Tokens.vertex` here: the primvar announces one value per point. Such a value only makes sense on the geometry that has those points: it does not pass to the descendants, and `FindPrimvarWithInheritance` returns nothing for `Roof`. With no interpolation, or with `constant`, `Roof` would receive `dust`.",
        ),
    ),
]
