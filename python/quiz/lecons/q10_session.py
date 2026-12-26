"""Quiz de la leçon 10, « Session layer et edit target ».

Niveau 1 : reconnaître l'edit target, ce qu'il décide et ce qu'il ne décide pas, le session layer.
Niveau 2 : prédire où part une opinion selon l'edit target, et ce que le stage lit ensuite.
Niveau 3 : diagnostiquer un changement perdu à l'enregistrement, une valeur écrite qui ne change rien.
"""

from quiz.model import API, api_question, question, statements

LESSON = "session"

CIBLE_AU_DEPART = """
from pxr import Usd, UsdGeom

anim = Usd.Stage.CreateInMemory()
stage = Usd.Stage.CreateInMemory()
root_layer = stage.GetRootLayer()
root_layer.subLayerPaths.append(anim.GetRootLayer().identifier)
ball = UsdGeom.Sphere.Define(stage, "/Ball")
ball.CreateRadiusAttr(2.0)
target = stage.GetEditTarget().GetLayer()
print(target == root_layer, len(anim.GetRootLayer().rootPrims), len(stage.GetLayerStack()))
"""

SESSION_GAGNE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
ball = UsdGeom.Sphere.Define(stage, "/Ball")
radius = ball.CreateRadiusAttr(2.0)
session = stage.GetSessionLayer()
stage.SetEditTarget(session)
radius.Set(5.0)
text = stage.GetRootLayer().ExportToString()
print(radius.Get(), "radius = 5" in text)
"""

DEFINE_SUIT_LA_CIBLE = """
from pxr import Usd

anim = Usd.Stage.CreateInMemory()
stage = Usd.Stage.CreateInMemory()
root_layer = stage.GetRootLayer()
root_layer.subLayerPaths.append(anim.GetRootLayer().identifier)
stage.SetEditTarget(anim.GetRootLayer())
stage.DefinePrim("/Set", "Xform")
ball = stage.DefinePrim("/Set/Ball", "Sphere")
print(len(list(stage.Traverse())), len(list(anim.Traverse())), len(root_layer.rootPrims))
"""

CACHE_PUIS_PERDU = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
ball = UsdGeom.Sphere.Define(stage, "/Ball")
session = stage.GetSessionLayer()
stage.SetEditTarget(session)
ball.GetVisibilityAttr().Set("invisible")
saved = stage.GetRootLayer().ExportToString()
print(ball.GetVisibilityAttr().Get(), "invisible" in saved)  # invisible False
"""

