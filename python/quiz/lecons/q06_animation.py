"""Quiz de la leçon 6, « Valeurs animées ».

Niveau 1 : reconnaître un time sample, l'interpolation, la valeur par défaut.
Niveau 2 : prédire ce qu'affiche un script (Set avec un time code, Get à un time code, held, Get sans temps).
Niveau 3 : diagnostiquer une valeur écrite hors de l'animation, une plage du plan absente.
"""

from quiz.model import API, api_question, question, statements

LESSON = "animation"

ENTRE_DEUX = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
balle = stage.DefinePrim("/Ball", "Sphere")
translation = UsdGeom.Xformable(balle).AddTranslateOp()
translation.Set((0, 2, 0), 1)
translation.Set((0, 8, 0), 4)
print(translation.Get(2))
"""

TENUE = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
balle = stage.DefinePrim("/Ball", "Sphere")
rayon = balle.GetAttribute("radius")
rayon.Set(1.0, 1)
rayon.Set(3.0, 5)
stage.SetInterpolationType(Usd.InterpolationTypeHeld)
print(rayon.Get(4))
"""

DEFAUT = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
caisse = stage.DefinePrim("/Crate", "Cube")
taille = caisse.GetAttribute("size")
taille.Set(3.0)
taille.Set(5.0, 10)
print(taille.Get(), taille.Get(2))
"""

HORS_ANIMATION = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
balle = stage.DefinePrim("/Ball", "Sphere")
translation = UsdGeom.Xformable(balle).AddTranslateOp()
translation.Set((0, 2, 0), 1)
translation.Set((0, 5, 0), 4)
translation.Set((0, 9, 0))
print(translation.Get(4))  # (0, 5, 0)
"""

