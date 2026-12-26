"""Quiz de la leçon 23, « Matériaux et bindings ».

Niveau 1 : reconnaître ce que sont un material et un shader, ce qu'est une connexion, ce qu'est un binding.
Niveau 2 : prédire le nom d'un input, le shader de surface d'un material, le material d'un prim et de son enfant.
Niveau 3 : diagnostiquer un material sans connexion, un binding d'enfant qui passe avant celui du parent.
"""

from quiz.model import API, api_question, question, statements

LESSON = "materials"

ENTETE = """
from pxr import Sdf, Usd, UsdGeom, UsdShade

stage = Usd.Stage.CreateInMemory()
voiture = UsdGeom.Xform.Define(stage, "/Car").GetPrim()
caisse = UsdGeom.Cube.Define(stage, "/Car/Body").GetPrim()
roue = UsdGeom.Sphere.Define(stage, "/Car/Wheel").GetPrim()
paint = UsdShade.Material.Define(stage, "/Car/Looks/Paint")
rubber = UsdShade.Material.Define(stage, "/Car/Looks/Rubber")
shader = UsdShade.Shader.Define(stage, "/Car/Looks/Paint/Surface")
shader.CreateIdAttr("UsdPreviewSurface")
"""

MATERIAL_DE = """

def material_de(prim):
    api = UsdShade.MaterialBindingAPI(prim)
    return api.ComputeBoundMaterial()[0].GetPrim().GetName()

"""

INPUT = ENTETE + """couleur = shader.CreateInput("diffuseColor", Sdf.ValueTypeNames.Color3f)
couleur.Set((1, 0, 0))
print(couleur.GetFullName(), couleur.GetBaseName())
"""

SOURCE = ENTETE + """sortie = paint.CreateSurfaceOutput()
avant = bool(paint.ComputeSurfaceSource()[0])
sortie.ConnectToSource(shader.ConnectableAPI(), "surface")
source = paint.ComputeSurfaceSource()[0]
print(avant, source.GetPrim().GetName())
"""

HERITAGE = ENTETE + MATERIAL_DE + """UsdShade.MaterialBindingAPI.Apply(voiture).Bind(paint)
UsdShade.MaterialBindingAPI.Apply(roue).Bind(rubber)
print(material_de(caisse), material_de(roue))
"""

SANS_CONNEXION = ENTETE + """couleur = shader.CreateInput("diffuseColor", Sdf.ValueTypeNames.Color3f)
couleur.Set((1, 0, 0))
UsdShade.MaterialBindingAPI.Apply(caisse).Bind(paint)
source = paint.ComputeSurfaceSource()[0]
print(bool(source))  # False
"""