ECRIT_SANS_EFFET = """
from pxr import Usd, UsdGeom

anim = Usd.Stage.CreateInMemory()
stage = Usd.Stage.CreateInMemory()
root_layer = stage.GetRootLayer()
ball = UsdGeom.Sphere.Define(stage, "/Ball")
radius = ball.CreateRadiusAttr(2.0)
root_layer.subLayerPaths.append(anim.GetRootLayer().identifier)
stage.SetEditTarget(anim.GetRootLayer())
radius.Set(5.0)
print(radius.Get(), len(radius.GetPropertyStack()))  # 2.0 2
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="session-edit-target",
        level=1,
        source="concept",
        figure="editTarget",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur l'edit target est vraie ?", "Une seule de ces phrases décrit correctement l'edit target. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur l'edit target est fausse ?",
            truths=[
                "L'edit target est le layer où le stage écrit.",
                "À l'ouverture du stage l'edit target est le root layer.",
                "Un sublayer du stage peut devenir son edit target.",
                "Changer d'edit target ne change pas les valeurs que le stage lit déjà.",
            ],
            falsehoods=[
                "L'edit target est le layer le plus fort.",
                "L'edit target est le prim que le stage modifie.",
                "À l'ouverture du stage l'edit target est le session layer.",
                "Un stage écrit dans chaque layer de son layer stack à la fois.",
                "Changer d'edit target recharge depuis le disque les fichiers du stage.",
                "L'edit target est le layer dont les opinions gagnent sur celles des autres.",
            ],
            card="L'edit target est le {{ciel:layer}} où le {{turquoise:stage}} écrit : le root layer à l'ouverture, ou un autre layer de son layer stack.",
            explanation="Un {{turquoise:stage}} écrit dans un seul {{ciel:layer}} à la fois : son edit target. À l'ouverture, c'est le root layer. `stage.SetEditTarget(layer)` choisit un autre layer du layer stack, un sublayer ou le session layer. Le choix ne touche ni à la force des layers ni aux valeurs déjà écrites : il dit seulement où vont les prochaines opinions.",
        ),
        en=statements(
            prompts=["Which of these statements about the edit target is true?", "Only one of these sentences describes the edit target correctly. Which one?"],
            reverse="Which of these statements about the edit target is false?",
            truths=[
                "The edit target is the layer the stage writes into.",
                "When the stage opens the edit target is the root layer.",
                "A sublayer of the stage can become its edit target.",
                "Changing the edit target does not change the values the stage reads.",
            ],
            falsehoods=[
                "The edit target is the strongest layer.",
                "The edit target is the prim that the stage modifies.",
                "When the stage opens the edit target is the session layer.",
                "A stage writes into each layer of its layer stack at once.",
                "Changing the edit target reloads the files of the whole stage from disk.",
                "The edit target is the layer whose opinions win over those of the others.",
            ],
            card="The edit target is the {{ciel:layer}} the {{turquoise:stage}} writes into: the root layer when it opens, or another layer of its layer stack.",
            explanation="A {{turquoise:stage}} writes into one {{ciel:layer}} at a time: its edit target. When the stage opens, it is the root layer. `stage.SetEditTarget(layer)` picks another layer of the layer stack, a sublayer or the session layer. The choice touches neither the strength of the layers nor the values already written: it just tells where the next opinions go.",
        ),
    ),
    question(
        id="session-cible-et-force",
        level=1,
        source="concept",
        figure="targetNotWinner",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur une opinion écrite par le stage est vraie ?", "Une seule de ces phrases décrit correctement ce que devient une opinion écrite. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur une opinion écrite par le stage est fausse ?",
            truths=[
                "L'opinion part dans le layer de l'edit target.",
                "Une opinion écrite dans un layer faible peut perdre.",
                "Le layer stack garde son ordre quand l'edit target change.",
                "La valeur lue peut rester la même après un Set dans un sublayer.",
            ],
            falsehoods=[
                "L'opinion part dans le root layer.",
                "Une opinion qui vient d'être écrite gagne sur les autres.",
                "L'edit target passe en tête du layer stack du stage.",
                "Un Set dans un sublayer retire l'opinion du root layer.",
                "Le stage refuse d'écrire une opinion dans un layer où elle va perdre.",
                "La valeur lue est celle du dernier Set quel que soit le layer qui la reçoit.",
            ],
            card="L'edit target dit où l'opinion s'écrit, pas si elle gagne : un {{ciel:layer}} plus fort garde le dernier mot.",
            explanation="Un `Set()` écrit l'opinion dans le {{ciel:layer}} de l'edit target, et nulle part ailleurs. Le {{turquoise:stage}} compose ensuite les layers comme avant : le layer stack n'a pas changé d'ordre. Si un layer plus fort écrit déjà cet attribut, son opinion gagne, et la valeur lue reste celle d'avant, sans erreur.",
        ),
        en=statements(
            prompts=["Which of these statements about an opinion written by the stage is true?", "Only one of these sentences describes what happens to a written opinion correctly. Which one?"],
            reverse="Which of these statements about an opinion written by the stage is false?",
            truths=[
                "The opinion goes into the layer of the edit target.",
                "An opinion written in a weak layer can lose.",
                "The layer stack keeps its order when the edit target changes.",
                "The value read can stay the same after a Set in a sublayer.",
            ],
            falsehoods=[
                "The opinion goes into the root layer.",
                "An opinion that was just written wins over the others.",
                "The edit target moves to the top of the layer stack.",
                "A Set in a sublayer removes the opinion of the root layer.",
                "The stage refuses to write an opinion in a layer where it will lose.",
                "The value read is that of the last Set whatever the layer that receives it.",
            ],
            card="The edit target tells where the opinion is written, not whether it wins: a stronger {{ciel:layer}} keeps the last word.",
            explanation="A `Set()` writes the opinion in the {{ciel:layer}} of the edit target, and nowhere else. The {{turquoise:stage}} then composes the layers as before: the layer stack did not change order. If a stronger layer already writes that attribute, its opinion wins, and the value read stays the one from before, with no error.",
        ),
    ),
    question(
        id="session-session-layer",
        level=1,
        source="concept",
        figure="sessionLayer",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le session layer est vraie ?", "Une seule de ces phrases décrit correctement le session layer. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le session layer est fausse ?",
            truths=[
                "Le session layer vit en mémoire sans fichier à lui.",
                "Le session layer est plus fort que le root layer.",
                "Save laisse les opinions du session layer hors des fichiers.",
                "Un stage ouvert à neuf ne retrouve pas les opinions du session layer.",
            ],
            falsehoods=[
                "Le session layer est un sublayer du root layer.",
                "Le session layer est le layer le plus faible du layer stack.",
                "Save écrit le session layer dans un fichier à côté du root layer.",
                "Le session layer garde ses opinions d'une ouverture du fichier à la suivante.",
                "Le session layer reçoit une copie des opinions que le stage écrit ailleurs.",
                "Le session layer est relu depuis le disque à chaque ouverture du stage.",
            ],
            card="Le session layer est le {{ciel:layer}} le plus fort du {{turquoise:stage}}, et il n'a pas de fichier : `Save()` n'écrit ses opinions nulle part.",
            explanation="Chaque {{turquoise:stage}} a un session layer : un {{ciel:layer}} en mémoire, placé en tête du layer stack, donc plus fort que le root layer. Il ne reçoit une opinion que si on le choisit comme edit target. `Save()` écrit les fichiers du stage, et le session layer n'en a pas : ses opinions disparaissent avec le stage.",
        ),
        en=statements(
            prompts=["Which of these statements about the session layer is true?", "Only one of these sentences describes the session layer correctly. Which one?"],
            reverse="Which of these statements about the session layer is false?",
            truths=[
                "The session layer lives in memory with no file of its own.",
                "The session layer is stronger than the root layer.",
                "Save leaves the opinions of the session layer out of the files.",
                "A freshly opened stage does not get back the opinions of the session layer.",
            ],
            falsehoods=[
                "The session layer is a sublayer of the root layer.",
                "The session layer is the weakest layer of the layer stack.",
                "Save writes the session layer to a file next to the root layer.",
                "The session layer keeps its opinions from one opening of the file to the next.",
                "The session layer receives a copy of the opinions the stage writes elsewhere.",
                "The session layer is read back from disk each time the stage opens.",
            ],
            card="The session layer is the strongest {{ciel:layer}} of the {{turquoise:stage}}, and it has no file: `Save()` writes its opinions nowhere.",
            explanation="Each {{turquoise:stage}} has a session layer: a {{ciel:layer}} in memory, placed at the top of the layer stack, so stronger than the root layer. It only receives an opinion if it is chosen as the edit target. `Save()` writes the files of the stage, and the session layer has none: its opinions vanish with the stage.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="session-cible-au-depart",
        level=2,
        source="practice",
        figure="editTarget",
        code=CIBLE_AU_DEPART,
        decoys=["True 0 2", "True 1 3", "True 1 2", "False 0 3", "False 1 3", "False 1 2", "False 0 2"],
        truths=[
            'stage.GetLayerStack()[0] == stage.GetSessionLayer()',
            'len(stage.GetLayerStack(includeSessionLayers=False)) == 2',
            'stage.GetSessionLayer().anonymous == True',
            'len(root_layer.rootPrims) == 1',
        ],
        falsehoods=[
            'stage.GetLayerStack()[0] == stage.GetRootLayer()',
            'len(stage.GetLayerStack(includeSessionLayers=False)) == 3',
            'stage.GetSessionLayer().anonymous == False',
            'len(root_layer.rootPrims) == 0',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le layer d'animation reste-t-il vide ?",
                "Rien n'a changé l'edit target qui reste le root layer.",
                [
                    "Un sublayer ne peut pas recevoir le def d'un prim.",
                    "Le sublayer est cité après la création de Ball.",
                    "Un stage en mémoire n'écrit ses sublayers qu'à Save.",
                    "Le session layer reçoit les prims créés par Define.",
                    "Le stage écrit dans le layer le plus fort du layer stack.",
                ],
            ),
            card="À l'ouverture, l'edit target est le root layer. Le layer stack compte aussi le session layer, en tête.",
            explanation="Rien n'a changé l'edit target : c'est le root layer, et `Define` comme `CreateRadiusAttr` y écrivent. Le {{ciel:layer}} d'animation ne reçoit rien. `GetLayerStack()` rend trois layers : le session layer, le root layer, puis le sublayer.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the animation layer stay empty?",
                "Nothing changed the edit target from the root layer.",
                [
                    "A sublayer cannot receive a def from a stage.",
                    "The sublayer is listed after Ball is created.",
                    "A stage in memory writes its sublayers at Save time.",
                    "The session layer receives the prims created by Define.",
                    "The stage writes into the strongest layer of the layer stack.",
                ],
            ),
            card="When the stage opens, the edit target is the root layer. The layer stack also counts the session layer, on top.",
            explanation="Nothing changed the edit target: it is the root layer, and both `Define` and `CreateRadiusAttr` write into it. The animation {{ciel:layer}} receives nothing. `GetLayerStack()` returns three layers: the session layer, the root layer, then the sublayer.",
        ),
    ),
    api_question(
        id="session-session-gagne",
        level=2,
        source="practice",
        figure="sessionLayer",
        code=SESSION_GAGNE,
        decoys=["5.0 True", "2.0 True", "2.0 False", "1.0 False", "1.0 True", "7.0 False", "7.0 True"],
        truths=[
            'len(radius.GetPropertyStack()) == 2',
            'radius.GetPropertyStack()[0].layer == session',
            'stage.GetEditTarget().GetLayer() == session',
            '"radius = 5" in session.ExportToString()',
        ],
        falsehoods=[
            'len(radius.GetPropertyStack()) == 1',
            'radius.GetPropertyStack()[1].layer == session',
            'stage.GetEditTarget().GetLayer() != session',
            '"radius = 2" in session.ExportToString()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le texte du root layer ne contient-il pas `radius = 5` ?",
                "L'opinion est écrite dans le session layer et pas dans le root layer.",
                [
                    "Le texte du root layer n'est mis à jour qu'au moment de Save.",
                    "ExportToString rend le texte du layer tel qu'il était à sa création.",
                    "Le session layer est plus faible et son opinion est mise de côté.",
                    "Set remplace la valeur en mémoire sans rien écrire dans un layer du stage.",
                    "Le rayon est un fallback et un fallback ne s'écrit pas dans un layer.",
                ],
            ),
            card="Une opinion écrite dans le session layer gagne sur celle du root layer, et le root layer ne change pas.",
            explanation="Le session layer est l'edit target : `Set(5.0)` y écrit son opinion. Le root layer garde `radius = 2`. Le session layer est le plus fort du layer stack : `Get()` rend `5.0`. `GetPropertyStack()` montre les deux opinions, celle du session layer en premier.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the text of the root layer not contain `radius = 5`?",
                "The opinion is written in the session layer and not in the root layer.",
                [
                    "The text of the root layer is updated when Save is called.",
                    "ExportToString returns the text of the layer as it was when created.",
                    "The session layer is weaker and its opinion is set aside.",
                    "Set replaces the value in memory and writes nothing in a layer of the stage.",
                    "The radius is a fallback and a fallback is not written in a layer.",
                ],
            ),
            card="An opinion written in the session layer wins over the one of the root layer, and the root layer does not change.",
            explanation="The session layer is the edit target: `Set(5.0)` writes its opinion there. The root layer keeps `radius = 2`. The session layer is the strongest of the layer stack: `Get()` returns `5.0`. `GetPropertyStack()` shows both opinions, the one of the session layer first.",
        ),
    ),
    api_question(
        id="session-define-suit-la-cible",
        level=2,
        source="practice",
        figure="chooseTarget",
        code=DEFINE_SUIT_LA_CIBLE,
        decoys=["2 0 1", "2 0 2", "2 2 1", "2 2 2", "0 2 0", "0 0 1", "2 1 1"],
        truths=[
            'ball.GetTypeName() == "Sphere"',
            'len(ball.GetPrimStack()) == 1',
            'anim.GetPrimAtPath("/Set/Ball").IsDefined()',
            'len(anim.GetRootLayer().rootPrims) == 1',
        ],
        falsehoods=[
            'ball.GetTypeName() == "Xform"',
            'len(ball.GetPrimStack()) == 2',
            'not anim.GetPrimAtPath("/Set/Ball").IsDefined()',
            'len(anim.GetRootLayer().rootPrims) == 0',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le root layer ne contient-il aucun prim ?",
                "DefinePrim écrit ses def dans le layer choisi comme edit target.",
                [
                    "Le root layer du stage est en lecture seule.",
                    "Un root layer qui cite un sublayer ne peut plus recevoir de prim.",
                    "Les prims n'arrivent dans le root layer qu'au moment de Save.",
                    "DefinePrim écrit dans le layer le plus faible du layer stack du stage.",
                    "Le stage range les def dans le sublayer et les attributs dans le root layer.",
                ],
            ),
            card="Tout ce que le {{turquoise:stage}} écrit part dans l'edit target : les valeurs, mais aussi les `def` de `DefinePrim`.",
            explanation="`SetEditTarget` a choisi le {{ciel:layer}} d'animation : les deux `DefinePrim` y écrivent leurs `def`. Le root layer ne contient que sa liste `subLayers`. Le {{turquoise:stage}} compose les deux layers : `Traverse()` rend `/Set` et `/Set/Ball`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the root layer contain no prim?",
                "DefinePrim writes its defs in the layer picked as the edit target.",
                [
                    "The root layer of this stage is opened read-only.",
                    "A root layer that lists a sublayer can no longer receive a prim.",
                    "The prims reach the root layer when Save is called.",
                    "DefinePrim writes in the weakest layer of the layer stack of the stage.",
                    "The stage puts the defs in the sublayer and the attributes in the root layer.",
                ],
            ),
            card="Everything the {{turquoise:stage}} writes goes into the edit target: values, but also the `def`s of `DefinePrim`.",
            explanation="`SetEditTarget` picked the animation {{ciel:layer}}: both `DefinePrim` calls write their `def`s there. The root layer only contains its `subLayers` list. The {{turquoise:stage}} composes the two layers: `Traverse()` returns `/Set` and `/Set/Ball`.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="session-cache-puis-perdu",
        level=3,
        source="practice",
        figure="sessionLayer",
        code=CACHE_PUIS_PERDU.replace("  # invisible False", ""),
        checks=['ball.GetVisibilityAttr().Get() == "invisible"', '"invisible" not in saved', '"invisible" in session.ExportToString()'],
        explanation_code=CACHE_PUIS_PERDU,
        fr=statements(
            context="La graphiste cache `Ball` et enregistre le fichier. À la réouverture, `Ball` est de nouveau visible. `saved` est le texte que le fichier reçoit.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi `Ball` redevient visible. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "L'opinion est écrite dans le session layer.",
                "Le texte du root layer ne contient pas le mot invisible.",
                "Tant que ce stage reste ouvert la sphère est bien cachée.",
                "Choisir le root layer comme edit target avant le Set aurait gardé le changement.",
            ],
            falsehoods=[
                "L'opinion est écrite dans le root layer.",
                "Le Set échoue parce que le session layer est vide.",
                "Le session layer est enregistré dans le fichier avec le root layer.",
                "La sphère reste visible dans ce stage parce que le root layer est plus fort.",
                "Un attribut visibility ne peut pas recevoir d'opinion ailleurs que dans le root layer.",
                "Le session layer recopie son opinion dans le root layer quand le stage est enregistré.",
            ],
            card="Une opinion écrite dans le session layer cache le prim tant que le {{turquoise:stage}} est ouvert. Aucun fichier ne la reçoit.",
            explanation="L'edit target est le session layer : `Set(\"invisible\")` y écrit son opinion, qui gagne tant que ce {{turquoise:stage}} est ouvert. Le texte du root layer, lui, ne contient pas `invisible` : le fichier enregistré ne garde rien du changement. Pour le garder, l'edit target doit être un {{ciel:layer}} qui a un fichier.",
        ),
        en=statements(
            context="The artist hides `Ball` and saves the file. When it is reopened, `Ball` is visible again. `saved` is the text the file receives.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why `Ball` becomes visible again. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The opinion is written in the session layer.",
                "The text of the root layer does not contain the word invisible.",
                "As long as this stage stays open the sphere is indeed hidden.",
                "Picking the root layer as the edit target before the Set would have kept the change.",
            ],
            falsehoods=[
                "The opinion is written in the root layer.",
                "The Set fails because the session layer is empty.",
                "The session layer is saved in the file with the root layer.",
                "The sphere stays visible in this stage because the root layer is stronger.",
                "A visibility attribute cannot receive an opinion anywhere but in the root layer.",
                "The session layer copies its opinion into the root layer when the stage is saved.",
            ],
            card="An opinion written in the session layer hides the prim as long as the {{turquoise:stage}} is open. No file receives it.",
            explanation="The edit target is the session layer: `Set(\"invisible\")` writes its opinion there, which wins as long as this {{turquoise:stage}} is open. The text of the root layer does not contain `invisible`: the saved file keeps nothing of the change. To keep it, the edit target has to be a {{ciel:layer}} that has a file.",
        ),
    ),
    question(
        id="session-ecrit-sans-effet",
        level=3,
        source="practice",
        figure="targetNotWinner",
        code=ECRIT_SANS_EFFET.replace("  # 2.0 2", ""),
        checks=['radius.Get() == 2.0', 'len(radius.GetPropertyStack()) == 2', 'radius.GetPropertyStack()[0].layer == root_layer'],
        explanation_code=ECRIT_SANS_EFFET,
        fr=statements(
            context="L'animatrice choisit le layer d'animation comme edit target et passe le rayon à `5.0`. La sphère ne change pas de taille, et aucune erreur ne s'affiche.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi la sphère ne change pas. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le root layer écrit déjà une opinion sur ce rayon.",
                "L'opinion est bien écrite dans le layer d'animation.",
                "Le root layer est plus fort que le layer d'animation.",
                "Sans le rayon du root layer celui du layer d'animation gagnerait.",
            ],
            falsehoods=[
                "Le Set n'a rien écrit dans les layers du stage.",
                "Le layer d'animation est plus fort que le root layer du stage.",
                "Un sublayer ne peut pas porter d'opinion sur le rayon d'un prim.",
                "Le stage attend un Save avant de lire les opinions d'un sublayer.",
                "L'opinion est écrite dans le root layer parce que le prim y est défini.",
                "Le layer d'animation gagnerait s'il était cité en premier dans la liste.",
            ],
            card="Une opinion écrite dans un {{ciel:layer}} plus faible ne change rien si un layer plus fort écrit déjà l'attribut.",
            explanation="L'opinion `5.0` est écrite dans le {{ciel:layer}} d'animation : `GetPropertyStack()` compte deux opinions. Mais le root layer écrit `2.0`, et il est plus fort que ses sublayers : `Get()` rend toujours `2.0`. Pour que l'animation gagne, le root layer ne doit pas écrire cet attribut.",
        ),
        en=statements(
            context="The animator picks the animation layer as the edit target and sets the radius to `5.0`. The sphere does not change size, and no error shows.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the sphere does not change. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The root layer already writes an opinion about this radius.",
                "The opinion is indeed written in the animation layer.",
                "The root layer is stronger than the animation layer.",
                "Without the radius of the root layer the animation one would win.",
            ],
            falsehoods=[
                "The Set wrote nothing in the layers of the stage.",
                "The animation layer is stronger than the root layer of the stage.",
                "A sublayer cannot hold an opinion about the radius of a prim.",
                "The stage waits for a Save before reading the opinions of a sublayer.",
                "The opinion is written in the root layer because the prim is defined there.",
                "The animation layer would win if it came first in the list of sublayers.",
            ],
            card="An opinion written in a weaker {{ciel:layer}} changes nothing if a stronger layer already writes the attribute.",
            explanation="The opinion `5.0` is written in the animation {{ciel:layer}}: `GetPropertyStack()` counts two opinions. But the root layer writes `2.0`, and it is stronger than its sublayers: `Get()` still returns `2.0`. For the animation to win, the root layer must not write that attribute.",
        ),
    ),
]