SANS_PLAGE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
balle = stage.DefinePrim("/Ball", "Sphere")
translation = UsdGeom.Xformable(balle).AddTranslateOp()
translation.Set((0, 2, 0), 1)
translation.Set((0, 5, 0), 4)
translation.Set((0, 2, 0), 7)
print(stage.HasAuthoredTimeCodeRange())  # False
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="animation-time-samples",
        level=1,
        source="concept",
        figure="timeSamples",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les time samples est vraie ?", "Une seule de ces phrases décrit correctement un time sample. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les time samples est fausse ?",
            truths=[
                "Un time sample associe une valeur à un time code.",
                "Un attribut peut porter plusieurs time samples.",
                "Les time samples s'écrivent dans le fichier avec leur attribut.",
                "Un time sample s'écrit en passant un time code à `Set`.",
            ],
            falsehoods=[
                "Un time sample est un type de prim.",
                "Un time sample associe un prim du stage à un time code.",
                "Chaque time sample porte une tangente d'entrée et de sortie.",
                "Un attribut animé porte un seul time sample par fichier.",
                "Les time samples s'écrivent dans un fichier à part du prim.",
                "Un time sample s'écrit en ajoutant un prim enfant à l'attribut.",
                "Un time sample remplace la valeur par défaut de son attribut dans le fichier.",
            ],
            card="Un {{orange:attribut}} peut porter une {{rose:valeur}} par time code : ses time samples. Le {{ciel:fichier}} les écrit sous l'attribut.",
            explanation="Un time sample associe une {{rose:valeur}} à un time code. Un {{orange:attribut}} peut en porter autant qu'il faut, et le {{ciel:fichier}} les écrit sous lui, entre accolades. `attribut.Set(valeur, time code)` en écrit un. Un time sample ne porte pas de tangente, et la valeur par défaut de l'attribut garde sa ligne à côté.",
        ),
        en=statements(
            prompts=["Which of these statements about time samples is true?", "Only one of these sentences describes a time sample correctly. Which one?"],
            reverse="Which of these statements about time samples is false?",
            truths=[
                "A time sample pairs a value with a time code.",
                "An attribute can hold several time samples.",
                "Time samples are written in the file with their attribute.",
                "A time sample is written by passing a time code to `Set`.",
            ],
            falsehoods=[
                "A time sample is a type of prim.",
                "A time sample pairs a prim of the stage with a time code.",
                "Each time sample holds an incoming and an outgoing tangent.",
                "An animated attribute holds a single time sample per file.",
                "Time samples are written in a file apart from the prim.",
                "A time sample is written by adding a child prim to the attribute.",
                "A time sample replaces the default value of its attribute in the file.",
            ],
            card="An {{orange:attribute}} can hold one {{rose:value}} per time code: its time samples. The {{ciel:file}} writes them under the attribute.",
            explanation="A time sample pairs a {{rose:value}} with a time code. An {{orange:attribute}} can hold as many as needed, and the {{ciel:file}} writes them under it, between braces. `attribute.Set(value, time code)` writes one. A time sample holds no tangent, and the default value of the attribute keeps its own line beside them.",
        ),
    ),
    question(
        id="animation-interpolation",
        level=1,
        source="concept",
        figure="interpolation",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur la lecture d'un attribut animé est vraie ?", "Une seule de ces phrases décrit correctement l'interpolation. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur la lecture d'un attribut animé est fausse ?",
            truths=[
                "Entre deux time samples USD calcule la valeur.",
                "Sur un time sample `Get` rend la valeur écrite.",
                "Après le dernier time sample la valeur reste la sienne.",
                "En held la valeur garde celle du time sample précédent.",
            ],
            falsehoods=[
                "Entre deux time samples `Get` rend `None`.",
                "Un token s'interpole de la même façon qu'un nombre.",
                "En held la valeur prend celle du time sample suivant.",
                "En linear la valeur saute d'un time sample au suivant.",
                "Entre deux time samples USD rend la valeur par défaut.",
                "Avant le premier time sample la valeur redevient le fallback.",
                "Après le dernier time sample la valeur continue sur sa lancée.",
            ],
            card="Entre deux time samples, USD interpole la {{rose:valeur}} : en ligne droite, ou tenue. Avant le premier et après le dernier, elle ne bouge plus.",
            explanation="`Get(time code)` rend la {{rose:valeur}} écrite quand un time sample se trouve à ce time code. Entre deux time samples, USD la calcule : en linear elle avance en ligne droite, en held elle garde celle du time sample précédent. Avant le premier time sample elle vaut la sienne, après le dernier aussi. Un token ne s'interpole pas : il est tenu.",
        ),
        en=statements(
            prompts=["Which of these statements about reading an animated attribute is true?", "Only one of these sentences describes interpolation correctly. Which one?"],
            reverse="Which of these statements about reading an animated attribute is false?",
            truths=[
                "Between two time samples USD computes the value.",
                "On a time sample `Get` returns the written value.",
                "After the last time sample the value holds the last one.",
                "In held the value keeps that of the previous time sample.",
            ],
            falsehoods=[
                "Between two time samples `Get` returns `None`.",
                "A token is interpolated the same way as a number.",
                "In held the value takes that of the next time sample.",
                "In linear the value jumps from one time sample to the next.",
                "Between two time samples USD returns the default value.",
                "Before the first time sample the value becomes the fallback again.",
                "After the last time sample the value carries on along its slope.",
            ],
            card="Between two time samples, USD interpolates the {{rose:value}}: in a straight line, or held. Before the first and after the last, it no longer moves.",
            explanation="`Get(time code)` returns the written {{rose:value}} when a time sample sits at that time code. Between two time samples, USD computes it: in linear it moves in a straight line, in held it keeps that of the previous time sample. Before the first time sample it equals that sample, and after the last one too. A token is not interpolated: it is held.",
        ),
    ),
    question(
        id="animation-valeur-par-defaut",
        level=1,
        source="concept",
        figure="defaultValue",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur la valeur par défaut est vraie ?", "Une seule de ces phrases décrit correctement la valeur par défaut d'un attribut. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur la valeur par défaut est fausse ?",
            truths=[
                "Sans time code `Get` lit la valeur par défaut.",
                "La valeur par défaut et les time samples cohabitent.",
                "Avec un time code `Get` lit d'abord les time samples.",
                "Un attribut sans time sample vaut sa valeur par défaut à chaque time code.",
            ],
            falsehoods=[
                "Un attribut animé perd sa valeur par défaut.",
                "Sans time code `Get` lit le premier time sample.",
                "La valeur par défaut sert entre deux time samples.",
                "Le premier time sample écrase la valeur par défaut.",
                "Avec un time code `Get` lit d'abord la valeur par défaut.",
                "Un attribut sans time sample rend `None` dès qu'on lui passe un time code en argument.",
                "La valeur par défaut d'un attribut animé est la moyenne de ses time samples.",
                "Un attribut porte une valeur par défaut ou des time samples mais pas les deux.",
            ],
            card="La {{rose:valeur}} par défaut reste à part des time samples. `Get()` sans time code la rend, `Get(time code)` lit d'abord les time samples.",
            explanation="Un {{orange:attribut}} peut porter une {{rose:valeur}} par défaut et des time samples : le {{ciel:fichier}} garde les deux. `Get()` sans time code rend la valeur par défaut, sans regarder les time samples. `Get(time code)` lit les time samples, et ne retombe sur la valeur par défaut que si l'attribut n'en a pas.",
        ),
        en=statements(
            prompts=["Which of these statements about the default value is true?", "Only one of these sentences describes the default value of an attribute correctly. Which one?"],
            reverse="Which of these statements about the default value is false?",
            truths=[
                "With no time code `Get` reads the default value.",
                "The default value and the time samples live side by side.",
                "With a time code `Get` reads the time samples first.",
                "An attribute with no time sample gives its default value at any time code.",
            ],
            falsehoods=[
                "An animated attribute loses its default value.",
                "With no time code `Get` reads the first time sample.",
                "The default value is used between two time samples.",
                "The first time sample overwrites the default value.",
                "With a time code `Get` reads the default value first.",
                "An attribute with no time sample returns `None` as soon as it gets a time code.",
                "The default value of an animated attribute is the mean of its time samples.",
                "An attribute holds a default value or time samples but not both.",
            ],
            card="The default {{rose:value}} stays apart from the time samples. `Get()` with no time code returns it, `Get(time code)` reads the time samples first.",
            explanation="An {{orange:attribute}} can hold a default {{rose:value}} and time samples: the {{ciel:file}} keeps both. `Get()` with no time code returns the default value, without looking at the time samples. `Get(time code)` reads the time samples, and falls back on the default value when the attribute has none.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="animation-entre-deux",
        level=2,
        source="practice",
        figure="interpolation",
        code=ENTRE_DEUX,
        decoys=["(0, 2, 0)", "(0, 8, 0)", "(0, 5, 0)", "(0, 3, 0)", "(0, 6, 0)", "(0, 10, 0)", "(0, 0, 0)"],
        truths=[
            'translation.Get(1) == (0, 2, 0)',
            'translation.Get(3) == (0, 6, 0)',
            'translation.Get(9) == (0, 8, 0)',
            'translation.GetTimeSamples() == [1.0, 4.0]',
        ],
        falsehoods=[
            'translation.Get(0) == (0, 0, 0)',
            'translation.Get(3) == (0, 5, 0)',
            'translation.Get(5) == (0, 10, 0)',
            'translation.GetTimeSamples() == [1.0, 2.0, 4.0]',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi la hauteur vaut-elle 4 au time code 2 ?",
                "Ce time code est au tiers du chemin entre les time samples.",
                [
                    "La valeur est la moyenne des deux time samples.",
                    "Get rend le double du time code demandé.",
                    "Ce time code lit le deuxième time sample écrit.",
                    "USD arrondit le time code au time sample le plus proche de l'attribut.",
                    "La valeur par défaut s'ajoute à celle du premier time sample.",
                ],
            ),
            card="Entre deux time samples, la {{rose:valeur}} avance en ligne droite : au tiers du temps, elle a fait le tiers du chemin.",
            explanation="Les time samples sont aux time codes 1 et 4. Le time code 2 est au tiers du temps qui les sépare : la hauteur a donc fait le tiers du chemin de 2 à 8, soit `2 + 6 ÷ 3 = 4`. `Get(2)` ne crée pas de time sample : il calcule la {{rose:valeur}} à la lecture.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is the height 4 at time code 2?",
                "This time code is a third of the way between the time samples.",
                [
                    "The value is the mean of the two time samples.",
                    "Get returns twice the requested time code.",
                    "This time code reads the second time sample written.",
                    "USD rounds the time code to the nearest time sample of the attribute.",
                    "The default value is added to the value of the first time sample.",
                ],
            ),
            card="Between two time samples, the {{rose:value}} moves in a straight line: a third of the time in, it has gone a third of the way.",
            explanation="The time samples sit at time codes 1 and 4. Time code 2 is a third of the time between them: so the height has gone a third of the way from 2 to 8, that is `2 + 6 ÷ 3 = 4`. `Get(2)` creates no time sample: it computes the {{rose:value}} when reading.",
        ),
    ),
    api_question(
        id="animation-held",
        level=2,
        source="practice",
        figure="interpolation",
        code=TENUE,
        decoys=["3.0", "2.5", "2.0", "1.5", "2.75", "0.0", "4.0"],
        truths=[
            'rayon.Get(1) == 1.0',
            'rayon.Get(3) == 1.0',
            'rayon.Get(5) == 3.0',
            'rayon.GetNumTimeSamples() == 2',
        ],
        falsehoods=[
            'rayon.Get(3) == 2.0',
            'rayon.Get(6) == 1.0',
            'rayon.Get(4.5) == 3.0',
            'rayon.GetNumTimeSamples() == 3',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le rayon ne vaut-il pas `2.5` au time code 4 ?",
                "En held la valeur reste celle du time sample précédent.",
                [
                    "En held la valeur prend celle du time sample suivant.",
                    "Un double ne s'interpole pas entre deux time samples.",
                    "Le rayon d'une Sphere ignore ses time samples.",
                    "SetInterpolationType efface le time sample du time code 5.",
                    "Get(4) lit la valeur par défaut de l'attribut.",
                ],
            ),
            card="En held, la {{rose:valeur}} garde celle du time sample précédent jusqu'au time sample suivant, puis saute.",
            explanation="`stage.SetInterpolationType(Usd.InterpolationTypeHeld)` demande au {{turquoise:stage}} de tenir les {{rose:valeurs}}. Au time code 4, le time sample précédent est celui du time code 1 : le rayon vaut encore `1.0`. Il saute à `3.0` au time code 5. En linear, la même lecture aurait rendu `2.5`. Les time samples du {{ciel:fichier}} sont les mêmes dans les deux cas.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is the radius not `2.5` at time code 4?",
                "In held the value stays that of the previous time sample.",
                [
                    "In held the value takes that of the next time sample.",
                    "A double is not interpolated between two time samples.",
                    "The radius of a Sphere ignores its time samples.",
                    "SetInterpolationType erases the time sample at time code 5.",
                    "Get(4) reads the default value of the attribute.",
                ],
            ),
            card="In held, the {{rose:value}} keeps that of the previous time sample until the next one, then jumps.",
            explanation="`stage.SetInterpolationType(Usd.InterpolationTypeHeld)` asks the {{turquoise:stage}} to hold the {{rose:values}}. At time code 4, the previous time sample is the one at time code 1: the radius is still `1.0`. It jumps to `3.0` at time code 5. In linear, the same read would have returned `2.5`. The time samples of the {{ciel:file}} are the same in both cases.",
        ),
    ),
    api_question(
        id="animation-defaut-et-samples",
        level=2,
        source="practice",
        figure="defaultValue",
        code=DEFAUT,
        decoys=["3.0 3.0", "5.0 5.0", "5.0 3.0", "3.0 4.0", "2.0 5.0", "3.0 3.4", "2.0 3.0"],
        truths=[
            'taille.Get(10) == 5.0',
            'taille.Get(20) == 5.0',
            'taille.GetTimeSamples() == [10.0]',
            'taille.Get(Usd.TimeCode.Default()) == 3.0',
        ],
        falsehoods=[
            'taille.Get(0) == 3.0',
            'taille.Get(10) == 3.0',
            'taille.GetTimeSamples() == [0.0, 10.0]',
            'taille.Get(Usd.TimeCode.Default()) == 5.0',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Get(2)` rend-il `5.0` alors que le time sample est au time code 10 ?",
                "Avant le premier time sample la valeur est déjà la sienne.",
                [
                    "Le time sample a remplacé la valeur par défaut.",
                    "Get(2) lit le deuxième Set du script.",
                    "Un time code sans time sample lit la valeur par défaut.",
                    "USD interpole entre la valeur par défaut et le time sample.",
                    "Le time code 2 est arrondi au time code 10.",
                ],
            ),
            card="`Get()` sans time code rend la {{rose:valeur}} par défaut. `Get(time code)` lit les time samples, même s'il n'y en a qu'un et qu'il est plus loin.",
            explanation="`Set(3.0)` écrit la {{rose:valeur}} par défaut, `Set(5.0, 10)` un time sample. `Get()` sans time code rend la valeur par défaut : `3.0`. `Get(2)` lit les time samples : avant le premier, la valeur est déjà la sienne, donc `5.0`. La valeur par défaut ne compte pas dans l'interpolation.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Get(2)` return `5.0` when the time sample is at time code 10?",
                "Before the first time sample the value is already its own.",
                [
                    "The time sample replaced the default value.",
                    "Get(2) reads the second Set of the script.",
                    "A time code with no time sample reads the default value.",
                    "USD interpolates between the default value and the time sample.",
                    "Time code 2 is rounded to time code 10.",
                ],
            ),
            card="`Get()` with no time code returns the default {{rose:value}}. `Get(time code)` reads the time samples, even when there is a single one further on.",
            explanation="`Set(3.0)` writes the default {{rose:value}}, `Set(5.0, 10)` a time sample. `Get()` with no time code returns the default value: `3.0`. `Get(2)` reads the time samples: before the first one, the value is already that of this sample, so `5.0`. The default value plays no part in the interpolation.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="animation-hors-animation",
        level=3,
        source="practice",
        figure="defaultValue",
        code=HORS_ANIMATION.replace("  # (0, 5, 0)", ""),
        checks=['translation.Get(4) == (0, 5, 0)', 'translation.Get() == (0, 9, 0)', 'translation.GetNumTimeSamples() == 2'],
        explanation_code=HORS_ANIMATION,
        fr=statements(
            context="Le graphiste veut monter `Ball` plus haut à la fin de son saut. Il écrit une nouvelle valeur, mais `Ball` suit la même animation.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi l'animation n'a pas changé. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Les deux time samples sont restés tels quels.",
                "La nouvelle valeur est écrite comme valeur par défaut.",
                "Il fallait passer un time code à `Set` pour changer l'animation.",
                "À un time code `Get` lit les time samples avant la valeur par défaut.",
            ],
            falsehoods=[
                "La nouvelle valeur a été refusée par `Set`.",
                "Un attribut animé refuse une valeur par défaut.",
                "La nouvelle valeur a remplacé le dernier time sample.",
                "Un `Set` sans time code écrit un time sample au time code zéro.",
                "La valeur par défaut s'applique à partir du prochain time sample.",
                "À un time code `Get` lit la valeur par défaut avant les time samples.",
                "Il fallait enregistrer le stage pour que `Get` voie la nouvelle valeur.",
            ],
            card="Un `Set` sans time code écrit la {{rose:valeur}} par défaut. L'animation, elle, se lit dans les time samples : pour la changer, `Set` reçoit un time code.",
            explanation="`translation.Set((0, 9, 0))` n'a pas de time code : il écrit la {{rose:valeur}} par défaut, à côté des time samples. Une lecture à un time code lit les time samples, qui n'ont pas changé : `Get(4)` rend toujours `(0, 5, 0)`. Pour monter `Ball` à la fin du saut, il fallait `translation.Set((0, 9, 0), 4)`.",
        ),
        en=statements(
            context="The artist wants `Ball` to go higher at the end of its jump. They write a new value, but `Ball` follows the same animation.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the animation did not change. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Both time samples stayed as they were.",
                "The new value is written as the default value.",
                "The script had to pass a time code to `Set` to change the animation.",
                "At a time code `Get` reads the time samples before the default value.",
            ],
            falsehoods=[
                "The new value was refused by `Set`.",
                "An animated attribute refuses a default value.",
                "The new value replaced the last time sample.",
                "A `Set` with no time code writes a time sample at time code zero of the stage.",
                "The default value applies from the next time sample on.",
                "At a time code `Get` reads the default value ahead of the time samples.",
                "The stage had to be saved to its file for `Get` to see the new value.",
            ],
            card="A `Set` with no time code writes the default {{rose:value}}. The animation is read from the time samples: to change it, `Set` takes a time code.",
            explanation="`translation.Set((0, 9, 0))` has no time code: it writes the default {{rose:value}}, beside the time samples. A read at a time code reads the time samples, which did not change: `Get(4)` still returns `(0, 5, 0)`. To raise `Ball` at the end of the jump, the call had to be `translation.Set((0, 9, 0), 4)`.",
        ),
    ),
    question(
        id="animation-sans-plage",
        level=3,
        source="practice",
        figure="timeRange",
        code=SANS_PLAGE.replace("  # False", ""),
        checks=['not stage.HasAuthoredTimeCodeRange()', 'stage.GetEndTimeCode() == 0.0', 'translation.GetTimeSamples() == [1.0, 4.0, 7.0]'],
        explanation_code=SANS_PLAGE,
        fr=statements(
            context="Le graphiste a animé `Ball` sur sept time codes. Il demande ensuite au stage si la plage du plan est écrite : la réponse est non.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi le stage n'a pas de plage. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Sans plage écrite GetEndTimeCode rend zéro.",
                "Les time samples ne fixent pas la plage du plan.",
                "Il fallait appeler SetStartTimeCode et SetEndTimeCode.",
                "La plage du plan s'écrit dans les métadonnées du fichier.",
            ],
            falsehoods=[
                "La plage du plan s'écrit sur le prim animé.",
                "Un stage en mémoire ne peut pas porter de plage.",
                "Il fallait écrire un time sample au time code zéro.",
                "Sans plage écrite GetEndTimeCode rend le dernier time sample.",
                "Il fallait écrire la valeur par défaut avant les time samples.",
                "La plage du plan se déduit des time samples à l'enregistrement.",
                "Les time samples hors de la plage du plan sont effacés du fichier.",
            ],
            card="La plage du plan ne se déduit pas des time samples : `SetStartTimeCode` et `SetEndTimeCode` l'écrivent dans les métadonnées du {{ciel:fichier}}.",
            explanation="Les time samples appartiennent à leur {{orange:attribut}}. La plage du plan est une métadonnée du {{ciel:fichier}} : `startTimeCode` et `endTimeCode`, écrits en tête. Personne ne les déduit des time samples. Il fallait `stage.SetStartTimeCode(1)` et `stage.SetEndTimeCode(7)`. Sans eux, `GetStartTimeCode()` et `GetEndTimeCode()` rendent `0.0`.",
        ),
        en=statements(
            context="The artist animated `Ball` over seven time codes. They then ask the stage whether the range of the shot is written: the answer is no.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the stage has no range. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "With no range written GetEndTimeCode returns zero.",
                "Time samples do not set the range of the shot.",
                "The script had to call SetStartTimeCode and SetEndTimeCode.",
                "The range of the shot is written in the metadata of the file.",
            ],
            falsehoods=[
                "The range of the shot is written on the animated prim.",
                "A stage in memory cannot hold a range of its own.",
                "The script had to write a time sample at time code zero.",
                "With no range written GetEndTimeCode returns the last time sample.",
                "The script had to write the default value before the time samples.",
                "The range of the shot is worked out from the time samples on save.",
                "Time samples outside the range of the shot are erased from the file.",
            ],
            card="The range of the shot is not worked out from the time samples: `SetStartTimeCode` and `SetEndTimeCode` write it in the metadata of the {{ciel:file}}.",
            explanation="Time samples belong to their {{orange:attribute}}. The range of the shot is metadata of the {{ciel:file}}: `startTimeCode` and `endTimeCode`, written at its top. Nothing works them out from the time samples. The script needed `stage.SetStartTimeCode(1)` and `stage.SetEndTimeCode(7)`. Without them, `GetStartTimeCode()` and `GetEndTimeCode()` return `0.0`.",
        ),
    ),
]
