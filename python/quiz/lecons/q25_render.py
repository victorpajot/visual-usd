"""Quiz de la leçon 25, « Render settings, AOV et LPE ».

Niveau 1 : reconnaître ce qu'est un RenderSettings, ce que sont un RenderProduct et un RenderVar, ce qu'est la source d'un AOV.
Niveau 2 : prédire le RenderSettings que le stage désigne, les fallbacks d'un RenderVar, l'ordre des AOV d'une image.
Niveau 3 : diagnostiquer un stage qui ne désigne aucun rendu, une LPE dont sourceType reste raw.
"""

from quiz.model import API, api_question, question, statements

LESSON = "render"

ENTETE = """
from pxr import Gf, Usd, UsdRender

stage = Usd.Stage.CreateInMemory()
full = UsdRender.Settings.Define(stage, "/Render/Full")
half = UsdRender.Settings.Define(stage, "/Render/Half")
half.CreateResolutionAttr(Gf.Vec2i(1280, 720))
image = UsdRender.Product.Define(stage, "/Render/Image")
names = ["color", "diffuse", "alpha", "depth"]
aovs = [UsdRender.Var.Define(stage, "/Render/Vars/" + name) for name in names]
"""

CHOISI = ENTETE + """stage.SetMetadata("renderSettingsPrimPath", "/Render/Half")
chosen = UsdRender.Settings.GetStageRenderSettings(stage)
print(chosen.GetPrim().GetName(), chosen.GetResolutionAttr().Get())
"""

FALLBACKS = ENTETE + """color = aovs[0]
print(color.GetSourceTypeAttr().Get(), color.GetDataTypeAttr().Get())
"""

ORDRE = ENTETE + """ordered_vars = image.CreateOrderedVarsRel()
ordered_vars.SetTargets([aov.GetPath() for aov in aovs])
print(*[path.name for path in ordered_vars.GetTargets()])
"""

SANS_RENDU = ENTETE + """half.CreateProductsRel().SetTargets([image.GetPath()])
chosen = UsdRender.Settings.GetStageRenderSettings(stage)
print(bool(chosen))  # False
"""

