"""Quiz de la leçon 26, « Hydra et les render delegates ».

Niveau 1 : reconnaître ce que fait Hydra, ce qu'est un render delegate, ce qu'est un render context.
Niveau 2 : prédire le shader que lit chaque render context, ce que Hydra tire d'un prim, les purposes d'un rendu.
Niveau 3 : diagnostiquer un material sans sortie universelle, un prim absent de l'image finale.
"""

from quiz.model import API, api_question, question, statements

LESSON = "hydra"

SCENE = """
from pxr import Usd, UsdGeom, UsdRender, UsdShade

stage = Usd.Stage.CreateInMemory()
props = UsdGeom.Xform.Define(stage, "/Set/Props")
props.AddTranslateOp().Set((2, 0, 0))
crate = UsdGeom.Cube.Define(stage, "/Set/Props/Crate")
crate.AddTranslateOp().Set((0, 1, 0))
wood = UsdShade.Material.Define(stage, "/Set/Wood")
names = ["Surface", "Viewport", "Final"]
shaders = [UsdShade.Shader.Define(stage, "/Set/Wood/" + name) for name in names]
surface, viewport, final = [shader.ConnectableAPI() for shader in shaders]
"""

ENTETE = SCENE + """wood.CreateSurfaceOutput().ConnectToSource(surface, "surface")
"""

CONTEXTES = ENTETE + """wood.CreateSurfaceOutput("glslfx").ConnectToSource(viewport, "surface")
for_storm = wood.ComputeSurfaceSource("glslfx")[0]
for_ri = wood.ComputeSurfaceSource("ri")[0]
print(for_storm.GetPrim().GetName(), for_ri.GetPrim().GetName())
"""

QUESTIONS_HYDRA = ENTETE + """UsdShade.MaterialBindingAPI.Apply(props.GetPrim()).Bind(wood)
binding = UsdShade.MaterialBindingAPI(crate)
material = binding.ComputeBoundMaterial()[0]
world = crate.ComputeLocalToWorldTransform(Usd.TimeCode.Default())
print(material.GetPrim().GetName(), world.ExtractTranslation())
"""

PURPOSES = ENTETE + """settings = UsdRender.Settings.Define(stage, "/Render/Settings")
included = settings.GetIncludedPurposesAttr()
print(*included.Get())
"""

SANS_UNIVERSELLE = SCENE + """wood.CreateSurfaceOutput("glslfx").ConnectToSource(viewport, "surface")
for_ri = wood.ComputeSurfaceSource("ri")[0]
print(bool(for_ri))  # False
"""

