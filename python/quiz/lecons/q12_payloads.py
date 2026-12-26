"""Quiz de la leçon 12, « Payloads ».

Niveau 1 : reconnaître ce qu'est un payload, ce que devient un prim non chargé, où vit l'état de chargement.
Niveau 2 : prédire ce qu'un prim garde après Unload, ce qu'un stage ouvert avec LoadNone compose.
Niveau 3 : diagnostiquer un état de chargement qui ne voyage pas avec le fichier, un prim invalide sous un payload non chargé.
"""

from quiz.model import API, api_question, question, statements

LESSON = "payloads"

ENTETE = """
from pxr import Usd, UsdGeom

asset = Usd.Stage.CreateInMemory()
tree = asset.DefinePrim("/Tree", "Xform")
UsdGeom.Cone.Define(asset, "/Tree/Crown").CreateHeightAttr(3.0)
asset.SetDefaultPrim(tree)

stage = Usd.Stage.CreateInMemory()
tree1 = stage.DefinePrim("/Set/Tree1")
tree1.GetPayloads().AddPayload(asset.GetRootLayer().identifier)
"""

DECHARGE = ENTETE + """stage.Unload("/Set/Tree1")
print(tree1.IsLoaded(), tree1.GetTypeName() == "", len(tree1.GetChildren()))
"""

OPINIONS_DU_PLAN = ENTETE + """UsdGeom.Xformable(tree1).AddTranslateOp().Set((4, 0, 0))
stage.Unload("/Set/Tree1")
position = tree1.GetAttribute("xformOp:translate").Get()
print(position, tree1.HasAuthoredPayloads(), len(tree1.GetPrimStack()))
"""

LOAD_NONE = ENTETE + """barrel1 = stage.DefinePrim("/Set/Barrel1")
barrel1.GetReferences().AddReference(asset.GetRootLayer().identifier)
unloaded = Usd.Stage.Open(stage.GetRootLayer(), Usd.Stage.LoadNone)
unloaded_tree = unloaded.GetPrimAtPath("/Set/Tree1")
unloaded_barrel = unloaded.GetPrimAtPath("/Set/Barrel1")
print(len(unloaded_tree.GetChildren()), len(unloaded_barrel.GetChildren()))
"""

ETAT_NON_ECRIT = ENTETE + """stage.Unload("/Set/Tree1")
text = stage.GetRootLayer().ExportToString()
other = Usd.Stage.Open(stage.GetRootLayer())
print(tree1.IsLoaded(), other.GetPrimAtPath("/Set/Tree1").IsLoaded())  # False True
"""