LPE_RAW = ENTETE + """diffuse = aovs[1]
diffuse.CreateSourceNameAttr("C<RD>[<L.>O]")
print(diffuse.GetSourceTypeAttr().Get())  # raw
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="render-settings",
        level=1,
        source="concept",
        figure="renderPrims",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un RenderSettings est vraie ?", "Une seule de ces phrases décrit correctement un RenderSettings. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un RenderSettings est fausse ?",
            truths=[
                "Un RenderSettings est un prim du stage.",
                "Un RenderSettings porte la résolution du rendu.",
                "Un RenderSettings désigne sa caméra par une relationship.",
                "Une métadonnée du layer dit quel RenderSettings rendre.",
            ],
            falsehoods=[
                "Un RenderSettings est un layer du stage.",
                "Un RenderSettings porte la position de la caméra.",
                "Un RenderSettings désigne sa caméra par un attribut inputs.",
                "Un attribut de la caméra dit quel RenderSettings rendre.",
                "Un stage ne peut contenir qu'un seul prim RenderSettings à la fois.",
                "Un RenderSettings est un fichier que le moteur lit avant le stage.",
            ],
            card="Un RenderSettings est un {{or:prim}}, rangé sous `/Render`. Il porte la résolution, désigne la caméra et les images. Le layer dit lequel rendre.",
            explanation="Les réglages d'un rendu sont dans la scène : un {{or:prim}} RenderSettings, rangé sous `/Render`. Il porte la résolution, et deux relationships désignent sa caméra et ses images. Un stage peut en contenir plusieurs : la métadonnée `renderSettingsPrimPath` du layer dit lequel rendre.",
        ),
        en=statements(
            prompts=["Which of these statements about a RenderSettings is true?", "Only one of these sentences describes a RenderSettings correctly. Which one?"],
            reverse="Which of these statements about a RenderSettings is false?",
            truths=[
                "A RenderSettings is a prim of the stage.",
                "A RenderSettings holds the resolution of the render.",
                "A RenderSettings points at its camera with a relationship.",
                "A metadata of the layer tells which RenderSettings to render.",
            ],
            falsehoods=[
                "A RenderSettings is a layer of the stage.",
                "A RenderSettings holds the position of the camera.",
                "A RenderSettings points at its camera with an inputs attribute.",
                "An attribute of the camera tells which RenderSettings to render.",
                "A stage can only contain a single RenderSettings prim at a time.",
                "A RenderSettings is a file that the renderer reads before the stage.",
            ],
            card="A RenderSettings is a {{or:prim}}, stored under `/Render`. It holds the resolution, points at the camera and the images. The layer tells which one to render.",
            explanation="The settings of a render are in the scene: a RenderSettings {{or:prim}}, stored under `/Render`. It holds the resolution, and two relationships point at its camera and its images. A stage can contain several: the `renderSettingsPrimPath` metadata of the layer tells which one to render.",
        ),
    ),
    question(
        id="render-product",
        level=1,
        source="concept",
        figure="renderChain",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les images et les AOV est vraie ?", "Une seule de ces phrases décrit correctement les images et les AOV. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les images et les AOV est fausse ?",
            truths=[
                "Un prim RenderVar décrit un AOV du rendu.",
                "Un RenderProduct décrit une image à écrire.",
                "La relationship orderedVars liste les AOV d'une image.",
                "La relationship products liste les images d'un rendu.",
            ],
            falsehoods=[
                "Un prim RenderVar décrit une caméra.",
                "Un RenderProduct décrit une lampe du rendu.",
                "La relationship orderedVars liste les lampes d'une image.",
                "La relationship products liste les AOV d'une caméra.",
                "Les AOV d'une image sont des attributs écrits sur son RenderProduct.",
                "Un RenderVar ne peut servir qu'à une seule image du stage.",
            ],
            card="Un RenderProduct décrit une image, un RenderVar un AOV. `products` va du rendu à ses images, `orderedVars` de chaque image à ses AOV.",
            explanation="Chaque image à écrire est un {{or:prim}} RenderProduct, chaque AOV un prim RenderVar. La relationship `products` du RenderSettings désigne ses images ; la relationship `orderedVars` de chaque image désigne ses AOV, dans l'ordre. Un même RenderVar peut être désigné par plusieurs images.",
        ),
        en=statements(
            prompts=["Which of these statements about images and AOVs is true?", "Only one of these sentences describes images and AOVs correctly. Which one?"],
            reverse="Which of these statements about images and AOVs is false?",
            truths=[
                "A RenderVar prim describes one AOV of an image.",
                "A RenderProduct describes an image to write.",
                "The orderedVars relationship lists the AOVs of an image.",
                "The products relationship lists the images of a render.",
            ],
            falsehoods=[
                "A RenderVar prim describes a camera.",
                "A RenderProduct describes a light of the render.",
                "The orderedVars relationship lists the lights of an image.",
                "The products relationship lists the AOVs of a camera.",
                "The AOVs of an image are attributes written on its RenderProduct.",
                "A RenderVar can only be used by a single image of the stage.",
            ],
            card="A RenderProduct describes an image, a RenderVar an AOV. `products` goes from the render to its images, `orderedVars` from each image to its AOVs.",
            explanation="Each image to write is a RenderProduct {{or:prim}}, each AOV a RenderVar prim. The `products` relationship of the RenderSettings points at its images; the `orderedVars` relationship of each image points at its AOVs, in order. The same RenderVar can be pointed at by several images.",
        ),
    ),
    question(
        id="render-source",
        level=1,
        source="concept",
        figure="renderSources",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur la source d'un AOV est vraie ?", "Une seule de ces phrases décrit correctement la source d'un AOV. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur la source d'un AOV est fausse ?",
            truths=[
                "Une LPE s'écrit dans l'attribut sourceName.",
                "L'attribut sourceType dit comment lire sourceName.",
                "L'attribut sourceName nomme ce que le moteur de rendu calcule.",
                "Une LPE décrit des chemins de lumière depuis la caméra.",
            ],
            falsehoods=[
                "Une LPE s'écrit dans l'attribut dataType.",
                "L'attribut sourceType dit où écrire l'image.",
                "L'attribut sourceName porte le nom du fichier de l'image.",
                "Une LPE décrit la position des lampes dans la scène.",
                "Une LPE s'écrit sur chaque lampe du stage dans sa collection lightLink.",
                "L'attribut sourceType dit dans quel ordre les AOV sont rangés dans l'image.",
            ],
            card="`sourceName` nomme ce que le moteur de rendu calcule pour l'AOV. `sourceType` dit comment lire ce nom : avec `lpe`, c'est une light path expression.",
            explanation="Un RenderVar décrit sa source en deux attributs. `sourceName` nomme ce que le moteur de rendu calcule. `sourceType` dit comment lire ce nom : `raw`, un nom que le moteur connaît ; `primvar`, le nom d'un primvar ; `lpe`, une light path expression, qui décrit des chemins de lumière de la caméra à la source.",
        ),
        en=statements(
            prompts=["Which of these statements about the source of an AOV is true?", "Only one of these sentences describes the source of an AOV correctly. Which one?"],
            reverse="Which of these statements about the source of an AOV is false?",
            truths=[
                "An LPE is written in the sourceName attribute.",
                "The sourceType attribute tells how to read sourceName.",
                "The sourceName attribute names what the renderer computes.",
                "An LPE describes light paths starting from the camera.",
            ],
            falsehoods=[
                "An LPE is written in the dataType attribute.",
                "The sourceType attribute tells where to write the image.",
                "The sourceName attribute holds the file name of the image.",
                "An LPE describes the position of the lights in the scene.",
                "An LPE is written on each light of the stage in its lightLink collection.",
                "The sourceType attribute tells in which order the AOVs are stored in the image.",
            ],
            card="`sourceName` names what the renderer computes for the AOV. `sourceType` tells how to read this name: with `lpe`, it is a light path expression.",
            explanation="A RenderVar describes its source in two attributes. `sourceName` names what the renderer computes. `sourceType` tells how to read this name: `raw`, a name the renderer knows; `primvar`, the name of a primvar; `lpe`, a light path expression, which describes light paths from the camera to the source.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="render-choisi",
        level=2,
        source="practice",
        figure="renderPrims",
        code=CHOISI,
        decoys=["Full (1280, 720)", "Half (2048, 1080)", "Full (2048, 1080)", "Half (640, 360)", "Full (640, 360)", "Half (1920, 1080)", "Full (1920, 1080)"],
        truths=[
            'full.GetResolutionAttr().Get() == (2048, 1080)',
            'half.GetResolutionAttr().HasAuthoredValue()',
            'not full.GetResolutionAttr().HasAuthoredValue()',
            'stage.GetMetadata("renderSettingsPrimPath") == "/Render/Half"',
        ],
        falsehoods=[
            'full.GetResolutionAttr().Get() == (1280, 720)',
            'full.GetResolutionAttr().HasAuthoredValue()',
            'not half.GetResolutionAttr().HasAuthoredValue()',
            'stage.GetMetadata("renderSettingsPrimPath") == "/Render/Full"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `GetStageRenderSettings` rend-il `Half` alors que `Full` est défini avant lui ?",
                "La métadonnée renderSettingsPrimPath du layer nomme Half.",
                [
                    "Half est le dernier RenderSettings défini.",
                    "Le stage choisit le RenderSettings de plus petite résolution.",
                    "Un RenderSettings sans résolution écrite est ignoré par le stage.",
                    "Half est le seul RenderSettings rangé sous le prim Render.",
                    "Le RenderSettings qui désigne une image passe avant celui qui n'en désigne pas.",
                ],
            ),
            card="Un stage peut contenir plusieurs RenderSettings. `GetStageRenderSettings` rend celui que nomme la métadonnée `renderSettingsPrimPath`.",
            explanation="Le stage contient deux RenderSettings. La métadonnée `renderSettingsPrimPath` nomme `/Render/Half` : c'est lui que `GetStageRenderSettings` rend. Sa résolution est écrite : (1280, 720). Celle de Full ne l'est pas : il garde le fallback, (2048, 1080).",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `GetStageRenderSettings` return `Half` when `Full` is defined before it?",
                "The renderSettingsPrimPath metadata of the layer names Half.",
                [
                    "Half is the last RenderSettings defined.",
                    "The stage picks the RenderSettings with the smallest resolution.",
                    "A RenderSettings with no written resolution is ignored by the stage.",
                    "Half is the only RenderSettings stored under the Render prim.",
                    "The RenderSettings that points at an image comes before the one that points at none.",
                ],
            ),
            card="A stage can contain several RenderSettings. `GetStageRenderSettings` returns the one that the `renderSettingsPrimPath` metadata names.",
            explanation="The stage contains two RenderSettings. The `renderSettingsPrimPath` metadata names `/Render/Half`: this is the one `GetStageRenderSettings` returns. Its resolution is written: (1280, 720). The one of Full is not: it keeps the fallback, (2048, 1080).",
        ),
    ),
    api_question(
        id="render-fallbacks",
        level=2,
        source="practice",
        figure="renderSources",
        code=FALLBACKS,
        decoys=["lpe color3f", "raw float", "raw color4f", "primvar color3f", "lpe color3d", "primvar float", "raw float3"],
        truths=[
            'color.GetSourceNameAttr().Get() == ""',
            'color.GetPrim().GetTypeName() == "RenderVar"',
            'not color.GetSourceTypeAttr().HasAuthoredValue()',
            'not color.GetDataTypeAttr().HasAuthoredValue()',
        ],
        falsehoods=[
            'color.GetSourceNameAttr().Get() == "color"',
            'color.GetPrim().GetTypeName() == "RenderProduct"',
            'color.GetSourceTypeAttr().HasAuthoredValue()',
            'color.GetDataTypeAttr().HasAuthoredValue()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `sourceType` et `dataType` ont-ils une valeur alors que le script n'en écrit aucune ?",
                "Le schéma RenderVar leur donne un fallback.",
                [
                    "Define écrit ces attributs dans le layer.",
                    "Le nom du prim donne sa valeur à chacun de ses attributs.",
                    "Le RenderProduct transmet ces deux valeurs à chacun de ses AOV.",
                    "Un attribut de type token vaut toujours le nom de son prim.",
                    "Le moteur de rendu remplit ces attributs à l'ouverture du stage.",
                ],
            ),
            card="Sans valeur écrite, un RenderVar lit les fallbacks de son schéma : `sourceType` vaut `raw`, `dataType` vaut `color3f`.",
            explanation="Le script définit le RenderVar sans rien écrire dessus. `Get()` rend alors les fallbacks du schéma : `raw` pour `sourceType`, `color3f` pour `dataType`. `sourceName`, lui, a pour fallback une chaîne vide : c'est le seul des trois qu'il faut toujours écrire.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why do `sourceType` and `dataType` have a value when the script writes none?",
                "The RenderVar schema gives them a fallback.",
                [
                    "Define writes them both in the layer.",
                    "The name of the prim gives its value to each of its attributes.",
                    "The RenderProduct passes these two values on to each of its AOVs.",
                    "An attribute of type token is always worth the name of its prim.",
                    "The renderer fills these attributes when the stage is opened.",
                ],
            ),
            card="With no written value, a RenderVar reads the fallbacks of its schema: `sourceType` is `raw`, `dataType` is `color3f`.",
            explanation="The script defines the RenderVar and writes nothing on it. `Get()` then returns the fallbacks of the schema: `raw` for `sourceType`, `color3f` for `dataType`. `sourceName` has an empty string as its fallback: it is the only one of the three that always has to be written.",
        ),
    ),
    api_question(
        id="render-ordre",
        level=2,
        source="practice",
        figure="renderChain",
        code=ORDRE,
        decoys=[
            "alpha color depth diffuse",
            "depth alpha diffuse color",
            "color alpha depth diffuse",
            "diffuse color alpha depth",
            "color diffuse depth alpha",
            "alpha depth color diffuse",
            "depth diffuse alpha color",
        ],
        truths=[
            'len(ordered_vars.GetTargets()) == 4',
            'ordered_vars.GetName() == "orderedVars"',
            'ordered_vars.GetTargets()[0] == aovs[0].GetPath()',
            'image.GetPrim().HasRelationship("orderedVars")',
        ],
        falsehoods=[
            'len(ordered_vars.GetTargets()) == 1',
            'ordered_vars.GetName() == "products"',
            'ordered_vars.GetTargets()[0] == aovs[1].GetPath()',
            'image.GetPrim().HasAttribute("orderedVars")',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi les AOV ne sortent-ils pas dans l'ordre alphabétique ?",
                "Une relationship garde ses cibles dans l'ordre où on les lui donne.",
                [
                    "Les AOV sortent du plus récent au plus ancien.",
                    "Le stage trie les AOV par type de données puis par nom de source.",
                    "Un RenderProduct range ses AOV par ordre de taille.",
                    "Les prims de type RenderVar sont parcourus dans un ordre tiré au hasard.",
                    "La relationship trie ses cibles par longueur de path.",
                ],
            ),
            card="`orderedVars` garde ses cibles dans l'ordre où `SetTargets` les reçoit : c'est l'ordre des AOV de l'image.",
            explanation="`SetTargets` écrit les quatre paths dans l'ordre de la liste : color, diffuse, alpha, depth. `GetTargets()` les rend dans cet ordre. C'est le rôle de `orderedVars` : dire au moteur de rendu et aux outils dans quel ordre ranger les AOV de l'image.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why do the AOVs not come out in alphabetical order?",
                "A relationship keeps its targets in the order they are given to it.",
                [
                    "The AOVs come out from the newest to the oldest.",
                    "The stage sorts the AOVs by data type then by source name.",
                    "A RenderProduct stores its AOVs by order of size.",
                    "The prims of type RenderVar are traversed in an order drawn at random.",
                    "The relationship sorts its targets by path length.",
                ],
            ),
            card="`orderedVars` keeps its targets in the order `SetTargets` receives them: this is the order of the AOVs of the image.",
            explanation="`SetTargets` writes the four paths in the order of the list: color, diffuse, alpha, depth. `GetTargets()` returns them in this order. This is the role of `orderedVars`: telling the renderer and the tools in which order to store the AOVs of the image.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="render-sans-rendu",
        level=3,
        source="code",
        figure="renderPrims",
        code=SANS_RENDU.replace("  # False", ""),
        checks=['not chosen', 'not stage.HasAuthoredMetadata("renderSettingsPrimPath")', 'len(half.GetProductsRel().GetTargets()) == 1'],
        explanation_code=SANS_RENDU,
        fr=statements(
            context="Le script relie Half à son image. Le stage ne désigne pourtant aucun RenderSettings.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi le stage ne désigne aucun rendu. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le layer ne nomme aucun RenderSettings.",
                "Les deux prims RenderSettings sont bien définis.",
                "La métadonnée renderSettingsPrimPath n'est pas écrite.",
                "Un appel à SetMetadata avec le path de Half corrige le script.",
            ],
            falsehoods=[
                "Le prim Half manque dans le stage.",
                "Le stage contient un RenderSettings de trop.",
                "La relationship products de Half est restée vide.",
                "Un RenderSettings doit désigner une caméra pour être choisi.",
                "Le stage désigne le premier RenderSettings défini quand rien n'est écrit.",
                "Un appel à CreateResolutionAttr sur le prim Full corrige le script.",
            ],
            card="Définir un RenderSettings ne le désigne pas : la métadonnée `renderSettingsPrimPath` du layer doit le nommer.",
            explanation="Les deux RenderSettings existent, et Half désigne bien son image. Mais rien ne dit au stage lequel rendre : la métadonnée `renderSettingsPrimPath` n'est pas écrite, et `GetStageRenderSettings` rend un objet invalide. Il manque `stage.SetMetadata(\"renderSettingsPrimPath\", \"/Render/Half\")`.",
        ),
        en=statements(
            context="The script ties Half to its image. Yet the stage points at no RenderSettings.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the stage points at no render. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The layer names no RenderSettings at all.",
                "The two RenderSettings prims are properly defined.",
                "The renderSettingsPrimPath metadata is not written.",
                "A call to SetMetadata with the path of Half fixes the script.",
            ],
            falsehoods=[
                "The Half prim is missing in the stage.",
                "The stage contains one RenderSettings too many.",
                "The products relationship of Half was left empty.",
                "A RenderSettings has to point at a camera to be picked.",
                "The stage points at the first RenderSettings defined when nothing is written.",
                "A call to CreateResolutionAttr on the Full prim fixes the script.",
            ],
            card="Defining a RenderSettings does not point at it: the `renderSettingsPrimPath` metadata of the layer has to name it.",
            explanation="Both RenderSettings exist, and Half does point at its image. But nothing tells the stage which one to render: the `renderSettingsPrimPath` metadata is not written, and `GetStageRenderSettings` returns an invalid object. What is missing is `stage.SetMetadata(\"renderSettingsPrimPath\", \"/Render/Half\")`.",
        ),
    ),
    question(
        id="render-lpe-raw",
        level=3,
        source="practice",
        figure="renderSources",
        code=LPE_RAW.replace("  # raw", ""),
        checks=['diffuse.GetSourceTypeAttr().Get() == "raw"', 'not diffuse.GetSourceTypeAttr().HasAuthoredValue()', 'diffuse.GetSourceNameAttr().Get() == "C<RD>[<L.>O]"'],
        explanation_code=LPE_RAW,
        fr=statements(
            context="Le script écrit une LPE sur le RenderVar diffuse. Rien ne dit pourtant au moteur de rendu que c'est une LPE.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique ce qui manque au RenderVar. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "L'expression est bien écrite dans sourceName.",
                "L'attribut sourceType garde son fallback raw.",
                "Le script n'écrit aucune valeur dans sourceType.",
                "Un appel à CreateSourceTypeAttr avec lpe corrige le script.",
            ],
            falsehoods=[
                "L'expression est écrite dans dataType.",
                "L'attribut sourceType vaut déjà lpe par fallback.",
                "Le script écrit la valeur raw dans sourceType.",
                "Un appel à CreateDataTypeAttr avec lpe corrige le script.",
                "L'attribut sourceType lit le début de sourceName pour reconnaître une LPE.",
                "Une LPE doit être écrite sur le RenderProduct et non sur le RenderVar.",
            ],
            card="Écrire une LPE dans `sourceName` ne suffit pas : `sourceType` doit valoir `lpe`, sinon il garde son fallback `raw`.",
            explanation="Le script écrit l'expression dans `sourceName`, mais ne touche pas à `sourceType` : il garde son fallback, `raw`. Avec `raw`, le nom est passé tel quel au moteur de rendu, comme un nom qu'il connaît. Il manque `diffuse.CreateSourceTypeAttr(\"lpe\")`.",
        ),
        en=statements(
            context="The script writes an LPE on the diffuse RenderVar. Yet nothing tells the renderer that it is an LPE.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains what the RenderVar lacks. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The expression is properly written in sourceName.",
                "The sourceType attribute keeps its raw fallback.",
                "The script writes no value in sourceType.",
                "A call to CreateSourceTypeAttr with lpe fixes the script.",
            ],
            falsehoods=[
                "The expression is written in dataType.",
                "The sourceType attribute is lpe by fallback.",
                "The script writes the raw value in sourceType.",
                "A call to CreateDataTypeAttr with lpe fixes the script.",
                "The sourceType attribute reads the start of sourceName to recognise an LPE.",
                "An LPE has to be written on the RenderProduct and not on the RenderVar.",
            ],
            card="Writing an LPE in `sourceName` is not enough: `sourceType` has to be `lpe`, otherwise it keeps its `raw` fallback.",
            explanation="The script writes the expression in `sourceName`, but does not touch `sourceType`: it keeps its fallback, `raw`. With `raw`, the name is passed as is to the renderer, like a name it knows. What is missing is `diffuse.CreateSourceTypeAttr(\"lpe\")`.",
        ),
    ),
]