ENFANT = ENTETE + MATERIAL_DE + """UsdShade.MaterialBindingAPI.Apply(roue).Bind(rubber)
UsdShade.MaterialBindingAPI.Apply(voiture).Bind(paint)
print(material_de(roue))  # Rubber
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="materials-prim",
        level=1,
        source="concept",
        figure="materialPrim",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un material et ses shaders est vraie ?", "Une seule de ces phrases décrit correctement un material et ses shaders. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un material et ses shaders est fausse ?",
            truths=[
                "Un material est un prim du stage.",
                "Un shader est un prim rangé sous son material.",
                "Les réglages d'un shader sont ses attributs inputs.",
                "L'attribut info:id d'un shader nomme le shader à exécuter.",
            ],
            falsehoods=[
                "Un material est un layer du stage.",
                "Un shader est un attribut de son material.",
                "Les réglages d'un shader sont écrits sur la géométrie.",
                "L'attribut info:id d'un shader porte le path du material.",
                "Un material est une métadonnée du prim de géométrie qu'il habille.",
                "Les réglages d'un shader sont rangés dans un fichier à part du layer.",
            ],
            card="Un material est un {{or:prim}}. Ses shaders sont des prims rangés sous lui : `info:id` nomme chaque shader, ses attributs `inputs:` portent ses réglages.",
            explanation="Un material est un {{or:prim}} de type Material, rangé dans la scène comme un autre. Sous lui, chaque shader est un prim de type Shader. `info:id` dit quel shader exécuter, `UsdPreviewSurface` par exemple. Ses réglages sont des attributs dont le nom commence par `inputs:`.",
        ),
        en=statements(
            prompts=["Which of these statements about a material and its shaders is true?", "Only one of these sentences describes a material and its shaders correctly. Which one?"],
            reverse="Which of these statements about a material and its shaders is false?",
            truths=[
                "A material is a prim of the stage.",
                "A shader is a prim stored under its material.",
                "The settings of a shader are its inputs attributes.",
                "The info:id attribute of a shader names the shader to run.",
            ],
            falsehoods=[
                "A material is a layer of the stage.",
                "A shader is an attribute of its material.",
                "The settings of a shader are written on the geometry.",
                "The info:id attribute of a shader holds the path of the material.",
                "A material is a metadata of the geometry prim that it dresses.",
                "The settings of a shader are stored in a file apart from the layer.",
            ],
            card="A material is a {{or:prim}}. Its shaders are prims stored under it: `info:id` names each shader, its `inputs:` attributes hold its settings.",
            explanation="A material is a {{or:prim}} of type Material, stored in the scene like any other. Under it, each shader is a prim of type Shader. `info:id` tells which shader to run, `UsdPreviewSurface` for instance. Its settings are attributes whose name starts with `inputs:`.",
        ),
    ),
    question(
        id="materials-connexion",
        level=1,
        source="concept",
        figure="wires",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur une connexion est vraie ?", "Une seule de ces phrases décrit correctement une connexion. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur une connexion est fausse ?",
            truths=[
                "Une connexion branche un attribut sur un autre.",
                "Une connexion s'écrit sur l'attribut qui reçoit.",
                "La sortie surface du material est branchée sur un shader.",
                "Le moteur de rendu suit la sortie surface jusqu'au shader.",
            ],
            falsehoods=[
                "Une connexion branche un prim sur un layer.",
                "Une connexion s'écrit sur le prim de géométrie relié.",
                "La sortie surface du material porte la couleur du prim.",
                "Une connexion copie les inputs du shader dans le material.",
                "Un material sans connexion lit le premier shader rangé sous lui.",
                "La sortie surface du material est branchée sur le prim de géométrie.",
            ],
            card="Une connexion branche un attribut sur un autre. La sortie `surface` du material est branchée sur la sortie d'un shader : c'est ce que le moteur de rendu suit.",
            explanation="Une connexion relie deux attributs. Elle s'écrit sur celui qui reçoit : `token outputs:surface.connect = </…/Surface.outputs:surface>` sur le material. Le moteur de rendu part de la sortie `surface` du material et suit la connexion jusqu'au shader. Sans connexion, le material n'a pas de shader de surface.",
        ),
        en=statements(
            prompts=["Which of these statements about a connection is true?", "Only one of these sentences describes a connection correctly. Which one?"],
            reverse="Which of these statements about a connection is false?",
            truths=[
                "A connection plugs an attribute into another.",
                "A connection is written on the attribute that receives.",
                "The surface output of the material is plugged into a shader.",
                "The renderer follows the surface output down to the shader.",
            ],
            falsehoods=[
                "A connection plugs a prim into a layer.",
                "A connection is written on the bound geometry prim.",
                "The surface output of the material holds a colour.",
                "A connection copies the inputs of the shader into the material.",
                "A material with no connection reads the first shader stored under it.",
                "The surface output of the material is plugged into the geometry prim.",
            ],
            card="A connection plugs an attribute into another. The `surface` output of the material is plugged into the output of a shader: this is what the renderer follows.",
            explanation="A connection ties two attributes. It is written on the one that receives: `token outputs:surface.connect = </…/Surface.outputs:surface>` on the material. The renderer starts from the `surface` output of the material and follows the connection down to the shader. With no connection, the material has no surface shader.",
        ),
    ),
    question(
        id="materials-binding",
        level=1,
        source="concept",
        figure="bound",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur un binding est vraie ?", "Une seule de ces phrases décrit correctement un binding. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur un binding est fausse ?",
            truths=[
                "Le binding le plus proche du prim décide.",
                "Un binding désigne le material par son path.",
                "Un binding est une relationship écrite sur la géométrie.",
                "Un binding posé sur un parent vaut pour ses descendants.",
            ],
            falsehoods=[
                "Un binding est écrit sur le material.",
                "Un binding copie le shader sous la géométrie.",
                "Un binding est un attribut inputs du shader.",
                "Le binding du plus lointain ancêtre du prim décide.",
                "Un binding posé sur un parent s'arrête à ce parent sans toucher ses enfants.",
                "Un binding désigne le material par la valeur de son attribut info:id.",
            ],
            card="Un binding est une relationship, `material:binding`, écrite sur la géométrie. Posée sur un parent, elle vaut pour ses descendants ; le binding le plus proche décide.",
            explanation="Un binding est la relationship `material:binding` : elle désigne un material par son {{vert:path}}. Elle s'écrit sur la géométrie, ou sur un de ses ancêtres : un binding posé sur un parent vaut pour ses descendants. Quand un prim et un de ses ancêtres en écrivent chacun un, celui du prim décide.",
        ),
        en=statements(
            prompts=["Which of these statements about a binding is true?", "Only one of these sentences describes a binding correctly. Which one?"],
            reverse="Which of these statements about a binding is false?",
            truths=[
                "The binding closest to the prim decides.",
                "A binding points at the material by its path.",
                "A binding is a relationship written on the geometry.",
                "A binding put on a parent holds for its descendants.",
            ],
            falsehoods=[
                "A binding is written on the material.",
                "A binding copies the shader under the geometry.",
                "A binding is an inputs attribute of the shader.",
                "The binding of the farthest ancestor of the prim decides.",
                "A binding put on a parent stops at that parent and skips its children.",
                "A binding points at the material by the value of its info:id attribute.",
            ],
            card="A binding is a relationship, `material:binding`, written on the geometry. Put on a parent, it holds for its descendants; the closest binding decides.",
            explanation="A binding is the `material:binding` relationship: it points at a material by its {{vert:path}}. It is written on the geometry, or on one of its ancestors: a binding put on a parent holds for its descendants. When a prim and one of its ancestors each write one, the one of the prim decides.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="materials-input",
        level=2,
        source="practice",
        figure="materialPrim",
        code=INPUT,
        decoys=[
            "diffuseColor diffuseColor",
            "inputs:diffuseColor inputs",
            "diffuseColor inputs:diffuseColor",
            "Surface.diffuseColor diffuseColor",
            "inputs:diffuseColor Surface",
            "outputs:diffuseColor diffuseColor",
            "info:diffuseColor diffuseColor",
        ],
        truths=[
            'len(shader.GetInputs()) == 1',
            'shader.GetIdAttr().Get() == "UsdPreviewSurface"',
            'not shader.GetPrim().HasAttribute("diffuseColor")',
            'shader.GetPrim().HasAttribute("inputs:diffuseColor")',
        ],
        falsehoods=[
            'len(shader.GetOutputs()) == 1',
            'shader.GetIdAttr().Get() == "diffuseColor"',
            'shader.GetPrim().HasAttribute("diffuseColor")',
            'not shader.GetPrim().HasAttribute("inputs:diffuseColor")',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le nom complet de l'attribut commence-t-il par `inputs:` ?",
                "Un réglage de shader est un attribut rangé dans l'espace de noms inputs.",
                [
                    "CreateInput ajoute le type de valeur devant le nom.",
                    "Le shader est rangé sous un prim qui s'appelle inputs dans le stage.",
                    "Le nom complet d'un attribut commence par le nom de son prim.",
                    "Un attribut de type Color3f porte le préfixe inputs dans chaque schéma.",
                    "Le préfixe inputs est écrit par info:id quand le shader est un UsdPreviewSurface.",
                ],
            ),
            card="`CreateInput(\"diffuseColor\", type)` crée l'attribut `inputs:diffuseColor`. `GetBaseName()` rend le nom du réglage, `GetFullName()` le nom de l'attribut.",
            explanation="Un réglage de shader est un attribut comme un autre, rangé dans l'espace de noms `inputs:`. `CreateInput(\"diffuseColor\", …)` écrit donc `color3f inputs:diffuseColor` sur le prim. `GetFullName()` rend le nom de l'attribut, `GetBaseName()` le nom du réglage, sans préfixe.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the full name of the attribute start with `inputs:`?",
                "A shader setting is an attribute stored in the inputs namespace.",
                [
                    "CreateInput adds the value type in front of the name.",
                    "The shader is stored under a prim that is called inputs in the stage.",
                    "The full name of an attribute starts with the name of its prim.",
                    "An attribute of type Color3f has the inputs prefix in each schema.",
                    "The inputs prefix is written by info:id when the shader is a UsdPreviewSurface.",
                ],
            ),
            card="`CreateInput(\"diffuseColor\", type)` creates the `inputs:diffuseColor` attribute. `GetBaseName()` returns the name of the setting, `GetFullName()` the name of the attribute.",
            explanation="A shader setting is an attribute like any other, stored in the `inputs:` namespace. `CreateInput(\"diffuseColor\", …)` therefore writes `color3f inputs:diffuseColor` on the prim. `GetFullName()` returns the name of the attribute, `GetBaseName()` the name of the setting, without the prefix.",
        ),
    ),
    api_question(
        id="materials-source",
        level=2,
        source="practice",
        figure="wires",
        code=SOURCE,
        decoys=["True Surface", "False Paint", "True Paint", "False Looks", "True Looks", "False Material", "True Material"],
        truths=[
            'source.GetPath() == shader.GetPath()',
            'sortie.GetFullName() == "outputs:surface"',
            'len(sortie.GetAttr().GetConnections()) == 1',
            'shader.GetPrim().HasAttribute("outputs:surface")',
        ],
        falsehoods=[
            'source.GetPath() == paint.GetPath()',
            'sortie.GetFullName() == "inputs:surface"',
            'len(sortie.GetAttr().GetConnections()) == 2',
            'paint.GetPrim().HasAttribute("inputs:surface")',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le material n'a-t-il pas de shader de surface avant `ConnectToSource` ?",
                "Sa sortie surface n'est pas encore branchée sur la sortie d'un shader.",
                [
                    "Le shader Surface n'a pas encore d'attribut info:id.",
                    "CreateSurfaceOutput efface le shader rangé sous le material.",
                    "Un material lit son shader de surface dans le binding de la géométrie.",
                    "Le shader n'est défini dans le stage qu'au moment de sa connexion.",
                    "ComputeSurfaceSource rend False tant que le shader n'a pas d'input diffuseColor.",
                ],
            ),
            card="`ComputeSurfaceSource()` suit la connexion de `outputs:surface`. Sans connexion, le material n'a pas de shader de surface, même si un shader est rangé sous lui.",
            explanation="Avant `ConnectToSource`, la sortie `surface` du material existe mais n'est branchée sur rien : `ComputeSurfaceSource()` rend un shader invalide, `False`. La connexion écrit `outputs:surface.connect` sur le material, vers la sortie `surface` du shader : `ComputeSurfaceSource()` rend alors le shader Surface.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the material have no surface shader before `ConnectToSource`?",
                "Its surface output is not yet plugged into the output of a shader.",
                [
                    "The Surface shader has no info:id attribute yet.",
                    "CreateSurfaceOutput erases the shader stored under the material.",
                    "A material reads its surface shader in the binding of the geometry.",
                    "The shader is defined in the stage at the moment of its connection.",
                    "ComputeSurfaceSource returns False as long as the shader has no diffuseColor input.",
                ],
            ),
            card="`ComputeSurfaceSource()` follows the connection of `outputs:surface`. With no connection, the material has no surface shader, even if a shader is stored under it.",
            explanation="Before `ConnectToSource`, the `surface` output of the material exists but is plugged into nothing: `ComputeSurfaceSource()` returns an invalid shader, `False`. The connection writes `outputs:surface.connect` on the material, towards the `surface` output of the shader: `ComputeSurfaceSource()` then returns the Surface shader.",
        ),
    ),
    api_question(
        id="materials-heritage",
        level=2,
        source="practice",
        figure="bound",
        code=HERITAGE,
        decoys=["Paint Paint", "Rubber Rubber", "Rubber Paint", "None Rubber", "Paint None", "None Paint", "None None"],
        truths=[
            'material_de(voiture) == "Paint"',
            'roue.HasRelationship("material:binding")',
            'voiture.HasRelationship("material:binding")',
            'not caisse.HasRelationship("material:binding")',
        ],
        falsehoods=[
            'material_de(voiture) == "Rubber"',
            'caisse.HasRelationship("material:binding")',
            'not roue.HasRelationship("material:binding")',
            'not voiture.HasRelationship("material:binding")',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Body` a-t-il le material `Paint` alors qu'il n'écrit pas de binding ?",
                "Son parent Car écrit un binding qui vaut pour ses descendants.",
                [
                    "Paint est le premier material défini dans le stage.",
                    "Un Cube reçoit le material rangé le plus près de lui dans l'arbre.",
                    "Bind écrit la relationship sur chaque descendant du prim relié.",
                    "Le binding de Wheel vaut aussi pour les prims voisins de Wheel.",
                    "Le shader Surface de Paint désigne Body par un de ses attributs inputs.",
                ],
            ),
            card="`ComputeBoundMaterial()` cherche le binding du prim, puis celui de ses ancêtres. Le plus proche décide.",
            explanation="Car écrit un binding vers Paint, Wheel un binding vers Rubber. Body n'en écrit pas : `ComputeBoundMaterial()` remonte à son parent Car et rend Paint. Wheel écrit le sien, plus proche que celui de Car : Rubber.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Body` have the `Paint` material when it writes no binding?",
                "Its parent Car writes a binding that holds for its descendants.",
                [
                    "Paint is the first material defined in the stage.",
                    "A Cube receives the material stored closest to it in the tree.",
                    "Bind writes the relationship on each descendant of the bound prim.",
                    "The binding of Wheel also holds for the sibling prims of Wheel.",
                    "The Surface shader of Paint points at Body through one of its inputs attributes.",
                ],
            ),
            card="`ComputeBoundMaterial()` looks for the binding of the prim, then the one of its ancestors. The closest one decides.",
            explanation="Car writes a binding to Paint, Wheel a binding to Rubber. Body writes none: `ComputeBoundMaterial()` goes up to its parent Car and returns Paint. Wheel writes its own, closer than the one of Car: Rubber.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="materials-sans-connexion",
        level=3,
        source="code",
        figure="wires",
        code=SANS_CONNEXION.replace("  # False", ""),
        checks=['not source', 'caisse.HasRelationship("material:binding")', 'len(shader.GetInputs()) == 1', 'not paint.GetSurfaceOutput().GetAttr().HasAuthoredConnections() if paint.GetSurfaceOutput() else True'],
        explanation_code=SANS_CONNEXION,
        fr=statements(
            context="Le script règle le shader et relie Body au material. Le material n'a pourtant pas de shader de surface.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique ce qui manque au material. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le binding de Body vers le material est bien écrit.",
                "La sortie surface du material n'est pas branchée.",
                "Le shader existe mais rien ne le branche au material.",
                "Un appel à ConnectToSource sur la sortie surface corrige le script.",
            ],
            falsehoods=[
                "Le binding de Body n'est pas écrit dans le layer.",
                "Le shader doit être relié à Body par un deuxième binding.",
                "L'input diffuseColor doit porter le path du material.",
                "Le shader est rangé sous le mauvais prim du stage.",
                "Un shader rangé sous un material est branché d'office sur sa sortie surface.",
                "Le material lit son shader de surface dans la relationship de Body.",
            ],
            card="Ranger un shader sous un material ne suffit pas : il faut brancher la sortie `surface` du material sur celle du shader.",
            explanation="Le script crée le shader, règle son input, et relie Body au material : le binding est bien écrit. Mais rien ne branche le shader au material. `ComputeSurfaceSource()` suit la connexion de `outputs:surface`, et n'en trouve pas. Il manque `paint.CreateSurfaceOutput().ConnectToSource(shader.ConnectableAPI(), \"surface\")`.",
        ),
        en=statements(
            context="The script sets the shader and binds Body to the material. Yet the material has no surface shader.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains what the material lacks. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The binding of Body is written properly.",
                "The surface output of the material is not plugged.",
                "The shader exists but nothing plugs it into the material.",
                "A call to ConnectToSource on the surface output fixes the script.",
            ],
            falsehoods=[
                "The binding of Body is not written.",
                "The shader has to be tied to Body by a second binding.",
                "The diffuseColor input has to hold the path of the material.",
                "The shader is stored under the wrong prim of the stage.",
                "A shader stored under a material is plugged into its surface output by default.",
                "The material reads its surface shader in the material:binding relationship of Body.",
            ],
            card="Storing a shader under a material is not enough: the `surface` output of the material has to be plugged into the one of the shader.",
            explanation="The script creates the shader, sets its input, and binds Body to the material: the binding is written properly. But nothing plugs the shader into the material. `ComputeSurfaceSource()` follows the connection of `outputs:surface`, and finds none. What is missing is `paint.CreateSurfaceOutput().ConnectToSource(shader.ConnectableAPI(), \"surface\")`.",
        ),
    ),
    question(
        id="materials-enfant",
        level=3,
        source="practice",
        figure="bound",
        code=ENFANT.replace("  # Rubber", ""),
        checks=['material_de(roue) == "Rubber"', 'material_de(caisse) == "Paint"', 'roue.HasRelationship("material:binding")', 'voiture.HasRelationship("material:binding")'],
        explanation_code=ENFANT,
        fr=statements(
            context="Le script relie Wheel à Rubber, puis la voiture entière à Paint. Wheel garde pourtant Rubber.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi Wheel garde Rubber. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Wheel écrit son propre binding vers Rubber.",
                "Le binding le plus proche de Wheel est le sien.",
                "L'ordre des deux appels ne change pas le material de Wheel.",
                "Le binding de Car vaut pour Body qui n'en écrit pas.",
            ],
            falsehoods=[
                "Car n'écrit pas de binding dans le layer.",
                "Le dernier binding écrit remplace les précédents.",
                "Wheel échappe au binding de Car par son type Sphere.",
                "Le binding de Wheel décide parce qu'il est écrit en premier.",
                "Le binding de Car ne vaut que pour Car et laisse Body sans material.",
                "Un deuxième appel à Bind dans un script est ignoré par le stage.",
            ],
            card="Le binding le plus proche du prim décide, quel que soit l'ordre des appels : celui de Wheel passe avant celui de son parent.",
            explanation="Les deux bindings sont écrits, chacun sur son prim : `material:binding` sur Wheel vers Rubber, sur Car vers Paint. Pour chaque prim, le binding le plus proche décide. Wheel a le sien : Rubber. Body n'en a pas : il prend celui de Car, Paint. L'ordre des appels n'y change rien.",
        ),
        en=statements(
            context="The script binds Wheel to Rubber, then the whole car to Paint. Yet Wheel keeps Rubber.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why Wheel keeps Rubber. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Wheel writes its own binding to Rubber.",
                "The binding closest to Wheel is its own.",
                "The order of the calls does not change the material of Wheel.",
                "The binding of Car holds for Body which writes none.",
            ],
            falsehoods=[
                "Car writes no binding in the layer.",
                "The last binding written replaces the previous ones.",
                "Wheel escapes the binding of Car through its Sphere type.",
                "The binding of Wheel decides because it is written first.",
                "The binding of Car holds for Car alone and leaves Body with no material.",
                "A second call to Bind in a script is ignored by the whole stage.",
            ],
            card="The binding closest to the prim decides, whatever the order of the calls: the one of Wheel comes before the one of its parent.",
            explanation="Both bindings are written, each on its prim: `material:binding` on Wheel to Rubber, on Car to Paint. For each prim, the closest binding decides. Wheel has its own: Rubber. Body has none: it takes the one of Car, Paint. The order of the calls changes nothing.",
        ),
    ),
]
