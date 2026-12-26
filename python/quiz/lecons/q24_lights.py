"""Quiz de la leçon 24, « Lampes et light linking ».

Niveau 1 : reconnaître ce qu'est une lampe, ce que sont ses réglages, ce qu'est le light linking.
Niveau 2 : prédire le fallback de intensity selon le type, l'effet de exposure, ce qu'une lampe éclaire après ExcludePath.
Niveau 3 : diagnostiquer un IncludePath sans effet, un light linking écrit sur une seule des deux lampes.
"""

from quiz.model import API, api_question, question, statements

LESSON = "lights"

ENTETE = """
from pxr import Usd, UsdGeom, UsdLux

stage = Usd.Stage.CreateInMemory()
road = UsdGeom.Mesh.Define(stage, "/City/Road").GetPrim()
line = UsdGeom.Cube.Define(stage, "/City/Road/Line").GetPrim()
car = UsdGeom.Cube.Define(stage, "/City/Car").GetPrim()
sun = UsdLux.DistantLight.Define(stage, "/City/Lights/Sun")
lamp = UsdLux.SphereLight.Define(stage, "/City/Lights/Lamp")
"""

FALLBACK = ENTETE + """sun_intensity = sun.GetIntensityAttr().Get()
lamp_intensity = lamp.GetIntensityAttr().Get()
print(sun_intensity, lamp_intensity)
"""

EXPOSURE = ENTETE + """lamp.CreateIntensityAttr(3)
lamp.CreateExposureAttr(2)
intensity = lamp.GetIntensityAttr().Get()
exposure = lamp.GetExposureAttr().Get()
print(intensity * 2**exposure)
"""

EXCLUDE = ENTETE + """light_link = UsdLux.LightAPI(sun).GetLightLinkCollectionAPI()
light_link.ExcludePath("/City/Road")
query = light_link.ComputeMembershipQuery()
paths = ["/City/Road", "/City/Road/Line", "/City/Car"]
print(*[query.IsPathIncluded(path) for path in paths])
"""

INCLUDE = ENTETE + """light_link = UsdLux.LightAPI(lamp).GetLightLinkCollectionAPI()
light_link.IncludePath("/City/Car")
query = light_link.ComputeMembershipQuery()
print(query.IsPathIncluded("/City/Road"))  # True
"""

