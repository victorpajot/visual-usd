"""Quiz de la leçon 17, « Structure d'un asset et kinds ».

Niveau 1 : reconnaître ce qu'est un kind, la règle de la model hierarchy, ce que donne son parcours.
Niveau 2 : prédire si un component est un model sans group au-dessus, le parcours des models, un component sous un component.
Niveau 3 : diagnostiquer un kind écrit dans un payload non chargé, un kind mal orthographié.
"""

from quiz.model import API, api_question, question, statements

LESSON = "kinds"

ENTETE = """
from pxr import Kind, Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
set_prim = UsdGeom.Xform.Define(stage, "/Set").GetPrim()
props = UsdGeom.Xform.Define(stage, "/Set/Props").GetPrim()
table = UsdGeom.Xform.Define(stage, "/Set/Props/Table").GetPrim()
top = UsdGeom.Cube.Define(stage, "/Set/Props/Table/Top").GetPrim()
Usd.ModelAPI(table).SetKind(Kind.Tokens.component)
Usd.ModelAPI(set_prim).SetKind(Kind.Tokens.assembly)
"""

SANS_GROUP = ENTETE + """print(Usd.ModelAPI(table).GetKind(), table.IsModel(), set_prim.IsModel())
"""

PARCOURS = ENTETE + """Usd.ModelAPI(props).SetKind(Kind.Tokens.group)
models = [prim.GetName() for prim in stage.Traverse(Usd.PrimIsModel)]
print(models, len(list(stage.Traverse())))
"""

SOUS_UN_COMPONENT = ENTETE + """Usd.ModelAPI(props).SetKind(Kind.Tokens.component)
print(props.IsModel(), table.IsModel(), Usd.ModelAPI(table).GetKind())
"""

KIND_DANS_LE_PAYLOAD = """
from pxr import Kind, Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
asset_table = UsdGeom.Xform.Define(asset, "/Table").GetPrim()
Usd.ModelAPI(asset_table).SetKind(Kind.Tokens.component)
asset.SetDefaultPrim(asset_table)

stage = Usd.Stage.CreateInMemory()
set_prim = UsdGeom.Xform.Define(stage, "/Set").GetPrim()
Usd.ModelAPI(set_prim).SetKind(Kind.Tokens.assembly)
table = stage.DefinePrim("/Set/Table")
table.GetPayloads().AddPayload(asset.GetRootLayer().identifier)
stage.Unload("/Set/Table")
print([prim.GetName() for prim in stage.Traverse(Usd.PrimIsModel)])  # ['Set']
"""