HORS_IMAGE = ENTETE + """tree = UsdGeom.Cube.Define(stage, "/Set/Tree")
tree.CreatePurposeAttr("proxy")
settings = UsdRender.Settings.Define(stage, "/Render/Settings")
included = settings.GetIncludedPurposesAttr().Get()
print(tree.ComputePurpose() in included)  # False
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="hydra-role",
        level=1,
        source="concept",
        figure="hydraChain",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur Hydra est vraie ?", "Une seule de ces phrases décrit correctement Hydra. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur Hydra est fausse ?",
            truths=[
                "Hydra lit le stage une fois composé.",
                "Hydra suit les changements du stage.",
                "Le viewport de usdview passe par Hydra.",
                "Hydra donne la scène à un moteur de rendu.",
            ],
            falsehoods=[
                "Hydra compose les layers du stage.",
                "Hydra est un format de fichier de scène.",
                "Hydra est le nom du viewport de usdview.",
                "Hydra écrit ses images dans le root layer.",
                "Hydra est un moteur de rendu par rastérisation.",
                "Hydra remplace le stage par ses propres fichiers.",
            ],
            card="Hydra lit le {{turquoise:stage}} composé, suit ses changements, et donne à un moteur de rendu ce qu'il faut dessiner.",
            explanation="Hydra relie une scène à un moteur de rendu. Il lit le {{turquoise:stage}}, une fois les layers composés, pas les fichiers. De chaque prim, il tire ce qu'il faut dessiner : géométrie, matrice, material, lampes. Il ne calcule pas l'image lui-même : c'est le rôle du render delegate.",
        ),
        en=statements(
            prompts=["Which of these statements about Hydra is true?", "Only one of these sentences describes Hydra correctly. Which one?"],
            reverse="Which of these statements about Hydra is false?",
            truths=[
                "Hydra reads the stage once composed.",
                "Hydra tracks the changes of the stage.",
                "The usdview viewport goes through Hydra.",
                "Hydra hands the whole scene over to a renderer.",
            ],
            falsehoods=[
                "Hydra composes the stage layers.",
                "Hydra is a file format made for scenes.",
                "Hydra is the name of the usdview viewport.",
                "Hydra writes its images in the root layer.",
                "Hydra is a renderer that works by rasterization.",
                "Hydra replaces the stage with files of its own.",
            ],
            card="Hydra reads the composed {{turquoise:stage}}, tracks its changes, and hands a renderer what must be drawn.",
            explanation="Hydra ties a scene to a renderer. It reads the {{turquoise:stage}}, once the layers are composed, not the files. From each prim, it takes what must be drawn: geometry, matrix, material, lights. It does not compute the image itself: that is the role of the render delegate.",
        ),
    ),
    question(
        id="hydra-delegate",
        level=1,
        source="concept",
        figure="hydraDelegates",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les render delegates est vraie ?", "Une seule de ces phrases décrit correctement un render delegate. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les render delegates est fausse ?",
            truths=[
                "Storm dessine le viewport du logiciel usdview.",
                "Storm est un render delegate livré avec OpenUSD.",
                "Changer de render delegate ne change pas le stage.",
                "Un render delegate branche un moteur de rendu sur Hydra.",
            ],
            falsehoods=[
                "Storm est un format de fichier de scène USD.",
                "Un render delegate compose les layers du stage.",
                "Un render delegate est un prim rangé dans le stage.",
                "Changer de render delegate demande de réécrire le stage.",
                "Storm est le moteur de rendu final de chaque production.",
                "Chaque stage nomme son render delegate dans une métadonnée.",
            ],
            card="Un render delegate branche un moteur de rendu sur Hydra. Storm, livré avec OpenUSD, dessine le viewport de usdview. Le stage ne change pas.",
            explanation="Un render delegate est un plugin : Hydra lui donne la scène, il calcule l'image. Storm est celui que OpenUSD livre, un moteur temps réel qui dessine le viewport de usdview. Un autre render delegate rend le même stage avec un autre moteur : rien n'est à réécrire.",
        ),
        en=statements(
            prompts=["Which of these statements about render delegates is true?", "Only one of these sentences describes a render delegate correctly. Which one?"],
            reverse="Which of these statements about render delegates is false?",
            truths=[
                "Storm draws the viewport of the usdview tool.",
                "Storm is a render delegate shipped with OpenUSD.",
                "Switching render delegates does not change the stage.",
                "A render delegate plugs a renderer of its own into Hydra.",
            ],
            falsehoods=[
                "Storm is a file format made for USD scenes.",
                "A render delegate composes the layers of a stage.",
                "A render delegate is a prim stored in the stage.",
                "Switching render delegates requires rewriting the stage.",
                "Storm is the final renderer of each and every production.",
                "Each stage names its render delegate in a layer metadata.",
            ],
            card="A render delegate plugs a renderer into Hydra. Storm, shipped with OpenUSD, draws the usdview viewport. The stage does not change.",
            explanation="A render delegate is a plugin: Hydra hands it the scene, it computes the image. Storm is the one OpenUSD ships, a real-time renderer that draws the usdview viewport. Another render delegate renders the same stage with another renderer: nothing has to be rewritten.",
        ),
    ),
    question(
        id="hydra-context",
        level=1,
        source="concept",
        figure="hydraContexts",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les render contexts est vraie ?", "Une seule de ces phrases décrit correctement un render context. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les render contexts est fausse ?",
            truths=[
                "Storm lit la sortie du render context glslfx.",
                "Un material peut porter une sortie par render context.",
                "La sortie universelle ne porte aucun nom de render context.",
                "Sans sortie à son nom un moteur lit la sortie universelle.",
            ],
            falsehoods=[
                "Storm lit la sortie du render context ri.",
                "Chaque render context demande son propre prim Material.",
                "Sans sortie à son nom un moteur dessine le prim en noir.",
                "Le render context est un attribut écrit sur chaque Shader.",
                "La sortie universelle est lue avant celle du render context.",
                "Le nom du render context est écrit dans le prim RenderSettings.",
            ],
            card="Un material porte une sortie par render context. Storm lit celle de `glslfx`. Sans sortie à son nom, un moteur lit la sortie universelle.",
            explanation="Un même material sert plusieurs moteurs de rendu : il porte une sortie par render context, comme `outputs:glslfx:surface` pour Storm. La sortie sans nom, `outputs:surface`, est universelle : un moteur la lit quand le material n'a pas de sortie à son nom.",
        ),
        en=statements(
            prompts=["Which of these statements about render contexts is true?", "Only one of these sentences describes a render context correctly. Which one?"],
            reverse="Which of these statements about render contexts is false?",
            truths=[
                "Storm reads the output of the glslfx render context.",
                "A material can hold one output per render context.",
                "The universal output carries no render context name.",
                "With no output under its name a renderer reads the universal one.",
            ],
            falsehoods=[
                "Storm reads the output of the ri render context.",
                "Each render context requires a Material prim of its own.",
                "With no output under its name a renderer draws the prim in black.",
                "The render context is an attribute written on each Shader.",
                "The universal output is read before the one of the render context.",
                "The name of the render context is written in the RenderSettings prim.",
            ],
            card="A material holds one output per render context. Storm reads the one of `glslfx`. With no output under its name, a renderer reads the universal output.",
            explanation="One material serves several renderers: it holds one output per render context, such as `outputs:glslfx:surface` for Storm. The output with no name, `outputs:surface`, is universal: a renderer reads it when the material has no output under its name.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="hydra-contextes",
        level=2,
        source="practice",
        figure="hydraContexts",
        code=CONTEXTES,
        decoys=["Surface Viewport", "Viewport Viewport", "Surface Surface", "Viewport Final", "Final Surface", "Surface Final", "Final Viewport"],
        truths=[
            'wood.ComputeSurfaceSource()[0].GetPath() == shaders[0].GetPath()',
            'wood.ComputeSurfaceSource("ri")[0].GetPath() == shaders[0].GetPath()',
            'wood.ComputeSurfaceSource("glslfx")[0].GetPath() == shaders[1].GetPath()',
            'wood.GetSurfaceOutput("glslfx").GetFullName() == "outputs:glslfx:surface"',
        ],
        falsehoods=[
            'wood.ComputeSurfaceSource()[0].GetPath() == shaders[1].GetPath()',
            'wood.ComputeSurfaceSource("ri")[0].GetPath() == shaders[2].GetPath()',
            'wood.ComputeSurfaceSource("glslfx")[0].GetPath() == shaders[0].GetPath()',
            'wood.GetSurfaceOutput("glslfx").GetFullName() == "outputs:surface:glslfx"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le render context `ri` reçoit-il le shader Surface ?",
                "Wood n'a pas de sortie à ce nom et la sortie universelle répond.",
                [
                    "La sortie glslfx est réservée au moteur Storm.",
                    "Le shader Surface est le premier défini dans le material.",
                    "Un render context inconnu lit le premier shader du stage.",
                    "Le shader Surface porte le nom que le render context ri attend.",
                    "Le render context ri est un autre nom du render context universel.",
                ],
            ),
            card="`ComputeSurfaceSource(render context)` rend le shader de la sortie à ce nom. Sans elle, celui de la sortie universelle.",
            explanation="Wood porte deux sorties : `outputs:surface`, universelle, branchée sur Surface, et `outputs:glslfx:surface`, branchée sur Viewport. Le render context `glslfx` lit la sienne : Viewport. Le render context `ri` n'a pas de sortie à son nom : la sortie universelle répond, Surface.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the `ri` render context get the Surface shader?",
                "Wood has no output under this name and the universal output answers.",
                [
                    "The glslfx output is reserved for the Storm renderer.",
                    "The Surface shader is the first one defined in the material.",
                    "An unknown render context reads the first shader of the stage.",
                    "The Surface shader has the name that the ri render context expects.",
                    "The ri render context is another name of the universal render context.",
                ],
            ),
            card="`ComputeSurfaceSource(render context)` returns the shader of the output under this name. Without it, the one of the universal output.",
            explanation="Wood holds two outputs: `outputs:surface`, universal, connected to Surface, and `outputs:glslfx:surface`, connected to Viewport. The `glslfx` render context reads its own: Viewport. The `ri` render context has no output under its name: the universal output answers, Surface.",
        ),
    ),
    api_question(
        id="hydra-questions",
        level=2,
        source="practice",
        figure="hydraChain",
        code=QUESTIONS_HYDRA,
        decoys=["Wood (0, 1, 0)", "Wood (2, 0, 0)", "Wood (0, 0, 0)", "Props (2, 1, 0)", "Crate (0, 1, 0)", "Props (0, 1, 0)", "Crate (2, 1, 0)"],
        truths=[
            'crate.ComputePurpose() == "default"',
            'crate.ComputeVisibility() == "inherited"',
            'props.GetPrim().HasRelationship("material:binding")',
            'not crate.GetPrim().HasRelationship("material:binding")',
        ],
        falsehoods=[
            'crate.ComputePurpose() == "render"',
            'crate.ComputeVisibility() == "invisible"',
            'crate.GetPrim().HasRelationship("material:binding")',
            'not props.GetPrim().HasRelationship("material:binding")',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi Crate a-t-il un material et une position que le script n'écrit pas sur lui ?",
                "Le binding et la matrice de son ancêtre Props valent aussi pour lui.",
                [
                    "Bind écrit le binding et la matrice sur chaque enfant.",
                    "Un Cube reçoit le premier material défini dans le stage.",
                    "Hydra donne à chaque prim le material et la place de son voisin.",
                    "Le material Wood est rangé sous le même prim que Crate et Props.",
                    "Un prim sans binding lit celui du dernier material que le script définit.",
                ],
            ),
            card="Pour dessiner un prim, il faut ses réponses calculées : le material du binding le plus proche, la matrice dans le monde, ancêtres compris.",
            explanation="Le binding est écrit sur Props : `ComputeBoundMaterial` remonte les ancêtres de Crate et rend Wood. La matrice dans le monde compose celle de Props, (2, 0, 0), et celle de Crate, (0, 1, 0). Ce sont ces réponses calculées, pas les valeurs écrites, qu'il faut pour dessiner un prim.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does Crate have a material and a position that the script does not write on it?",
                "The binding and the matrix of its ancestor Props apply to it as well.",
                [
                    "Bind writes the binding and the matrix on each child.",
                    "A Cube gets the first material defined in the stage.",
                    "Hydra gives each prim the material and the place of its neighbour.",
                    "The Wood material is stored under the same prim as Crate and Props.",
                    "A prim with no binding reads the one of the last material the script defines.",
                ],
            ),
            card="To draw a prim, its computed answers are needed: the material of the closest binding, the matrix in the world, ancestors included.",
            explanation="The binding is written on Props: `ComputeBoundMaterial` walks up the ancestors of Crate and returns Wood. The matrix in the world composes the one of Props, (2, 0, 0), and the one of Crate, (0, 1, 0). These computed answers, not the written values, are what is needed to draw a prim.",
        ),
    ),
    api_question(
        id="hydra-purposes",
        level=2,
        source="practice",
        figure="hydraDelegates",
        code=PURPOSES,
        decoys=["render default", "default proxy", "proxy default", "default guide", "guide default", "render proxy", "proxy render guide"],
        truths=[
            'len(included.Get()) == 2',
            '"proxy" not in included.Get()',
            'not included.HasAuthoredValue()',
            'included.GetName() == "includedPurposes"',
        ],
        falsehoods=[
            'len(included.Get()) == 3',
            '"proxy" in included.Get()',
            'included.HasAuthoredValue()',
            'included.GetName() == "displayPurposes"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `proxy` n'est-il pas dans la liste ?",
                "Le fallback du schéma RenderSettings liste default et render.",
                [
                    "Le purpose proxy n'existe que dans usdview.",
                    "Le stage ne contient aucun prim de purpose proxy.",
                    "Un RenderSettings retire le dernier purpose de sa liste.",
                    "La liste garde les purposes que le script écrit dans le layer.",
                    "Le purpose proxy est réservé aux prims rangés sous un payload.",
                ],
            ),
            card="`includedPurposes` liste les purposes de l'image finale. Son fallback : `default` et `render`. Le purpose `proxy` est pour le viewport.",
            explanation="Le script n'écrit rien sur le RenderSettings : `includedPurposes` rend le fallback du schéma, `default` et `render`. Un prim de purpose `proxy` n'entre pas dans l'image finale. Le viewport de usdview, lui, dessine `default` et `proxy` tant que son menu Display Purposes n'est pas touché.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `proxy` not in the list?",
                "The fallback of the RenderSettings schema lists default and render.",
                [
                    "The proxy purpose exists in usdview and nowhere else.",
                    "The stage contains no prim with the proxy purpose.",
                    "A RenderSettings removes the last purpose from its list.",
                    "The list keeps the purposes the script writes in the layer.",
                    "The proxy purpose is reserved for the prims stored under a payload.",
                ],
            ),
            card="`includedPurposes` lists the purposes of the final image. Its fallback: `default` and `render`. The `proxy` purpose is for the viewport.",
            explanation="The script writes nothing on the RenderSettings: `includedPurposes` returns the fallback of the schema, `default` and `render`. A prim with the `proxy` purpose does not enter the final image. The usdview viewport draws `default` and `proxy` as long as its Display Purposes menu is untouched.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="hydra-sans-universelle",
        level=3,
        source="code",
        figure="hydraContexts",
        code=SANS_UNIVERSELLE.replace("  # False", ""),
        checks=['not for_ri', 'bool(wood.ComputeSurfaceSource("glslfx")[0])', 'not wood.ComputeSurfaceSource()[0]'],
        explanation_code=SANS_UNIVERSELLE,
        fr=statements(
            context="Le script branche un shader pour Storm. Un moteur dont le render context est ri, lui, ne trouve aucun shader.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi ri ne trouve aucun shader. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le material n'a pas de sortie universelle.",
                "Le render context glslfx trouve bien son shader.",
                "Le render context ri n'a aucune sortie à son nom.",
                "Brancher un shader sur la sortie universelle corrige le script.",
            ],
            falsehoods=[
                "Le shader Viewport manque dans le stage.",
                "Le render context ri lit la sortie de glslfx.",
                "Le render context glslfx ne trouve aucun shader.",
                "Brancher un second shader sur la sortie glslfx corrige le script.",
                "Un material doit être relié à un prim avant de rendre son shader.",
                "La sortie universelle est créée d'office avec chaque sortie nommée.",
            ],
            card="Sans sortie à son nom, un render context lit la sortie universelle. Si elle manque aussi, il n'a aucun shader.",
            explanation="Wood ne porte qu'une sortie, `outputs:glslfx:surface`. Le render context `glslfx` y trouve Viewport. Le render context `ri` n'a pas de sortie à son nom, et la sortie universelle `outputs:surface` n'existe pas : `ComputeSurfaceSource(\"ri\")` rend un shader invalide. Il manque `wood.CreateSurfaceOutput().ConnectToSource(surface, \"surface\")`.",
        ),
        en=statements(
            context="The script connects a shader for Storm. A renderer whose render context is ri finds no shader.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why ri finds no shader. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The material has no universal output.",
                "The glslfx render context does find its shader.",
                "The ri render context has no output under its name.",
                "Connecting a shader to the universal output fixes the script.",
            ],
            falsehoods=[
                "The Viewport shader is missing.",
                "The ri render context reads the output of glslfx.",
                "The glslfx render context finds no shader at all.",
                "Connecting a second shader to the glslfx output fixes the script.",
                "A material has to be bound to a prim before it returns its shader.",
                "The universal output is created along with each named output.",
            ],
            card="With no output under its name, a render context reads the universal output. If it is missing too, it has no shader.",
            explanation="Wood holds a single output, `outputs:glslfx:surface`. The `glslfx` render context finds Viewport there. The `ri` render context has no output under its name, and the universal output `outputs:surface` does not exist: `ComputeSurfaceSource(\"ri\")` returns an invalid shader. What is missing is `wood.CreateSurfaceOutput().ConnectToSource(surface, \"surface\")`.",
        ),
    ),
    question(
        id="hydra-hors-image",
        level=3,
        source="practice",
        figure="hydraDelegates",
        code=HORS_IMAGE.replace("  # False", ""),
        checks=['tree.ComputePurpose() == "proxy"', '"proxy" not in included', 'not settings.GetIncludedPurposesAttr().HasAuthoredValue()'],
        explanation_code=HORS_IMAGE,
        fr=statements(
            context="Le viewport de usdview dessine Tree. Dans l'image finale, rendue avec ce RenderSettings, il manque.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi Tree manque dans l'image finale. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le purpose calculé du prim Tree est proxy.",
                "La liste includedPurposes garde son fallback.",
                "Le RenderSettings demande les purposes default et render.",
                "Donner à Tree le purpose render le fait entrer dans l'image finale.",
            ],
            falsehoods=[
                "Le prim Tree est invisible dans le stage.",
                "La liste includedPurposes est écrite dans le layer.",
                "Le RenderSettings demande les purposes default et proxy.",
                "Donner à Tree le purpose guide le fait entrer dans l'image finale.",
                "Le viewport de usdview lit ses purposes dans le prim RenderSettings.",
                "Un prim de purpose proxy est dessiné par chaque moteur de rendu du studio.",
            ],
            card="Le viewport et l'image finale ne dessinent pas les mêmes purposes : `proxy` pour l'un, `render` pour l'autre, `default` pour les deux.",
            explanation="Tree a le purpose `proxy`. Le viewport de usdview le dessine. Le RenderSettings, lui, garde le fallback de `includedPurposes` : `default` et `render`. Tree n'entre donc pas dans l'image finale. Le stage est le même : seul celui qui le lit a changé.",
        ),
        en=statements(
            context="The usdview viewport draws Tree. In the final image, rendered with this RenderSettings, it is missing.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why Tree is missing in the final image. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The computed purpose of the Tree prim is proxy.",
                "The includedPurposes list keeps its fallback.",
                "The RenderSettings asks for the default and render purposes.",
                "Giving Tree the render purpose makes it enter the final image.",
            ],
            falsehoods=[
                "The Tree prim is invisible in the stage.",
                "The includedPurposes list is written in the layer.",
                "The RenderSettings asks for the default and proxy purposes.",
                "Giving Tree the guide purpose makes it enter the final image.",
                "The usdview viewport reads its purposes in the RenderSettings prim.",
                "A prim with the proxy purpose is drawn by each and every renderer around.",
            ],
            card="The viewport and the final image do not draw the same purposes: `proxy` for one, `render` for the other, `default` for both.",
            explanation="Tree has the `proxy` purpose. The usdview viewport draws it. The RenderSettings keeps the fallback of `includedPurposes`: `default` and `render`. So Tree does not enter the final image. The stage is the same: only its reader changed.",
        ),
    ),
]