DEUX_LAMPES = ENTETE + """light_link = UsdLux.LightAPI(sun).GetLightLinkCollectionAPI()
light_link.ExcludePath("/City/Road")
other = UsdLux.LightAPI(lamp).GetLightLinkCollectionAPI()
query = other.ComputeMembershipQuery()
print(query.IsPathIncluded("/City/Road"))  # True
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="lights-prim",
        level=1,
        source="concept",
        figure="lightPrims",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur une lampe est vraie ?", "Une seule de ces phrases décrit correctement une lampe. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur une lampe est fausse ?",
            truths=[
                "Une lampe est un prim rangé dans le stage.",
                "Le type d'une lampe dit quelle forme elle a.",
                "Une lampe se place avec des xformOps.",
                "Chaque type de lampe porte LightAPI d'office.",
            ],
            falsehoods=[
                "Une lampe est un layer du stage.",
                "Le type d'une lampe dit quelle couleur elle a.",
                "Une lampe se place avec un attribut inputs.",
                "Une lampe est une métadonnée du root layer.",
                "Chaque type de lampe écrit LightAPI dans apiSchemas.",
                "Une lampe est un attribut écrit sur une géométrie.",
            ],
            card="Une lampe est un {{or:prim}}. Son {{violet:type}} dit sa forme, ses xformOps la placent, et `LightAPI`, qu'elle porte d'office, en fait une lampe.",
            explanation="Une lampe est un {{or:prim}} comme un autre : on la range, on la place avec des xformOps, on la surcharge dans un layer. Son {{violet:type}} dit sa forme : DistantLight, SphereLight, RectLight, DomeLight. Chacun de ces types porte l'API schema `LightAPI` d'office : le fichier ne l'écrit pas.",
        ),
        en=statements(
            prompts=["Which of these statements about a light is true?", "Only one of these sentences describes a light correctly. Which one?"],
            reverse="Which of these statements about a light is false?",
            truths=[
                "A light is a prim stored in the stage.",
                "The type of a light tells which shape it has.",
                "A light is placed with its xformOps.",
                "Each light type has LightAPI built in.",
            ],
            falsehoods=[
                "A light is a layer of the stage.",
                "The type of a light tells which colour it has.",
                "A light is placed with an inputs attribute.",
                "A light is a metadata of the root layer.",
                "Each light type writes LightAPI in apiSchemas.",
                "A light is an attribute written on a geometry.",
            ],
            card="A light is a {{or:prim}}. Its {{violet:type}} tells its shape, its xformOps place it, and `LightAPI`, which it has built in, makes it a light.",
            explanation="A light is a {{or:prim}} like any other: it is stored, placed with xformOps, overridden in a layer. Its {{violet:type}} tells its shape: DistantLight, SphereLight, RectLight, DomeLight. Each of these types has the `LightAPI` API schema built in: the file does not write it.",
        ),
    ),
    question(
        id="lights-reglages",
        level=1,
        source="concept",
        figure="lightInputs",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les réglages d'une lampe est vraie ?", "Une seule de ces phrases décrit correctement les réglages d'une lampe. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les réglages d'une lampe est fausse ?",
            truths=[
                "Un stop de plus double la lumière.",
                "Les réglages sont des attributs inputs.",
                "La lumière est proportionnelle à intensity.",
                "Les types de lampe partagent les réglages de LightAPI.",
            ],
            falsehoods=[
                "Un stop de plus ajoute un à la lumière.",
                "Les réglages sont des métadonnées du prim.",
                "La lumière est divisée par intensity.",
                "Le réglage exposure remplace intensity.",
                "Les types de lampe ont chacun leur propre attribut de couleur.",
                "Les réglages sont écrits dans la collection lightLink.",
            ],
            card="Les réglages d'une lampe sont des attributs `inputs:`, apportés par `LightAPI`. `intensity` compte en proportion, `exposure` en stops : un de plus double la lumière.",
            explanation="`LightAPI` apporte les mêmes réglages à tous les types de lampe : `inputs:color`, `inputs:intensity`, `inputs:exposure`. La lumière est proportionnelle à `intensity`, et multipliée par 2 puissance `exposure` : un stop de plus la double. Les deux réglages se multiplient, aucun ne remplace l'autre.",
        ),
        en=statements(
            prompts=["Which of these statements about the settings of a light is true?", "Only one of these sentences describes the settings of a light correctly. Which one?"],
            reverse="Which of these statements about the settings of a light is false?",
            truths=[
                "One more stop doubles the light.",
                "The settings are inputs attributes.",
                "The light is proportional to intensity.",
                "The light types share the settings of LightAPI.",
            ],
            falsehoods=[
                "One more stop adds one to the light.",
                "The settings are metadata of the prim.",
                "The light is divided by intensity.",
                "The exposure setting replaces intensity.",
                "The light types each have their own colour attribute.",
                "The settings are written in the lightLink collection.",
            ],
            card="The settings of a light are `inputs:` attributes, brought by `LightAPI`. `intensity` counts in proportion, `exposure` in stops: one more doubles the light.",
            explanation="`LightAPI` brings the same settings to every light type: `inputs:color`, `inputs:intensity`, `inputs:exposure`. The light is proportional to `intensity`, and multiplied by 2 to the power `exposure`: one more stop doubles it. The two settings multiply, neither replaces the other.",
        ),
    ),
    question(
        id="lights-linking",
        level=1,
        source="concept",
        figure="lightLinks",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le light linking est vraie ?", "Une seule de ces phrases décrit correctement le light linking. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le light linking est fausse ?",
            truths=[
                "Le light linking est écrit sur la lampe.",
                "Une lampe éclaire tout le stage par défaut.",
                "Le light linking est une collection nommée lightLink.",
                "La collection shadowLink dit ce qui projette une ombre.",
            ],
            falsehoods=[
                "Le light linking est écrit sur la géométrie.",
                "Une lampe n'éclaire rien par défaut.",
                "Le light linking est un attribut inputs de la lampe.",
                "La collection shadowLink dit ce que la lampe éclaire.",
                "Le light linking est une relationship écrite sur chaque material du stage.",
                "Une lampe éclaire par défaut les seuls enfants de son parent.",
            ],
            card="Le light linking est une collection portée par la lampe, `lightLink` : ce qu'elle éclaire. Par défaut, tout le stage. `shadowLink` fait de même pour les ombres.",
            explanation="Chaque lampe porte deux collections. `lightLink` liste ce qu'elle éclaire, `shadowLink` ce qui projette une ombre sous elle. Leur `includeRoot` vaut True : tant que rien n'est écrit, elles contiennent tout le stage. On retire un prim avec `ExcludePath`, sur la collection de la lampe.",
        ),
        en=statements(
            prompts=["Which of these statements about light linking is true?", "Only one of these sentences describes light linking correctly. Which one?"],
            reverse="Which of these statements about light linking is false?",
            truths=[
                "Light linking is written on the light.",
                "A light illuminates the whole stage by default.",
                "Light linking is a collection named lightLink.",
                "The shadowLink collection tells what casts a shadow.",
            ],
            falsehoods=[
                "Light linking is written on the geometry.",
                "A light illuminates nothing by default.",
                "Light linking is an inputs attribute of the light.",
                "The shadowLink collection tells what the light illuminates.",
                "Light linking is a relationship written on each material of the stage.",
                "A light illuminates by default only the children of its parent.",
            ],
            card="Light linking is a collection held by the light, `lightLink`: what it illuminates. By default, the whole stage. `shadowLink` does the same for shadows.",
            explanation="Each light holds two collections. `lightLink` lists what it illuminates, `shadowLink` what casts a shadow under it. Their `includeRoot` is True: as long as nothing is written, they contain the whole stage. A prim is removed with `ExcludePath`, on the collection of the light.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="lights-fallback",
        level=2,
        source="practice",
        figure="lightPrims",
        code=FALLBACK,
        decoys=["1.0 1.0", "50000.0 50000.0", "1.0 50000.0", "0.0 1.0", "50000.0 0.0", "None 1.0", "None None"],
        truths=[
            'sun.GetExposureAttr().Get() == 0',
            'sun.GetPrim().HasAPI(UsdLux.LightAPI)',
            'not car.HasAPI(UsdLux.LightAPI)',
            'not sun.GetIntensityAttr().HasAuthoredValue()',
        ],
        falsehoods=[
            'sun.GetExposureAttr().Get() == 1',
            'car.HasAPI(UsdLux.LightAPI)',
            'not sun.GetPrim().HasAPI(UsdLux.LightAPI)',
            'sun.GetIntensityAttr().HasAuthoredValue()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi les deux lampes n'ont-elles pas la même intensité alors que rien n'est écrit ?",
                "Le fallback de intensity dépend du type de lampe.",
                [
                    "Define écrit une intensité selon le path.",
                    "Une DistantLight lit son intensité dans le prim rangé juste avant elle.",
                    "La première lampe définie reçoit la plus grande intensité.",
                    "Le Scope Lights donne une intensité à chacun de ses enfants.",
                    "Une SphereLight divise son intensité par le nombre de lampes du stage.",
                ],
            ),
            card="Sans valeur écrite, `Get()` rend le fallback du schéma. Celui de `inputs:intensity` est 1, sauf pour une DistantLight : 50000.",
            explanation="Rien n'est écrit sur les deux lampes : `Get()` rend le fallback du schéma. `LightAPI` donne 1 à `inputs:intensity`. Le type DistantLight lui donne un autre fallback, 50000, pour approcher le soleil.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why do the two lights not have the same intensity when nothing is written?",
                "The fallback of intensity depends on the light type.",
                [
                    "Define writes an intensity based on the path.",
                    "A DistantLight reads its intensity in the prim stored just before it.",
                    "The first light defined receives the largest intensity.",
                    "The Lights Scope gives an intensity to each of its children.",
                    "A SphereLight divides its intensity by the number of lights of the stage.",
                ],
            ),
            card="With no written value, `Get()` returns the fallback of the schema. The one of `inputs:intensity` is 1, except for a DistantLight: 50000.",
            explanation="Nothing is written on the two lights: `Get()` returns the fallback of the schema. `LightAPI` gives 1 to `inputs:intensity`. The DistantLight type gives it another fallback, 50000, to approximate sunlight.",
        ),
    ),
    api_question(
        id="lights-exposure",
        level=2,
        source="practice",
        figure="lightInputs",
        code=EXPOSURE,
        decoys=["6.0", "5.0", "9.0", "10.0", "16.0", "24.0", "36.0"],
        truths=[
            'lamp.GetColorAttr().Get() == (1, 1, 1)',
            'lamp.GetIntensityAttr().HasAuthoredValue()',
            'lamp.GetPrim().HasAttribute("inputs:exposure")',
            'lamp.GetExposureAttr().GetName() == "inputs:exposure"',
        ],
        falsehoods=[
            'lamp.GetColorAttr().Get() == (0, 0, 0)',
            'lamp.GetColorAttr().HasAuthoredValue()',
            'lamp.GetPrim().HasAttribute("exposure")',
            'lamp.GetExposureAttr().GetName() == "exposure"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi une exposition de 2 multiplie-t-elle l'intensité par 4 ?",
                "Le réglage exposure compte en stops et chaque stop double la lumière.",
                [
                    "Le réglage exposure s'ajoute deux fois à intensity.",
                    "Le réglage exposure est multiplié par le rayon de la lampe puis par son intensité.",
                    "Une SphereLight double chacun de ses réglages.",
                    "Le réglage exposure compte le nombre de lampes du stage.",
                    "Le fallback de exposure vaut 4 quand intensity est écrit.",
                ],
            ),
            card="La lumière d'une lampe est proportionnelle à `intensity` × 2 puissance `exposure`.",
            explanation="`inputs:intensity` vaut 3, `inputs:exposure` vaut 2. L'exposition compte en stops : chaque stop double la lumière, deux stops la multiplient par 4. 3 × 4 = 12.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does an exposure of 2 multiply the intensity by 4?",
                "The exposure setting counts in stops and each stop doubles the light.",
                [
                    "The exposure setting is added twice to intensity.",
                    "The exposure setting is multiplied by the radius of the light then by its intensity.",
                    "A SphereLight doubles each of its settings.",
                    "The exposure setting counts the number of lights of the stage.",
                    "The fallback of exposure is 4 when intensity is written.",
                ],
            ),
            card="The light of a light is proportional to `intensity` × 2 to the power `exposure`.",
            explanation="`inputs:intensity` is 3, `inputs:exposure` is 2. Exposure counts in stops: each stop doubles the light, two stops multiply it by 4. 3 × 4 = 12.",
        ),
    ),
    api_question(
        id="lights-exclude",
        level=2,
        source="practice",
        figure="lightLinks",
        code=EXCLUDE,
        decoys=["True True True", "False True True", "True False True", "False False False", "True True False", "False True False", "True False False"],
        truths=[
            'light_link.GetName() == "lightLink"',
            'light_link.GetIncludeRootAttr().Get() == True',
            'len(light_link.GetExcludesRel().GetTargets()) == 1',
            'len(light_link.GetIncludesRel().GetTargets()) == 0',
        ],
        falsehoods=[
            'light_link.GetName() == "shadowLink"',
            'light_link.GetIncludeRootAttr().Get() == False',
            'len(light_link.GetExcludesRel().GetTargets()) == 2',
            'len(light_link.GetIncludesRel().GetTargets()) == 1',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Line` n'est-il plus éclairé alors que seul `Road` est exclu ?",
                "Exclure un prim exclut aussi ses descendants.",
                [
                    "ExcludePath retire chaque Cube du stage.",
                    "Line a le même type que Road et suit son exclusion.",
                    "Un prim sans material n'est éclairé par aucune lampe.",
                    "ExcludePath écrit le path de Line dans la relationship.",
                    "Une DistantLight n'éclaire que les prims rangés à la racine.",
                ],
            ),
            card="`ExcludePath(path)` retire un prim de ce que la lampe éclaire, avec ses descendants. Le reste du stage reste éclairé.",
            explanation="La collection `lightLink` de Sun contient tout le stage : son `includeRoot` vaut True. `ExcludePath(\"/City/Road\")` range Road dans `excludes` : Road n'est plus membre, ni son enfant Line. Car n'est pas sous Road : il reste éclairé.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `Line` no longer lit when only `Road` is excluded?",
                "Excluding a prim also excludes its descendants.",
                [
                    "ExcludePath removes each Cube of the stage.",
                    "Line has the same type as Road and follows its exclusion.",
                    "A prim with no material is lit by no light.",
                    "ExcludePath writes the path of Line in the relationship.",
                    "A DistantLight only lights the prims stored at the root.",
                ],
            ),
            card="`ExcludePath(path)` removes a prim from what the light illuminates, with its descendants. The rest of the stage stays lit.",
            explanation="The `lightLink` collection of Sun contains the whole stage: its `includeRoot` is True. `ExcludePath(\"/City/Road\")` stores Road in `excludes`: Road is no longer a member, nor is its child Line. Car is not under Road: it stays lit.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="lights-include-sans-effet",
        level=3,
        source="code",
        figure="lightLinks",
        code=INCLUDE.replace("  # True", ""),
        checks=['query.IsPathIncluded("/City/Road")', 'len(light_link.GetIncludesRel().GetTargets()) == 0', 'light_link.GetIncludeRootAttr().Get() == True'],
        explanation_code=INCLUDE,
        fr=statements(
            context="Le script veut que Lamp n'éclaire que Car. Road reste pourtant éclairé.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi Road reste éclairé. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "La collection contient déjà tout le stage.",
                "L'appel à IncludePath n'écrit rien dans le layer.",
                "Car était déjà membre de la collection avant l'appel.",
                "Passer includeRoot à False avant l'appel corrige le script.",
            ],
            falsehoods=[
                "La collection est vide avant l'appel.",
                "L'appel à IncludePath retire Road de la collection.",
                "Car doit porter LightAPI pour être éclairé par Lamp.",
                "Un appel à IncludePath sur Road corrige le script.",
                "La collection lightLink ne se change que sur une DistantLight.",
                "Le script doit écrire le light linking sur Car et non sur la lampe.",
            ],
            card="Une lampe éclaire tout par défaut : inclure un prim n'en retire aucun autre. Pour n'éclairer qu'un prim, passer `includeRoot` à False, puis l'inclure.",
            explanation="L'`includeRoot` de `lightLink` vaut True : la collection contient déjà tout le stage, Car compris. `IncludePath(\"/City/Car\")` n'a rien à ajouter et n'écrit rien. Pour que Lamp n'éclaire que Car : `light_link.GetIncludeRootAttr().Set(False)`, puis `IncludePath`.",
        ),
        en=statements(
            context="The script wants Lamp to light Car only. Yet Road stays lit.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why Road stays lit. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The collection already contains the whole stage.",
                "The call to IncludePath writes nothing in the layer.",
                "Car was already a member of the collection before the call.",
                "Setting includeRoot to False before the call fixes the script.",
            ],
            falsehoods=[
                "The collection is empty before the call.",
                "The call to IncludePath removes Road from the collection.",
                "Car has to hold LightAPI itself to be lit by Lamp.",
                "A call to IncludePath on Road would fix the script.",
                "The lightLink collection can only be changed on a DistantLight.",
                "The script has to write the light linking on Car and not on the light.",
            ],
            card="A light illuminates everything by default: including a prim removes no other. To light one prim only, set `includeRoot` to False, then include it.",
            explanation="The `includeRoot` of `lightLink` is True: the collection already contains the whole stage, Car included. `IncludePath(\"/City/Car\")` has nothing to add and writes nothing. For Lamp to light Car only: `light_link.GetIncludeRootAttr().Set(False)`, then `IncludePath`.",
        ),
    ),
    question(
        id="lights-deux-lampes",
        level=3,
        source="practice",
        figure="lightLinks",
        code=DEUX_LAMPES.replace("  # True", ""),
        checks=['query.IsPathIncluded("/City/Road")', 'not light_link.ComputeMembershipQuery().IsPathIncluded("/City/Road")', 'len(other.GetExcludesRel().GetTargets()) == 0'],
        explanation_code=DEUX_LAMPES,
        fr=statements(
            context="Le script retire Road de ce que Sun éclaire. Road reste pourtant éclairé par Lamp.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi Lamp éclaire encore Road. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Chaque lampe porte sa propre collection.",
                "Le script n'écrit rien sur la lampe Lamp.",
                "La collection de Lamp contient encore tout le stage.",
                "Un appel à ExcludePath sur la collection de Lamp corrige le script.",
            ],
            falsehoods=[
                "Les deux lampes partagent une collection.",
                "Le script écrit une exclusion sur Lamp.",
                "La collection de Sun contient encore le prim Road.",
                "Une exclusion vaut pour chaque lampe du même Scope.",
                "Un appel à ExcludePath sur le prim Road lui-même corrige le script.",
                "La collection de Lamp est vide tant que le script ne lui inclut pas un prim.",
            ],
            card="Le light linking s'écrit lampe par lampe : chacune porte sa collection `lightLink`.",
            explanation="`ExcludePath` est appelé sur la collection `lightLink` de Sun : `collection:lightLink:excludes` est écrit sur Sun, et seulement là. Lamp porte sa propre collection, où rien n'est écrit : elle contient tout le stage, Road compris. Pour que Road ne reçoive plus aucune lumière, il faut l'exclure aussi de la collection de Lamp.",
        ),
        en=statements(
            context="The script removes Road from what Sun lights. Yet Road stays lit by Lamp.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why Lamp still lights Road. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Each light holds its own collection.",
                "The script writes nothing on the Lamp light.",
                "The collection of Lamp still contains the whole stage.",
                "A call to ExcludePath on the collection of Lamp fixes the script.",
            ],
            falsehoods=[
                "The two lights share one collection.",
                "The script writes an exclusion on Lamp.",
                "The collection of Sun still contains the Road prim.",
                "An exclusion holds for each light of the same Scope.",
                "A call to ExcludePath on the Road prim itself would fix the script.",
                "The collection of Lamp is empty as long as the script includes no prim in it.",
            ],
            card="Light linking is written light by light: each one holds its `lightLink` collection.",
            explanation="`ExcludePath` is called on the `lightLink` collection of Sun: `collection:lightLink:excludes` is written on Sun, and only there. Lamp holds its own collection, where nothing is written: it contains the whole stage, Road included. For Road to receive no light at all, it has to be excluded from the collection of Lamp as well.",
        ),
    ),
]