KIND_MAL_ECRIT = """
from pxr import Kind, Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
set_prim = UsdGeom.Xform.Define(stage, "/Set").GetPrim()
props = UsdGeom.Xform.Define(stage, "/Set/Props").GetPrim()
table = UsdGeom.Xform.Define(stage, "/Set/Props/Table").GetPrim()
Usd.ModelAPI(table).SetKind("component")
Usd.ModelAPI(set_prim).SetKind("assembly")
Usd.ModelAPI(props).SetKind("Group")
print(props.IsModel(), table.IsModel())  # False False
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="kinds-kind",
        level=1,
        source="concept",
        figure="roles",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un kind est vraie ?", "Une seule de ces phrases décrit correctement un kind. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un kind est fausse ?",
            truths=[
                "Le kind component désigne un asset complet.",
                "Un kind est une métadonnée écrite sur un prim.",
                "Un prim de kind assembly compte comme un group.",
                "Les kinds group et assembly désignent un prim qui rassemble des assets.",
            ],
            falsehoods=[
                "Un kind est un attribut écrit sur un prim.",
                "Le kind component désigne un groupe d'assets.",
                "Un kind se lit dans le type du prim comme Xform ou Sphere.",
                "Le kind d'un prim change la façon dont sa géométrie est dessinée.",
                "Les kinds group et assembly désignent une partie de la géométrie d'un asset.",
                "Chaque prim d'un stage porte un kind même quand les layers n'en écrivent pas.",
            ],
            card="Un kind est une métadonnée d'un {{or:prim}} : `component` pour un asset complet, `group` ou `assembly` pour un prim qui rassemble des assets.",
            explanation="Le kind s'écrit entre les parenthèses du {{or:prim}}, avec ses autres métadonnées : `kind = \"component\"`. Il ne change ni le type ni le dessin du prim : il dit son rôle. `component` désigne un asset complet, `group` un prim qui rassemble des assets, `assembly` un group important, un décor par exemple. Un prim peut ne pas avoir de kind.",
        ),
        en=statements(
            prompts=["Which of these statements about a kind is true?", "Only one of these sentences describes a kind correctly. Which one?"],
            reverse="Which of these statements about a kind is false?",
            truths=[
                "The kind component means a complete asset.",
                "A kind is a metadata that is written on a prim.",
                "A prim of kind assembly counts as a group.",
                "The kinds group and assembly mean a prim that gathers assets.",
            ],
            falsehoods=[
                "A kind is an attribute written on a prim.",
                "The kind component means a group of assets.",
                "A kind is read in the type of the prim such as Xform or Sphere.",
                "The kind of a prim changes the way its geometry is drawn.",
                "The kinds group and assembly mean a part of the geometry of an asset.",
                "Each prim of a stage holds a kind even when the layers write none.",
            ],
            card="A kind is a metadata of a {{or:prim}}: `component` for a complete asset, `group` or `assembly` for a prim that gathers assets.",
            explanation="The kind is written between the parentheses of the {{or:prim}}, with its other metadata: `kind = \"component\"`. It changes neither the type nor the drawing of the prim: it states its role. `component` means a complete asset, `group` a prim that gathers assets, `assembly` an important group, a set for example. A prim can have no kind.",
        ),
    ),
    question(
        id="kinds-model-hierarchy",
        level=1,
        source="concept",
        figure="hierarchy",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur la model hierarchy est vraie ?", "Une seule de ces phrases décrit correctement la model hierarchy. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur la model hierarchy est fausse ?",
            truths=[
                "Un component ne contient pas d'autre model que lui.",
                "Un component sous un prim sans kind n'est pas un model.",
                "Un model a pour parent le root ou un prim de kind group.",
                "La model hierarchy relie le root aux components par des prims de kind group.",
            ],
            falsehoods=[
                "Un model a pour parent un autre component.",
                "Un component reste un model quel que soit le kind de son parent.",
                "Un group reste un model quand il est placé sous un component.",
                "La model hierarchy se lit dans le layer stack et non dans l'arbre des prims.",
                "La model hierarchy contient les prims qui portent un type et laisse les autres.",
                "Un prim sans kind fait partie de la model hierarchy quand son parent est un group.",
            ],
            card="Un {{or:prim}} est un model si son kind en est un et si son parent est le root ou un group : la model hierarchy n'a pas de trou.",
            explanation="La model hierarchy part du root : des prims de kind `group` ou `assembly`, puis des `component`. Un {{or:prim}} n'est un model que si son parent en est un aussi, de kind group. Un component placé sous un prim sans kind garde son kind, mais `IsModel()` rend `False`. Sous un component, plus rien n'est un model.",
        ),
        en=statements(
            prompts=["Which of these statements about the model hierarchy is true?", "Only one of these sentences describes the model hierarchy correctly. Which one?"],
            reverse="Which of these statements about the model hierarchy is false?",
            truths=[
                "A component contains no other model than itself.",
                "A component under a prim with no kind is not a model.",
                "A model has the root or a prim of kind group as its parent.",
                "The model hierarchy links the root to the components through prims of kind group.",
            ],
            falsehoods=[
                "A model has another component as its parent.",
                "A component stays a model whatever the kind of its parent.",
                "A group stays a model when it is placed under a component.",
                "The model hierarchy is read in the layer stack and not in the tree of prims.",
                "The model hierarchy holds the prims that have a type and leaves the other prims out.",
                "A prim with no kind is part of the model hierarchy as soon as its parent is a group.",
            ],
            card="A {{or:prim}} is a model if its kind is a model kind and its parent is the root or a group: the model hierarchy has no gap.",
            explanation="The model hierarchy starts at the root: prims of kind `group` or `assembly`, then `component`. A {{or:prim}} is a model only if its parent is one too, of kind group. A component placed under a prim with no kind keeps its kind, but `IsModel()` returns `False`. Under a component, nothing is a model any more.",
        ),
    ),
    question(
        id="kinds-parcours",
        level=1,
        source="concept",
        figure="modelWalk",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les assets d'un plan est vraie ?", "Une seule de ces phrases décrit correctement le parcours des models. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les assets d'un plan est fausse ?",
            truths=[
                "Le parcours des models s'arrête à chaque component.",
                "Les components d'un plan sont les assets qu'il contient.",
                "Le kind d'un asset référencé arrive dans le plan avec la reference.",
                "Le parcours des models ne descend pas dans la géométrie d'un component.",
            ],
            falsehoods=[
                "Le parcours des models s'arrête au premier group.",
                "Le plan doit récrire le kind de chaque asset qu'il référence.",
                "Le parcours des models rend la géométrie de chaque component.",
                "Le parcours des models charge les payloads des components qu'il rencontre.",
                "Les components d'un plan sont les prims qui portent une géométrie à dessiner.",
                "Le kind d'un asset référencé reste dans son fichier et le plan ne le lit pas.",
            ],
            card="Parcourir la model hierarchy donne les assets d'un plan : le parcours s'arrête à chaque component, sans descendre dans sa géométrie.",
            explanation="`stage.Traverse(Usd.PrimIsModel)` rend les models et eux seuls : les groups, puis les components, où il s'arrête. Les prims de géométrie, sous un component, ne sont pas visités. Le kind d'un asset est écrit dans son fichier, sur le {{or:prim}} que le plan référence : il arrive dans le plan avec la reference.",
        ),
        en=statements(
            prompts=["Which of these statements about the assets of a shot is true?", "Only one of these sentences describes the walk of the models correctly. Which one?"],
            reverse="Which of these statements about the assets of a shot is false?",
            truths=[
                "The walk of the models stops at each component.",
                "The components of a shot are the assets it contains.",
                "The kind of a referenced asset comes into the shot with the reference.",
                "The walk of the models does not go down into the geometry of a component.",
            ],
            falsehoods=[
                "The walk of models stops at the first group.",
                "The shot has to write again the kind of each asset it references.",
                "The walk of the models returns the geometry of each component.",
                "The walk of the models loads the payloads of the components it meets.",
                "The components of a shot are the prims that hold some geometry for the renderer to draw.",
                "The kind of a referenced asset stays in its file and the shot does not read it.",
            ],
            card="Walking the model hierarchy gives the assets of a shot: the walk stops at each component, without going down into its geometry.",
            explanation="`stage.Traverse(Usd.PrimIsModel)` returns the models and nothing else: the groups, then the components, where it stops. The geometry prims, under a component, are not visited. The kind of an asset is written in its file, on the {{or:prim}} the shot references: it comes into the shot with the reference.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="kinds-sans-group",
        level=2,
        source="practice",
        figure="hierarchy",
        code=SANS_GROUP,
        decoys=["component True True", "component False False", "group False True", "component True False", "assembly False True", "group True True", "assembly True True"],
        truths=[
            'set_prim.IsGroup()',
            'not props.IsModel()',
            'not table.IsComponent()',
            'Usd.ModelAPI(props).GetKind() == ""',
        ],
        falsehoods=[
            'props.IsGroup()',
            'not set_prim.IsModel()',
            'table.IsComponent()',
            'Usd.ModelAPI(props).GetKind() == "group"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Table` n'est-elle pas un model alors que son kind est `component` ?",
                "Son parent Props n'a pas de kind et la model hierarchy s'arrête avant elle.",
                [
                    "Le kind component a besoin d'une reference pour compter.",
                    "SetKind a été appelé sur Table avant de l'être sur Set.",
                    "Un component doit être placé directement sous le root du stage.",
                    "Un prim de type Xform ne peut pas être un model quel que soit son kind.",
                    "Table contient un enfant et un component n'a pas d'enfant dans la hiérarchie.",
                ],
            ),
            card="Un component n'est un model que si chaque prim au-dessus de lui, jusqu'au root, est un group.",
            explanation="`Table` porte le kind `component` et `Set` le kind `assembly`. Entre les deux, `Props` n'a pas de kind : la model hierarchy s'arrête à `Set`. `GetKind()` rend toujours `component` pour `Table`, mais `IsModel()` rend `False`. Il suffit d'écrire `group` sur `Props` pour que `Table` devienne un model.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `Table` not a model when its kind is `component`?",
                "Its parent Props has no kind and the model hierarchy stops before it.",
                [
                    "The kind component needs a reference to count.",
                    "SetKind was called on Table before being called on Set.",
                    "A component has to be placed directly under the root of the stage.",
                    "A prim of type Xform cannot be a model whatever its kind.",
                    "Table contains a child and a component has no child in the hierarchy.",
                ],
            ),
            card="A component is a model only if each prim above it, up to the root, is a group.",
            explanation="`Table` holds the kind `component` and `Set` the kind `assembly`. Between the two, `Props` has no kind: the model hierarchy stops at `Set`. `GetKind()` still returns `component` for `Table`, but `IsModel()` returns `False`. Writing `group` on `Props` is enough for `Table` to become a model.",
        ),
    ),
    api_question(
        id="kinds-parcours-des-models",
        level=2,
        source="practice",
        figure="modelWalk",
        code=PARCOURS,
        decoys=[
            "['Set', 'Props', 'Table', 'Top'] 4",
            "['Set', 'Table', 'Top'] 4",
            "['Set', 'Props'] 4",
            "['Set', 'Props', 'Table'] 3",
            "['Set', 'Props', 'Table'] 1",
            "['Set', 'Props', 'Table', 'Top'] 3",
            "['Props', 'Table'] 4",
        ],
        truths=[
            'table.IsComponent()',
            'top.IsModel() == False',
            'props.IsGroup()',
            'set_prim.IsGroup()',
        ],
        falsehoods=[
            'table.IsGroup()',
            'top.IsModel() == True',
            'props.IsComponent()',
            'set_prim.IsComponent()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Top` n'apparaît-il pas dans le parcours des models ?",
                "Top n'a pas de kind et le parcours s'arrête au component qui le contient.",
                [
                    "Top est un Cube et un model est un prim de type Xform ou Scope.",
                    "Traverse ne rend pas les prims qui n'ont pas d'enfant.",
                    "Top a été créé avant que Table reçoive son kind.",
                    "Le kind de Table cache ses enfants sur le stage tant qu'il n'est pas effacé.",
                    "Usd.PrimIsModel rend les groups et laisse de côté les prims sans reference.",
                ],
            ),
            card="`stage.Traverse(Usd.PrimIsModel)` rend les groups et les components, pas ce qu'un component contient.",
            explanation="Avec `group` sur `Props`, la model hierarchy est complète : `Set` (assembly), `Props` (group), `Table` (component). Le parcours des models rend ces trois prims et s'arrête à `Table`. `Top`, la géométrie de la table, n'a pas de kind : il est toujours sur le {{turquoise:stage}}, `stage.Traverse()` le compte, mais ce n'est pas un model.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Top` not appear in the walk of the models?",
                "Top has no kind and the walk stops at the component that contains it.",
                [
                    "Top is a Cube and a model is a prim of type Xform or Scope.",
                    "Traverse does not return the prims that have no child.",
                    "Top was created before Table received its kind.",
                    "The kind of Table hides its children on the stage as long as it is not cleared.",
                    "Usd.PrimIsModel returns the groups and leaves out the prims with no reference.",
                ],
            ),
            card="`stage.Traverse(Usd.PrimIsModel)` returns the groups and the components, not what a component contains.",
            explanation="With `group` on `Props`, the model hierarchy is complete: `Set` (assembly), `Props` (group), `Table` (component). The walk of the models returns those three prims and stops at `Table`. `Top`, the geometry of the table, has no kind: it is still on the {{turquoise:stage}}, `stage.Traverse()` counts it, but it is not a model.",
        ),
    ),
    api_question(
        id="kinds-sous-un-component",
        level=2,
        source="practice",
        figure="hierarchy",
        code=SOUS_UN_COMPONENT,
        decoys=["True True component", "False False component", "True False group", "False True component", "True True group", "False False group", "True False subcomponent"],
        truths=[
            'props.IsComponent()',
            'not props.IsGroup()',
            'not table.IsComponent()',
            'set_prim.IsGroup()',
        ],
        falsehoods=[
            'props.IsGroup()',
            'not props.IsComponent()',
            'table.IsComponent()',
            'set_prim.IsComponent()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Table` n'est-elle pas un model sous `Props` ?",
                "Props est un component et un component ne contient pas d'autre model.",
                [
                    "SetKind sur Props a effacé le kind de Table.",
                    "Deux prims du stage ne peuvent pas porter le même kind.",
                    "Table a déjà un enfant et un model n'en porte pas.",
                    "IsModel rend False pour un prim dont le parent porte un kind quel qu'il soit.",
                    "Le kind de Props est écrit après celui de Table et le dernier écrit l'emporte.",
                ],
            ),
            card="Un component ferme la model hierarchy : sous lui, un {{or:prim}} n'est plus un model, même avec le kind `component`.",
            explanation="`Props` reçoit le kind `component` : c'est un model, puisque son parent `Set` est un assembly. Mais un component est une feuille de la model hierarchy : `Table`, dessous, garde son kind `component` sans être un model. Pour ranger des assets sous un prim, ce prim porte le kind `group` ou `assembly`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `Table` not a model under `Props`?",
                "Props is a component and a component contains no other model.",
                [
                    "SetKind on Props cleared the kind of Table.",
                    "Two prims of the stage cannot hold the same kind.",
                    "Table already has a child and a model has none.",
                    "IsModel returns False for a prim whose parent holds a kind whatever it is.",
                    "The kind of Props is written after the one of Table and the last one written wins.",
                ],
            ),
            card="A component closes the model hierarchy: under it, a {{or:prim}} is no longer a model, even with the kind `component`.",
            explanation="`Props` receives the kind `component`: it is a model, since its parent `Set` is an assembly. But a component is a leaf of the model hierarchy: `Table`, below, keeps its kind `component` without being a model. To hold assets under a prim, that prim has the kind `group` or `assembly`.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="kinds-kind-dans-le-payload",
        level=3,
        source="practice",
        figure="modelWalk",
        code=KIND_DANS_LE_PAYLOAD.replace("  # ['Set']", ""),
        checks=['not table.IsModel()', 'Usd.ModelAPI(table).GetKind() == ""', 'not table.IsLoaded()', 'Usd.ModelAPI(asset_table).GetKind() == "component"'],
        explanation_code=KIND_DANS_LE_PAYLOAD,
        fr=statements(
            context="Le script liste les assets du plan sans charger les payloads. Table n'apparaît pas dans la liste.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi Table manque dans la liste. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le kind de Table est écrit dans le fichier du payload.",
                "Sans son payload Table n'a pas de kind sur le stage.",
                "Charger le payload de Table la ferait apparaître dans la liste.",
                "Un kind écrit sur Table dans le plan resterait lisible sans le payload.",
            ],
            falsehoods=[
                "Un prim non chargé perd son parent Set.",
                "Unload efface le kind de Table dans le fichier de l'asset.",
                "Traverse ne rend pas les prims créés par DefinePrim sans type.",
                "Un assembly accepte des groups mais pas de component parmi ses enfants.",
                "Le kind d'un payload est lu avant le chargement et Table est donc un model.",
                "Le default prim de l'asset doit être un group pour que Table soit un model.",
            ],
            card="Un kind écrit dans le fichier d'un payload n'est lisible que payload chargé. Écrit au-dessus du payload, il reste lisible.",
            explanation="Le kind `component` est écrit sur le {{or:prim}} `/Table` de l'asset, et le plan atteint ce fichier par un payload. Payload non chargé, rien de ce fichier n'est composé : `Table` reste sur le {{turquoise:stage}}, sans kind, et le parcours des models ne la rend pas. Le fichier de l'asset n'a pas changé. Un kind écrit sur `/Set/Table`, dans le plan, serait lu sans charger le payload.",
        ),
        en=statements(
            context="The script lists the assets of the shot without loading the payloads. Table does not appear in the list.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why Table is missing from the list. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The kind of Table is written in the file of the payload.",
                "Without its payload Table has no kind on the stage.",
                "Loading the payload of Table would make it appear in the list.",
                "A kind written on Table in the shot would stay readable without the payload.",
            ],
            falsehoods=[
                "A prim that is not loaded loses its parent Set.",
                "Unload clears the kind of Table in the file of the asset.",
                "Traverse does not return the prims created by DefinePrim with no type.",
                "An assembly accepts groups but no component among its children.",
                "The kind of a payload is read before loading and so Table is a model.",
                "The default prim of the asset has to be a group for Table to be a model.",
            ],
            card="A kind written in the file of a payload can be read only with the payload loaded. Written above the payload, it stays readable.",
            explanation="The kind `component` is written on the {{or:prim}} `/Table` of the asset, and the shot reaches that file through a payload. With the payload unloaded, nothing of that file is composed: `Table` stays on the {{turquoise:stage}}, with no kind, and the walk of the models does not return it. The file of the asset did not change. A kind written on `/Set/Table`, in the shot, would be read without loading the payload.",
        ),
    ),
    question(
        id="kinds-kind-mal-ecrit",
        level=3,
        source="code",
        figure="hierarchy",
        code=KIND_MAL_ECRIT.replace("  # False False", ""),
        checks=['not props.IsModel()', 'not table.IsModel()', 'Usd.ModelAPI(props).GetKind() == "Group"', 'set_prim.IsModel()'],
        explanation_code=KIND_MAL_ECRIT,
        fr=statements(
            context="Le script écrit les kinds à la main, sans Kind.Tokens. Ni Props ni Table ne sont des models.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi Table n'est pas un model. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le kind écrit sur Props n'est pas un kind connu.",
                "SetKind écrit ce nom tel quel sans le vérifier.",
                "Props n'est pas un group et Table sort de la model hierarchy.",
                "Kind.Tokens.group à la place de la chaîne écrite à la main corrigerait le script.",
            ],
            falsehoods=[
                "SetKind refuse un nom de kind inconnu.",
                "Un assembly ne peut pas contenir un prim de kind group.",
                "Le kind de Set a été effacé par celui de Props.",
                "Table perd son kind component quand son parent en reçoit un.",
                "Les kinds écrits sans Kind.Tokens ne sont pas enregistrés dans le layer du stage.",
                "Le stage corrige la casse du kind à la lecture du fichier mais pas à son écriture.",
            ],
            card="Un kind est un nom exact : `\"Group\"` n'est pas `\"group\"`. `Kind.Tokens` évite la faute de frappe.",
            explanation="`SetKind(\"Group\")` écrit `kind = \"Group\"` sur `Props`, sans erreur. Ce nom n'est pas un kind connu : `Props` n'est ni un group ni un model. La model hierarchy s'arrête donc à `Set`, et `Table`, pourtant de kind `component`, n'en fait pas partie. Avec `Kind.Tokens.group`, le nom est le bon.",
        ),
        en=statements(
            context="The script writes the kinds by hand, without Kind.Tokens. Neither Props nor Table is a model.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why Table is not a model. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The kind written on Props is not a known kind.",
                "SetKind writes that name as is without checking it.",
                "Props is not a group and Table leaves the model hierarchy.",
                "Kind.Tokens.group in place of the string written by hand would fix the script.",
            ],
            falsehoods=[
                "SetKind refuses an unknown kind name.",
                "An assembly cannot contain a prim of kind group.",
                "The kind of Set was cleared by the one of Props.",
                "Table loses its kind component when its parent receives one.",
                "The kinds written without Kind.Tokens are not saved in the layer of the stage.",
                "The stage fixes the case of the kind when reading the file but not when writing it.",
            ],
            card="A kind is an exact name: `\"Group\"` is not `\"group\"`. `Kind.Tokens` avoids the typo.",
            explanation="`SetKind(\"Group\")` writes `kind = \"Group\"` on `Props`, with no error. That name is not a known kind: `Props` is neither a group nor a model. So the model hierarchy stops at `Set`, and `Table`, though of kind `component`, is not part of it. With `Kind.Tokens.group`, the name is the right one.",
        ),
    ),
]