ENFANT_INVALIDE = ENTETE + """unloaded = Usd.Stage.Open(stage.GetRootLayer(), Usd.Stage.LoadNone)
crown = unloaded.GetPrimAtPath("/Set/Tree1/Crown")
print(crown.IsValid())  # False
unloaded.Load("/Set/Tree1")
crown = unloaded.GetPrimAtPath("/Set/Tree1/Crown")
print(crown.GetAttribute("height").Get())  # 3.0
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="payloads-reference-differee",
        level=1,
        source="concept",
        figure="deferred",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un payload est vraie ?", "Une seule de ces phrases décrit correctement un payload. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un payload est fausse ?",
            truths=[
                "Un payload s'écrit sur un prim du stage.",
                "Un payload chargé apporte le type du prim qu'il vise.",
                "Le stage peut ouvrir un plan sans charger ses payloads.",
                "Un payload sans path de prim vise le default prim de son fichier.",
            ],
            falsehoods=[
                "Un payload s'écrit en tête du layer.",
                "Un payload chargé recopie son fichier dans le root layer.",
                "Le stage peut ouvrir un plan sans charger ses references.",
                "Un payload déchargé efface son prim du stage ouvert sur le plan.",
                "Un payload chargé apporte moins d'attributs qu'une reference au même fichier.",
                "Le fichier d'un payload doit rester ouvert dans un second stage pour se charger.",
            ],
            card="Un payload greffe un {{or:prim}} d'un autre fichier, comme une reference, et le {{turquoise:stage}} peut ne pas le charger.",
            explanation="Un payload est écrit parmi les métadonnées d'un {{or:prim}}, à la place d'une reference : `prepend payload = @assets/tree.usda@`. Chargé, il apporte la même chose : le {{violet:type}}, les attributs et les descendants du prim visé, le default prim si aucun path n'est écrit. La différence : le {{turquoise:stage}} peut ouvrir le plan sans le lire.",
        ),
        en=statements(
            prompts=["Which of these statements about a payload is true?", "Only one of these sentences describes a payload correctly. Which one?"],
            reverse="Which of these statements about a payload is false?",
            truths=[
                "A payload is written on a prim of the stage.",
                "A loaded payload brings the type of the prim it targets.",
                "The stage can open a shot without loading its payloads.",
                "A payload with no prim path targets the default prim of its file.",
            ],
            falsehoods=[
                "A payload is written at the top of the layer.",
                "A loaded payload copies its file into the root layer.",
                "The stage can open a shot without loading its references.",
                "An unloaded payload erases its prim from the stage opened on the shot.",
                "A loaded payload brings fewer attributes than a reference to the same file.",
                "The file of a payload has to stay open in a second stage in order to load.",
            ],
            card="A payload grafts a {{or:prim}} from another file, like a reference, and the {{turquoise:stage}} can leave it unloaded.",
            explanation="A payload is written among the metadata of a {{or:prim}}, where a reference would be: `prepend payload = @assets/tree.usda@`. Loaded, it brings the same thing: the {{violet:type}}, the attributes and the descendants of the target prim, the default prim if no path is written. The difference: the {{turquoise:stage}} can open the shot without reading it.",
        ),
    ),
    question(
        id="payloads-non-charge",
        level=1,
        source="concept",
        figure="unloadedPrim",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un prim dont le payload n'est pas chargé est vraie ?", "Le payload d'un prim n'est pas chargé. Une seule de ces phrases est correcte. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un prim dont le payload n'est pas chargé est fausse ?",
            truths=[
                "Le prim reste sur le stage avec son nom.",
                "Les opinions du plan sur ce prim se lisent encore.",
                "Le type que le payload apportait ne se lit plus sur le prim.",
                "Les descendants que le payload apportait ont quitté le stage ouvert.",
            ],
            falsehoods=[
                "Le prim quitte le stage avec son nom.",
                "Les opinions du plan sur ce prim sont effacées.",
                "Le prim garde le type que son payload lui apportait.",
                "Les descendants venus du payload restent lisibles sous le prim.",
                "Le fichier du payload est lu quand même mais ses prims sont cachés à l'écran.",
                "Le plan écrit une opinion qui désactive le prim tant que le payload est déchargé.",
            ],
            card="Non chargé, le {{or:prim}} reste sur le {{turquoise:stage}} avec ce que le plan écrit pour lui, sans ce que le payload apporte.",
            explanation="Le {{or:prim}} qui porte le payload est écrit dans le plan : il reste sur le {{turquoise:stage}}, avec son nom et les opinions du plan, sa place par exemple. Ce que le payload apportait manque : le {{violet:type}}, les attributs de l'asset, les descendants. Le fichier du payload n'est pas lu, et rien n'est écrit dans le plan.",
        ),
        en=statements(
            prompts=["Which of these statements about a prim whose payload is not loaded is true?", "The payload of a prim is not loaded. Only one of these sentences is correct. Which one?"],
            reverse="Which of these statements about a prim whose payload is not loaded is false?",
            truths=[
                "The prim stays on the stage with its name.",
                "The opinions of the shot about that prim still read.",
                "The type the payload brought no longer reads on the prim.",
                "The descendants the payload brought have left the opened stage.",
            ],
            falsehoods=[
                "The prim leaves the stage with its name.",
                "The opinions of the shot about that prim are erased.",
                "The prim keeps the type its payload brought to it.",
                "The descendants that came from the payload still read under the prim.",
                "The file of the payload is read anyway but its prims are hidden on screen.",
                "The shot writes an opinion that deactivates the prim while the payload is unloaded.",
            ],
            card="Not loaded, the {{or:prim}} stays on the {{turquoise:stage}} with what the shot writes for it, without what the payload brings.",
            explanation="The {{or:prim}} that holds the payload is written in the shot: it stays on the {{turquoise:stage}}, with its name and the opinions of the shot, its position for instance. What the payload brought is missing: the {{violet:type}}, the attributes of the asset, the descendants. The file of the payload is not read, and nothing is written in the shot.",
        ),
    ),
    question(
        id="payloads-etat-du-stage",
        level=1,
        source="concept",
        figure="stageState",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le chargement des payloads est vraie ?", "Une seule de ces phrases décrit correctement le chargement des payloads. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le chargement des payloads est fausse ?",
            truths=[
                "Charger un payload n'écrit rien dans le root layer.",
                "Chaque stage ouvert sur le plan a ses payloads chargés.",
                "Une reference est chargée quel que soit l'état des payloads.",
                "Décharger un payload laisse intact le fichier que ce payload vise.",
            ],
            falsehoods=[
                "Décharger un payload le retire du root layer.",
                "L'état des payloads est écrit dans le session layer.",
                "Save enregistre dans le plan la liste des payloads chargés.",
                "Décharger un payload sur un stage le décharge sur les autres stages.",
                "Une reference se décharge comme un payload avec un Unload sur son prim.",
                "Un payload déchargé doit être écrit de nouveau avec AddPayload pour revenir.",
            ],
            card="Charger ou non un payload est un état du {{turquoise:stage}} : aucun {{ciel:layer}} ne l'écrit.",
            explanation="`stage.Load(path)` et `stage.Unload(path)` changent ce que ce {{turquoise:stage}} lit, pas ce que les fichiers écrivent : le payload reste dans le root layer, et rien ne s'ajoute au session layer. Un autre stage ouvert sur le même plan a son propre état. Les references ne sont pas concernées : elles sont chargées dans tous les cas.",
        ),
        en=statements(
            prompts=["Which of these statements about loading payloads is true?", "Only one of these sentences describes the loading of payloads correctly. Which one?"],
            reverse="Which of these statements about loading payloads is false?",
            truths=[
                "Loading a payload writes nothing in the root layer.",
                "Each stage opened on the shot has its own loaded payloads.",
                "A reference is loaded whatever the state of the payloads.",
                "Unloading a payload leaves intact the file that payload targets.",
            ],
            falsehoods=[
                "Unloading a payload removes it from the root layer.",
                "The state of the payloads is written in the session layer.",
                "Save records in the shot the list of the loaded payloads.",
                "Unloading a payload on one stage unloads it on the other stages.",
                "A reference is unloaded like a payload with an Unload on its prim.",
                "An unloaded payload has to be written again with AddPayload to come back.",
            ],
            card="Loading a payload or not is a state of the {{turquoise:stage}}: no {{ciel:layer}} writes it.",
            explanation="`stage.Load(path)` and `stage.Unload(path)` change what this {{turquoise:stage}} reads, not what the files write: the payload stays in the root layer, and nothing is added to the session layer. Another stage opened on the same shot has its own state. References are not concerned: they are loaded in every case.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="payloads-apres-unload",
        level=2,
        source="practice",
        figure="unloadedPrim",
        code=DECHARGE,
        decoys=["False False 0", "False True 1", "True True 0", "True False 1", "False False 1", "True True 1", "True False 0"],
        truths=[
            'tree1.IsValid() and tree1.IsDefined()',
            'tree1.HasAuthoredPayloads()',
            'len(tree1.GetPrimStack()) == 1',
            'len(list(stage.Traverse())) == 1',
        ],
        falsehoods=[
            'tree1.IsValid() and tree1.IsLoaded()',
            'not tree1.HasAuthoredPayloads()',
            'len(tree1.GetPrimStack()) == 2',
            'len(list(stage.Traverse())) == 2',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Tree1` n'a-t-il plus de type après le `Unload` ?",
                "Son type venait du payload et le stage a cessé de le lire.",
                [
                    "Unload retire le payload du root layer.",
                    "Un prim déchargé reprend le type de son parent Set.",
                    "Le plan avait donné à Tree1 un type que Unload efface.",
                    "Unload passe le prim en over dans le root layer du plan.",
                    "Le fichier de l'asset perd son default prim au moment du Unload.",
                ],
            ),
            card="Après `Unload`, le {{or:prim}} est fait de son seul prim spec du plan : ce que le payload apportait ne se lit plus.",
            explanation="Le plan écrit `def \"Tree1\"`, sans {{violet:type}}, avec un payload. Chargé, le prim reçoit en plus le prim spec `def Xform \"Tree\"` de l'asset. Après `stage.Unload`, le {{turquoise:stage}} ne lit plus ce fichier : il reste un prim spec, sans type ni enfant. Le prim est toujours valide, et son payload toujours écrit. `Traverse()` passe un prim non chargé : il ne rend que `Set`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Tree1` have no type after the `Unload`?",
                "Its type came from the payload and the stage stopped reading it.",
                [
                    "Unload removes the payload from the root layer.",
                    "An unloaded prim takes back the type of its parent Set.",
                    "The shot had given Tree1 a type that Unload erases.",
                    "Unload turns the prim into an over in the root layer of the shot.",
                    "The file of the asset loses its default prim when Unload is called.",
                ],
            ),
            card="After `Unload`, the {{or:prim}} is made of its prim spec of the shot alone: what the payload brought no longer reads.",
            explanation="The shot writes `def \"Tree1\"`, with no {{violet:type}}, with a payload. Loaded, the prim also receives the prim spec `def Xform \"Tree\"` of the asset. After `stage.Unload`, the {{turquoise:stage}} no longer reads that file: one prim spec is left, with no type and no child. The prim is still valid, and its payload still written. `Traverse()` skips a prim that is not loaded: it returns `Set` alone.",
        ),
    ),
    api_question(
        id="payloads-opinions-du-plan",
        level=2,
        source="practice",
        figure="unloadedPrim",
        code=OPINIONS_DU_PLAN,
        decoys=["(4, 0, 0) True 2", "(4, 0, 0) False 1", "(4, 0, 0) False 0", "(0, 0, 0) True 1", "(0, 0, 0) True 2", "None True 1", "None False 1", "None False 0"],
        truths=[
            'tree1.GetTypeName() == ""',
            'tree1.IsLoaded() == False',
            'len(tree1.GetAttributes()) == 2',
            'len(tree1.GetChildren()) == 0',
        ],
        falsehoods=[
            'tree1.GetTypeName() == "Xform"',
            'tree1.IsLoaded() == True',
            'len(tree1.GetAttributes()) == 0',
            'len(tree1.GetChildren()) == 1',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi la place de `Tree1` se lit-elle encore après le `Unload` ?",
                "Elle est écrite dans le plan et Unload ne touche pas au plan.",
                [
                    "Elle est écrite dans le fichier de l'asset.",
                    "Unload garde en mémoire les valeurs que le payload apportait.",
                    "Un xformOp se lit dans le fichier du payload même déchargé.",
                    "Le stage recopie la place dans le session layer avant de décharger.",
                    "AddTranslateOp écrit sa valeur dans l'asset et un asset reste chargé.",
                ],
            ),
            card="Les opinions du plan sur un {{or:prim}} ne dépendent pas de son payload : elles se lisent, chargé ou non.",
            explanation="`AddTranslateOp().Set(...)` écrit dans le root layer du plan, sur le prim spec de `Tree1`. `stage.Unload` ne change aucun {{ciel:layer}} : il cesse de lire le fichier du payload. Le prim garde donc son prim spec du plan, avec `xformOp:translate` et `xformOpOrder`, et son payload reste écrit.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the position of `Tree1` still read after the `Unload`?",
                "It is written in the shot and Unload does not touch the shot.",
                [
                    "It is written in the file of the asset.",
                    "Unload keeps in memory the values the payload brought.",
                    "An xformOp reads in the file of the payload even when unloaded.",
                    "The stage copies the position into the session layer before unloading.",
                    "AddTranslateOp writes its value in the asset and an asset stays loaded.",
                ],
            ),
            card="The opinions of the shot about a {{or:prim}} do not depend on its payload: they read, loaded or not.",
            explanation="`AddTranslateOp().Set(...)` writes in the root layer of the shot, on the prim spec of `Tree1`. `stage.Unload` changes no {{ciel:layer}}: it stops reading the file of the payload. So the prim keeps its prim spec of the shot, with `xformOp:translate` and `xformOpOrder`, and its payload stays written.",
        ),
    ),
    api_question(
        id="payloads-load-none",
        level=2,
        source="practice",
        figure="stageState",
        code=LOAD_NONE,
        decoys=["1 1", "0 0", "1 0", "2 1", "0 2", "1 2", "2 2"],
        truths=[
            'len(list(unloaded.Traverse())) == 3',
            'len(list(stage.Traverse())) == 5',
            'len(unloaded.FindLoadable()) == 1',
            'unloaded_barrel.IsLoaded() == True',
        ],
        falsehoods=[
            'len(list(unloaded.Traverse())) == 5',
            'len(list(stage.Traverse())) == 3',
            'len(unloaded.FindLoadable()) == 0',
            'unloaded_tree.IsLoaded() == True',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Barrel1` garde-t-il son enfant dans le stage `unloaded` ?",
                "Barrel1 porte une reference et LoadNone laisse les references chargées.",
                [
                    "Barrel1 a été créé après Tree1 dans le plan.",
                    "LoadNone charge le dernier prim écrit dans le root layer.",
                    "Le premier stage avait déjà chargé Barrel1 pour les deux stages.",
                    "LoadNone décharge un prim par fichier et Tree1 passe avant Barrel1.",
                    "Une reference vers un stage en mémoire reste chargée mais pas vers un fichier.",
                ],
            ),
            card="`Usd.Stage.LoadNone` ouvre le plan sans ses payloads. Les references, elles, sont chargées dans tous les cas.",
            explanation="Les deux prims visent le même asset, `Tree1` par un payload, `Barrel1` par une reference. `Usd.Stage.Open(..., Usd.Stage.LoadNone)` ne charge aucun payload : `Tree1` reste sans enfant, et `FindLoadable()` le signale. La reference de `Barrel1` est composée comme d'habitude. Le premier {{turquoise:stage}} garde son propre état : tout y est chargé.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Barrel1` keep its child in the `unloaded` stage?",
                "Barrel1 holds a reference and LoadNone leaves references loaded.",
                [
                    "Barrel1 was created after Tree1 in the shot.",
                    "LoadNone loads the last prim written in the root layer.",
                    "The first stage had already loaded Barrel1 for both stages.",
                    "LoadNone unloads one prim per file and Tree1 comes before Barrel1.",
                    "A reference to a stage in memory stays loaded but not one to a file.",
                ],
            ),
            card="`Usd.Stage.LoadNone` opens the shot without its payloads. References are loaded in every case.",
            explanation="Both prims target the same asset, `Tree1` through a payload, `Barrel1` through a reference. `Usd.Stage.Open(..., Usd.Stage.LoadNone)` loads no payload: `Tree1` stays with no child, and `FindLoadable()` reports it. The reference of `Barrel1` is composed as usual. The first {{turquoise:stage}} keeps its own state: everything is loaded there.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="payloads-etat-non-ecrit",
        level=3,
        source="practice",
        figure="stageState",
        code=ETAT_NON_ECRIT.replace("  # False True", ""),
        checks=['not tree1.IsLoaded()', 'other.GetPrimAtPath("/Set/Tree1").IsLoaded()', '"payload" in text'],
        explanation_code=ETAT_NON_ECRIT,
        fr=statements(
            context="Une artiste décharge l'arbre pour alléger son plan. Sa collègue ouvre le même plan : chez elle, l'arbre est chargé.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi l'arbre est chargé dans le second stage. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Chaque stage a son propre état de chargement.",
                "Le root layer n'écrit pas quels payloads sont chargés.",
                "Un stage ouvert sans option charge les payloads du plan.",
                "Ouvrir le plan avec LoadNone donnerait un stage sans l'arbre.",
            ],
            falsehoods=[
                "Unload a retiré le payload du root layer.",
                "Le second stage partage l'état de chargement du premier.",
                "Unload écrit son état dans le session layer du premier stage.",
                "Le texte du root layer change quand un payload est déchargé.",
                "Le second stage recharge l'arbre parce que le premier stage est resté ouvert.",
                "L'arbre revient car un Unload dure le temps d'un seul parcours du stage.",
            ],
            card="L'état de chargement appartient à chaque {{turquoise:stage}} : il ne voyage pas avec le fichier.",
            explanation="`stage.Unload` ne change que ce {{turquoise:stage}} : le root layer garde son payload, et son texte est le même avant et après. Le second stage est ouvert sans option : il charge les payloads qu'il trouve. Pour ouvrir le plan sans l'arbre, la collègue passerait `Usd.Stage.LoadNone` à `Open`, puis chargerait ce dont elle a besoin.",
        ),
        en=statements(
            context="An artist unloads the tree to make her shot lighter. Her colleague opens the same shot: there, the tree is loaded.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the tree is loaded in the second stage. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Each stage opened on the shot has its own loading state.",
                "The root layer does not write which payloads are loaded.",
                "A stage opened with no option loads the payloads of the shot.",
                "Opening the shot with LoadNone would give a stage without the tree.",
            ],
            falsehoods=[
                "Unload removed the payload from the root layer.",
                "The second stage shares the loading state of the first one.",
                "Unload writes its state in the session layer of the first stage.",
                "The text of the root layer changes when a payload is unloaded.",
                "The second stage loads the tree again because the first stage was left open.",
                "The tree comes back because an Unload lasts for a single traversal of the stage.",
            ],
            card="The loading state belongs to each {{turquoise:stage}}: it does not travel with the file.",
            explanation="`stage.Unload` only changes this {{turquoise:stage}}: the root layer keeps its payload, and its text is the same before and after. The second stage is opened with no option: it loads the payloads it finds. To open the shot without the tree, the colleague would pass `Usd.Stage.LoadNone` to `Open`, then load what she needs.",
        ),
    ),
    question(
        id="payloads-enfant-invalide",
        level=3,
        source="practice",
        figure="unloadedPrim",
        code=ENFANT_INVALIDE.replace("  # False", "").replace("  # 3.0", ""),
        checks=['unloaded.GetPrimAtPath("/Set/Tree1").IsLoaded()', 'crown.IsValid()', 'crown.GetAttribute("height").Get() == 3.0'],
        explanation_code=ENFANT_INVALIDE,
        fr=statements(
            context="Un script lit la hauteur du feuillage. Sur un plan ouvert sans ses payloads, le prim `Crown` est invalide.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi `Crown` est invalide au premier essai. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Crown vient du payload et non du root layer du plan.",
                "Le plan écrit un payload sur Tree1 et rien sur Crown.",
                "Charger le payload de Tree1 rend le prim Crown valide sur ce stage.",
                "Tant que le payload de Tree1 est déchargé le stage ne connaît pas Crown.",
            ],
            falsehoods=[
                "Crown est écrit dans le root layer sous Tree1.",
                "LoadNone a effacé Crown du fichier de l'asset sur le disque.",
                "Le path de Crown a changé dans le stage ouvert avec LoadNone.",
                "Un prim invalide redevient valide dès que le script lit un de ses attributs.",
                "GetPrimAtPath charge le payload de Tree1 quand le path est celui d'un enfant.",
                "Le plan doit être enregistré puis ouvert de nouveau pour que Tree1 retrouve Crown.",
            ],
            card="Un {{or:prim}} apporté par un payload n'existe pas sur le {{turquoise:stage}} tant que ce payload n'est pas chargé.",
            explanation="Le plan n'écrit que `Tree1` et son payload : `Crown` vient du fichier de l'asset. Ouvert avec `Usd.Stage.LoadNone`, le {{turquoise:stage}} ne lit pas ce fichier : `GetPrimAtPath(\"/Set/Tree1/Crown\")` rend un prim invalide. `unloaded.Load(\"/Set/Tree1\")` charge le payload : le même path rend alors le prim, et sa hauteur se lit.",
        ),
        en=statements(
            context="A script reads the height of the crown. On a shot opened without its payloads, the prim `Crown` is invalid.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why `Crown` is invalid at the first try. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Crown comes from the payload and not from the root layer.",
                "The shot writes a payload on Tree1 and nothing on Crown.",
                "Loading the payload of Tree1 makes the prim Crown valid on this stage.",
                "As long as the payload of Tree1 is unloaded the stage does not know Crown.",
            ],
            falsehoods=[
                "Crown is written in the root layer under Tree1.",
                "LoadNone erased Crown from the file of the asset on disk.",
                "The path of Crown changed in the stage opened with LoadNone.",
                "An invalid prim becomes valid again as soon as the script reads one of its attributes.",
                "GetPrimAtPath loads the payload of Tree1 when the path is the one of a child.",
                "The shot has to be saved and then opened again for Tree1 to get Crown back.",
            ],
            card="A {{or:prim}} brought by a payload does not exist on the {{turquoise:stage}} as long as that payload is not loaded.",
            explanation="The shot only writes `Tree1` and its payload: `Crown` comes from the file of the asset. Opened with `Usd.Stage.LoadNone`, the {{turquoise:stage}} does not read that file: `GetPrimAtPath(\"/Set/Tree1/Crown\")` returns an invalid prim. `unloaded.Load(\"/Set/Tree1\")` loads the payload: the same path then returns the prim, and its height reads.",
        ),
    ),
]
