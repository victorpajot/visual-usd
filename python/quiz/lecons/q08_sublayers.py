"""Quiz de la leçon 8, « Sublayers et layer stack ».

Niveau 1 : reconnaître un sublayer, l'ordre du layer stack, l'opinion retenue.
Niveau 2 : prédire la valeur lue quand deux sublayers, ou le root layer et un sublayer, écrivent le même attribut.
Niveau 3 : diagnostiquer une opinion de sublayer qui ne s'applique pas, une liste de sublayers dans le mauvais ordre.
"""

from quiz.model import API, api_question, question, statements

LESSON = "sublayers"

DEUX_SUBLAYERS = """
from pxr import Usd, UsdGeom

lighting = Usd.Stage.CreateInMemory()
UsdGeom.Sphere(lighting.OverridePrim("/Ball")).CreateRadiusAttr(2.0)
anim = Usd.Stage.CreateInMemory()
UsdGeom.Sphere(anim.OverridePrim("/Ball")).CreateRadiusAttr(3.0)

stage = Usd.Stage.CreateInMemory()
ball = stage.DefinePrim("/Ball", "Sphere")
root_layer = stage.GetRootLayer()
root_layer.subLayerPaths.append(lighting.GetRootLayer().identifier)
root_layer.subLayerPaths.append(anim.GetRootLayer().identifier)
radius = ball.GetAttribute("radius")
print(radius.Get())
"""

RACINE_ET_SUBLAYER = """
from pxr import Usd, UsdGeom

anim = Usd.Stage.CreateInMemory()
UsdGeom.Sphere(anim.OverridePrim("/Ball")).CreateRadiusAttr(3.0)

stage = Usd.Stage.CreateInMemory()
ball = stage.DefinePrim("/Ball", "Sphere")
radius = ball.GetAttribute("radius")
radius.Set(4.0)
root_layer = stage.GetRootLayer()
root_layer.subLayerPaths.append(anim.GetRootLayer().identifier)
print(radius.Get())
"""

FUSION = """
from pxr import Usd, UsdGeom

anim = Usd.Stage.CreateInMemory()
UsdGeom.Imageable(anim.OverridePrim("/Ball")).CreateVisibilityAttr("invisible")

stage = Usd.Stage.CreateInMemory()
ball = stage.DefinePrim("/Ball", "Sphere")
radius = ball.GetAttribute("radius")
radius.Set(2.0)
root_layer = stage.GetRootLayer()
root_layer.subLayerPaths.append(anim.GetRootLayer().identifier)
visibility = ball.GetAttribute("visibility")
print(radius.Get(), visibility.Get())
"""

ANIM_IGNOREE = """
from pxr import Usd, UsdGeom

anim = Usd.Stage.CreateInMemory()
UsdGeom.Xformable(anim.OverridePrim("/Ball")).AddTranslateOp().Set((3, 0, 0))

stage = Usd.Stage.CreateInMemory()
ball = stage.DefinePrim("/Ball", "Sphere")
UsdGeom.Xformable(ball).AddTranslateOp().Set((0, 2, 0))
root_layer = stage.GetRootLayer()
root_layer.subLayerPaths.append(anim.GetRootLayer().identifier)
translation = ball.GetAttribute("xformOp:translate")
print(translation.Get())  # (0, 2, 0)
"""

MAUVAIS_ORDRE = """
from pxr import Usd, UsdGeom

anim = Usd.Stage.CreateInMemory()
UsdGeom.Imageable(anim.OverridePrim("/Pole")).CreateVisibilityAttr("invisible")
lighting = Usd.Stage.CreateInMemory()
UsdGeom.Imageable(lighting.OverridePrim("/Pole")).CreateVisibilityAttr("inherited")

stage = Usd.Stage.CreateInMemory()
pole = stage.DefinePrim("/Pole", "Cylinder")
root_layer = stage.GetRootLayer()
root_layer.subLayerPaths.append(anim.GetRootLayer().identifier)
root_layer.subLayerPaths.append(lighting.GetRootLayer().identifier)
visibility = pole.GetAttribute("visibility")
print(visibility.Get())  # invisible
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="sublayers-liste",
        level=1,
        source="concept",
        figure="listOfSublayers",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les sublayers est vraie ?", "Une seule de ces phrases décrit correctement un sublayer. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les sublayers est fausse ?",
            truths=[
                "Un sublayer est un layer cité par un autre layer.",
                "La liste des sublayers est une métadonnée du layer.",
                "Un sublayer apporte ses opinions sur les prims du stage.",
                "Le root layer cite ses sublayers par leur nom de fichier.",
            ],
            falsehoods=[
                "Un sublayer est un prim placé sous le root.",
                "Un sublayer remplace le root layer à l'ouverture.",
                "Le root layer recopie les opinions de ses sublayers.",
                "La liste des sublayers est un attribut du premier prim.",
                "Un sublayer ne peut parler que des prims qu'il définit lui-même.",
                "Le root layer contient le texte de ses sublayers une fois enregistré.",
            ],
            card="Un {{ciel:layer}} peut citer d'autres layers dans sa liste `subLayers`. Chaque sublayer apporte ses opinions sur les mêmes {{or:prims}}.",
            explanation="La liste `subLayers` est une métadonnée d'un {{ciel:layer}} : des noms de fichiers. Chaque sublayer reste un fichier à part, avec ses propres opinions, souvent des `over` sur des {{or:prims}} définis ailleurs. Le root layer ne recopie rien : le {{turquoise:stage}} lit tous les layers et les assemble.",
        ),
        en=statements(
            prompts=["Which of these statements about sublayers is true?", "Only one of these sentences describes a sublayer correctly. Which one?"],
            reverse="Which of these statements about sublayers is false?",
            truths=[
                "A sublayer is a layer listed by another layer.",
                "The list of sublayers is a metadata of the layer.",
                "A sublayer brings its opinions about the prims of the stage.",
                "The root layer lists its sublayers by their file name.",
            ],
            falsehoods=[
                "A sublayer is a prim placed under the root.",
                "A sublayer replaces the root layer on opening.",
                "The root layer copies the opinions of its sublayers.",
                "The list of sublayers is an attribute of the first prim.",
                "A sublayer can talk about no prim other than those it defines itself.",
                "The root layer contains the text of its sublayers once it is saved.",
            ],
            card="A {{ciel:layer}} can list other layers in its `subLayers` list. Each sublayer brings its opinions about the same {{or:prims}}.",
            explanation="The `subLayers` list is a metadata of a {{ciel:layer}}: file names. Each sublayer stays a separate file, with its own opinions, often `over`s on {{or:prims}} defined elsewhere. The root layer copies nothing: the {{turquoise:stage}} reads every layer and assembles them.",
        ),
    ),
    question(
        id="sublayers-pile",
        level=1,
        source="concept",
        figure="layerStack",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le layer stack est vraie ?", "Une seule de ces phrases décrit correctement l'ordre du layer stack. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le layer stack est fausse ?",
            truths=[
                "Le root layer est plus fort que ses sublayers.",
                "Le premier sublayer de la liste est plus fort que le suivant.",
                "Le layer stack range les layers du plus fort au plus faible.",
                "Changer l'ordre de la liste des sublayers change le layer stack.",
            ],
            falsehoods=[
                "Un sublayer est plus fort que le root layer.",
                "Le dernier sublayer de la liste est plus fort que le premier.",
                "Le layer stack range les layers par ordre alphabétique.",
                "Le layer enregistré le plus récemment est le plus fort.",
                "Le layer stack range les layers par nombre d'opinions qu'ils écrivent.",
                "L'ordre de la liste des sublayers ne compte pas pour le layer stack du stage.",
            ],
            card="Le layer stack va du plus fort au plus faible : le {{ciel:root layer}} d'abord, puis ses sublayers dans l'ordre de leur liste.",
            explanation="Le {{turquoise:stage}} range ses {{ciel:layers}} dans un layer stack. Le root layer vient en tête, puis les sublayers dans l'ordre où la liste `subLayers` les cite : le premier cité est plus fort que le suivant. Ni la date du fichier ni son nom ne comptent : seul l'ordre de la liste décide.",
        ),
        en=statements(
            prompts=["Which of these statements about the layer stack is true?", "Only one of these sentences describes the order of the layer stack correctly. Which one?"],
            reverse="Which of these statements about the layer stack is false?",
            truths=[
                "The root layer is stronger than its sublayers.",
                "The first sublayer of the list is stronger than the next one.",
                "The layer stack orders layers from strongest to weakest.",
                "Changing the order of the list of sublayers changes the layer stack.",
            ],
            falsehoods=[
                "A sublayer is stronger than the root layer.",
                "The last sublayer of the list is stronger than the first one.",
                "The layer stack orders layers by alphabetical order.",
                "The most recently saved layer is the strongest one.",
                "The layer stack orders layers by the number of opinions each one writes.",
                "The order of the list of sublayers does not count for the layer stack of the stage.",
            ],
            card="The layer stack goes from strongest to weakest: the {{ciel:root layer}} first, then its sublayers in the order of their list.",
            explanation="The {{turquoise:stage}} orders its {{ciel:layers}} in a layer stack. The root layer comes first, then the sublayers in the order the `subLayers` list names them: the first one named is stronger than the next. Neither the date of the file nor its name counts: the order of the list decides.",
        ),
    ),
    question(
        id="sublayers-gagnant",
        level=1,
        source="concept",
        figure="strongestWins",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les opinions de plusieurs layers est vraie ?", "Une seule de ces phrases décrit correctement ce que le stage retient. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les opinions de plusieurs layers est fausse ?",
            truths=[
                "Le stage choisit une opinion attribut par attribut.",
                "L'opinion du layer le plus fort donne la valeur lue.",
                "Une opinion plus faible reste écrite dans son fichier.",
                "Un layer plus faible décide des attributs que les plus forts n'écrivent pas.",
            ],
            falsehoods=[
                "Le stage fait la moyenne des opinions des layers.",
                "Une opinion plus faible est effacée de son fichier.",
                "Le stage retient l'opinion écrite en dernier sur le disque.",
                "Le layer le plus fort décide de chaque attribut du prim même sans rien en écrire.",
                "Un layer plus faible est ignoré dès qu'un layer plus fort parle du même prim.",
                "L'opinion du layer le plus faible donne la valeur lue.",
            ],
            card="Pour chaque {{orange:attribut}}, le {{turquoise:stage}} retient l'opinion du {{ciel:layer}} le plus fort qui en écrit une. Les autres restent dans leurs fichiers.",
            explanation="Le {{turquoise:stage}} compose {{orange:attribut}} par attribut : il parcourt le layer stack du plus fort au plus faible et retient la première opinion trouvée. Un {{ciel:layer}} plus faible décide donc de tout ce que les plus forts n'écrivent pas. Rien n'est effacé : une opinion non retenue reste dans son fichier.",
        ),
        en=statements(
            prompts=["Which of these statements about the opinions of several layers is true?", "Only one of these sentences describes what the stage keeps correctly. Which one?"],
            reverse="Which of these statements about the opinions of several layers is false?",
            truths=[
                "The stage picks an opinion attribute by attribute.",
                "The opinion of the strongest layer gives the value read.",
                "A weaker opinion stays written in its file.",
                "A weaker layer decides the attributes the stronger ones do not write.",
            ],
            falsehoods=[
                "The stage averages the opinions of its layers.",
                "A weaker opinion is erased from its file.",
                "The stage keeps the opinion written last on disk.",
                "The strongest layer decides each attribute of the prim even without writing about it.",
                "A weaker layer is ignored as soon as a stronger layer talks about the same prim.",
                "The opinion of the weakest layer gives the value read.",
            ],
            card="For each {{orange:attribute}}, the {{turquoise:stage}} keeps the opinion of the strongest {{ciel:layer}} that writes one. The others stay in their files.",
            explanation="The {{turquoise:stage}} composes {{orange:attribute}} by attribute: it walks the layer stack from strongest to weakest and keeps the first opinion found. So a weaker {{ciel:layer}} decides everything the stronger ones do not write. Nothing is erased: an opinion that is not kept stays in its file.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="sublayers-deux",
        level=2,
        source="practice",
        figure="strongestWins",
        code=DEUX_SUBLAYERS,
        numeric=True,
        decoys=["3.0", "1.0", "2.5", "5.0", "6.0", "0.0", "1.5"],
        truths=[
            'len(stage.GetLayerStack(False)) == 3',
            'len(radius.GetPropertyStack()) == 2',
            'radius.HasAuthoredValue() == True',
            'len(root_layer.subLayerPaths) == 2',
        ],
        falsehoods=[
            'len(stage.GetLayerStack(False)) == 2',
            'len(radius.GetPropertyStack()) == 3',
            'radius.HasAuthoredValue() == False',
            'len(root_layer.subLayerPaths) == 3',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le rayon lu est-il celui du layer `lighting` ?",
                "Il est cité avant l'autre dans la liste des sublayers.",
                [
                    "Il a été créé avant l'autre layer.",
                    "Son rayon est le plus petit des deux rayons écrits.",
                    "Le stage retient l'opinion la plus proche du fallback.",
                    "Un layer de lighting passe avant un layer d'animation par convention.",
                    "Le second sublayer ajouté remplace le premier dans la liste.",
                ],
            ),
            card="Entre deux sublayers, celui que la liste cite en premier est le plus fort : son opinion donne la {{rose:valeur}} lue.",
            explanation="Les deux sublayers écrivent `radius` sur `/Ball`. `append` ajoute en fin de liste : le {{ciel:layer}} `lighting` est cité avant `anim`, il est donc plus fort. Le {{turquoise:stage}} retient son opinion, `2.0`. Le nom des variables ne joue aucun rôle : inverser les deux `append` donnerait `3.0`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is the radius read the one of the `lighting` layer?",
                "It is listed before the other in the list of sublayers.",
                [
                    "It was created before the other layer.",
                    "Its radius is the smaller of the two radii written.",
                    "The stage keeps the opinion closest to the fallback.",
                    "A lighting layer comes before an animation layer by convention.",
                    "The second sublayer added replaces the first in the list.",
                ],
            ),
            card="Between two sublayers, the one the list names first is the strongest: its opinion gives the {{rose:value}} read.",
            explanation="Both sublayers write `radius` on `/Ball`. `append` adds at the end of the list: the `lighting` {{ciel:layer}} is listed before `anim`, so it is stronger. The {{turquoise:stage}} keeps its opinion, `2.0`. The names of the variables play no part: swapping the two `append` calls would give `3.0`.",
        ),
    ),
    api_question(
        id="sublayers-racine",
        level=2,
        source="practice",
        figure="layerStack",
        code=RACINE_ET_SUBLAYER,
        numeric=True,
        decoys=["3.0", "1.0", "3.5", "7.0", "12.0", "5.0", "2.0"],
        truths=[
            'len(radius.GetPropertyStack()) == 2',
            'radius.GetPropertyStack()[0].layer == root_layer',
            'radius.GetPropertyStack()[0].default == 4.0',
            'radius.GetPropertyStack()[1].default == 3.0',
        ],
        falsehoods=[
            'len(radius.GetPropertyStack()) == 1',
            'radius.GetPropertyStack()[1].layer == root_layer',
            'radius.GetPropertyStack()[0].default == 3.0',
            'radius.GetPropertyStack()[1].default == 4.0',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le sublayer ne change-t-il pas le rayon lu ?",
                "Le root layer est plus fort que ses sublayers.",
                [
                    "Le sublayer est ajouté après le Set.",
                    "Un over ne peut pas porter de rayon sur une Sphere.",
                    "Le stage en mémoire ne lit pas ses sublayers.",
                    "Le stage retient le plus grand des rayons écrits dans ses layers.",
                    "Le root layer recopie son rayon dans le sublayer.",
                ],
            ),
            card="Le {{ciel:root layer}} passe avant ses sublayers. Tant qu'il écrit un {{orange:attribut}}, aucun sublayer ne peut en changer la {{rose:valeur}} lue.",
            explanation="`Set(4.0)` écrit le rayon dans le root layer. Le sublayer `anim` écrit `3.0` pour le même {{orange:attribut}}, mais le root layer est en tête du layer stack : son opinion gagne, le {{turquoise:stage}} lit `4.0`. L'ordre des appels ne compte pas : seule la place des {{ciel:layers}} dans le layer stack décide.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the sublayer not change the radius read?",
                "The root layer is stronger than its sublayers.",
                [
                    "The sublayer is added after the Set.",
                    "An over cannot hold a radius on a Sphere.",
                    "The stage in memory does not read its sublayers.",
                    "The stage keeps the largest of the radii written in its layers.",
                    "The root layer copies its radius into the sublayer.",
                ],
            ),
            card="The {{ciel:root layer}} comes before its sublayers. As long as it writes an {{orange:attribute}}, no sublayer can change the {{rose:value}} read.",
            explanation="`Set(4.0)` writes the radius in the root layer. The `anim` sublayer writes `3.0` for the same {{orange:attribute}}, but the root layer is at the top of the layer stack: its opinion wins, the {{turquoise:stage}} reads `4.0`. The order of the calls does not count: the place of the {{ciel:layers}} in the layer stack decides.",
        ),
    ),
    api_question(
        id="sublayers-fusion",
        level=2,
        source="practice",
        figure="mergedPrim",
        code=FUSION,
        decoys=["2.0 inherited", "1.0 invisible", "1.0 inherited", "None invisible", "2.0 None", "1.0 None", "None inherited"],
        truths=[
            'len(radius.GetPropertyStack()) == 1',
            'len(visibility.GetPropertyStack()) == 1',
            'len(ball.GetPrimStack()) == 2',
            'visibility.HasAuthoredValue() == True',
        ],
        falsehoods=[
            'len(radius.GetPropertyStack()) == 2',
            'len(visibility.GetPropertyStack()) == 2',
            'len(ball.GetPrimStack()) == 1',
            'visibility.HasAuthoredValue() == False',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi la visibility lue vient-elle du sublayer ?",
                "Le root layer n'écrit pas cet attribut.",
                [
                    "Un sublayer passe avant le root layer.",
                    "La visibility se lit dans le layer le plus faible.",
                    "Le sublayer a été ajouté après le Set du rayon.",
                    "Une valeur invisible passe avant une valeur inherited.",
                    "Le rayon du root layer annule sa propre visibility.",
                ],
            ),
            card="Le {{or:prim}} du {{turquoise:stage}} réunit les opinions de tous les {{ciel:layers}} : chaque {{orange:attribut}} vient du layer le plus fort qui l'écrit.",
            explanation="Le root layer écrit `radius`, le sublayer écrit `visibility` : aucun désaccord. Le {{turquoise:stage}} lit `2.0` dans le root layer, et `invisible` dans le sublayer, seul à parler de cet {{orange:attribut}}. Un {{ciel:layer}} plus faible complète ce que les plus forts n'écrivent pas.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the visibility read come from the sublayer?",
                "The root layer does not write this attribute.",
                [
                    "A sublayer comes before the root layer.",
                    "The visibility is read in the weakest layer.",
                    "The sublayer was added after the Set of the radius.",
                    "An invisible value comes before an inherited value.",
                    "The radius of the root layer cancels its own visibility.",
                ],
            ),
            card="The {{or:prim}} of the {{turquoise:stage}} gathers the opinions of every {{ciel:layer}}: each {{orange:attribute}} comes from the strongest layer that writes it.",
            explanation="The root layer writes `radius`, the sublayer writes `visibility`: no disagreement. The {{turquoise:stage}} reads `2.0` in the root layer, and `invisible` in the sublayer, the only one talking about this {{orange:attribute}}. A weaker {{ciel:layer}} fills in what the stronger ones do not write.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="sublayers-anim-ignoree",
        level=3,
        source="practice",
        figure="layerStack",
        code=ANIM_IGNOREE.replace("  # (0, 2, 0)", ""),
        checks=['translation.Get() == (0, 2, 0)', 'len(translation.GetPropertyStack()) == 2', 'translation.GetPropertyStack()[0].layer == root_layer'],
        explanation_code=ANIM_IGNOREE,
        fr=statements(
            context="L'animateur livre un layer d'animation qui déplace `Ball`. Le layer est bien cité dans le plan, mais `Ball` ne bouge pas.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi Ball ne bouge pas. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le root layer écrit déjà la translation de Ball.",
                "L'opinion du sublayer existe mais le stage ne la retient pas.",
                "Le root layer passe avant ses sublayers dans le layer stack.",
                "Retirer la translation du root layer laisserait le sublayer décider.",
            ],
            falsehoods=[
                "Le sublayer n'a pas été lu par le stage.",
                "Un over ne peut pas porter de translation sur un prim.",
                "La translation du sublayer s'ajoute à celle du root layer.",
                "Citer le sublayer en premier le ferait passer avant le root layer.",
                "L'opinion du sublayer s'appliquera après un nouvel enregistrement du stage.",
                "Un sublayer ne peut pas écrire un attribut que le root layer porte déjà.",
            ],
            card="Un sublayer ne peut pas passer avant le {{ciel:root layer}}. Si le root layer écrit l'{{orange:attribut}}, l'opinion du sublayer n'est pas retenue.",
            explanation="Le sublayer est bien lu : `GetPropertyStack()` rend deux opinions sur la translation. Mais la première, la plus forte, est celle du root layer : le {{turquoise:stage}} lit `(0, 2, 0)`. Pour que le {{ciel:layer}} d'animation décide, le root layer ne doit plus écrire cet {{orange:attribut}}.",
        ),
        en=statements(
            context="The animator delivers an animation layer that moves `Ball`. The layer is listed in the shot, but `Ball` does not move.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why Ball does not move. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The root layer already writes the translation of Ball.",
                "The opinion of the sublayer exists but the stage does not keep it.",
                "The root layer comes before its sublayers in the layer stack.",
                "Removing the root layer translation would let the sublayer decide.",
            ],
            falsehoods=[
                "The sublayer was not read by the stage.",
                "An over cannot hold a translation on a prim of the stage.",
                "The translation of the sublayer is added to that of the root layer.",
                "Listing the sublayer first would put it before the root layer.",
                "The opinion of the sublayer will apply after the stage is saved once more.",
                "A sublayer cannot write an attribute that the root layer already holds.",
            ],
            card="A sublayer cannot come before the {{ciel:root layer}}. If the root layer writes the {{orange:attribute}}, the opinion of the sublayer is not kept.",
            explanation="The sublayer is read: `GetPropertyStack()` returns two opinions about the translation. But the first, the strongest, is that of the root layer: the {{turquoise:stage}} reads `(0, 2, 0)`. For the animation {{ciel:layer}} to decide, the root layer must stop writing this {{orange:attribute}}.",
        ),
    ),
    question(
        id="sublayers-mauvais-ordre",
        level=3,
        source="practice",
        figure="strongestWins",
        code=MAUVAIS_ORDRE.replace("  # invisible", ""),
        checks=['visibility.Get() == "invisible"', 'len(visibility.GetPropertyStack()) == 2', 'root_layer.subLayerPaths[0] == anim.GetRootLayer().identifier'],
        explanation_code=MAUVAIS_ORDRE,
        fr=statements(
            context="Le layer d'animation cache `Pole`, le layer de lighting le montre de nouveau. Dans le plan, `Pole` reste caché.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi Pole reste caché. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Les deux sublayers écrivent la visibility de Pole.",
                "Le layer d'animation est cité avant le layer de lighting.",
                "Citer le layer de lighting en premier montrerait Pole de nouveau.",
                "Le premier sublayer de la liste passe avant le suivant dans le layer stack.",
            ],
            falsehoods=[
                "Le layer de lighting n'a pas d'opinion sur Pole.",
                "Le root layer cache Pole avec sa propre opinion sur la visibility.",
                "Le layer de lighting est absent du layer stack du stage.",
                "La visibility d'un prim ne se compose pas entre deux sublayers.",
                "Le dernier sublayer ajouté à la liste est le plus fort car il est le plus récent.",
                "Une opinion invisible passe avant une opinion inherited quel que soit son layer.",
            ],
            card="Entre deux sublayers, l'ordre de la liste décide. Pour qu'un {{ciel:layer}} gagne, il doit être cité avant l'autre.",
            explanation="Les deux sublayers écrivent `visibility` sur `Pole`. Le {{ciel:layer}} d'animation est ajouté en premier : il est plus fort que celui de lighting, et son opinion `invisible` gagne. Citer le layer de lighting en premier inverse le résultat. La {{rose:valeur}} elle-même ne joue pas : `invisible` n'est pas plus fort que `inherited`.",
        ),
        en=statements(
            context="The animation layer hides `Pole`, the lighting layer shows it again. In the shot, `Pole` stays hidden.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why Pole stays hidden. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Both sublayers write the visibility of Pole.",
                "The animation layer is listed before the lighting layer.",
                "Listing the lighting layer first would show Pole again.",
                "The first sublayer of the list comes before the next one in the layer stack.",
            ],
            falsehoods=[
                "The lighting layer has no opinion on Pole.",
                "The root layer hides Pole with its own opinion about visibility.",
                "The lighting layer is missing from the layer stack of the stage.",
                "The visibility of a prim is not composed between two sublayers.",
                "The last sublayer added to the list is the strongest because it is the most recent.",
                "An invisible opinion comes before an inherited opinion whatever layer writes it.",
            ],
            card="Between two sublayers, the order of the list decides. For a {{ciel:layer}} to win, it must be listed before the other.",
            explanation="Both sublayers write `visibility` on `Pole`. The animation {{ciel:layer}} is added first: it is stronger than the lighting one, and its `invisible` opinion wins. Listing the lighting layer first reverses the result. The {{rose:value}} itself plays no part: `invisible` is not stronger than `inherited`.",
        ),
    ),
]
