"""Quiz de la leçon 7, « Un layer, des opinions ».

Niveau 1 : reconnaître un layer, une opinion, le prim spec et le prim du stage.
Niveau 2 : prédire ce qu'affiche un script (attributs d'un prim spec, source d'une valeur, écriture par Sdf).
Niveau 3 : diagnostiquer une valeur absente du fichier, un attribut absent du prim spec.
"""

from quiz.model import API, api_question, question, statements

LESSON = "layer"

SPEC = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
balle = stage.DefinePrim("/Ball", "Sphere")
balle.GetAttribute("radius").Set(2.0)
spec = stage.GetRootLayer().GetPrimAtPath("/Ball")
print(sorted(spec.attributes.keys()))
"""

SOURCE = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
caisse = stage.DefinePrim("/Crate", "Cube")
taille = caisse.GetAttribute("size")
avant = taille.GetResolveInfo().GetSource()
taille.Set(2.0)
apres = taille.GetResolveInfo().GetSource()
print(avant == apres, taille.Get())
"""

PAR_SDF = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
caisse = stage.DefinePrim("/Crate", "Cube")
caisse.GetAttribute("size").Set(3.0)
spec = stage.GetRootLayer().GetPrimAtPath("/Crate")
spec.attributes["size"].default = 5.0
print(caisse.GetAttribute("size").Get())
"""

ABSENT_DU_TEXTE = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
balle = stage.DefinePrim("/Ball", "Sphere")
texte = stage.GetRootLayer().ExportToString()
print("radius" in texte)  # False
"""

ABSENT_DU_SPEC = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
balle = stage.DefinePrim("/Ball", "Sphere")
spec = stage.GetRootLayer().GetPrimAtPath("/Ball")
print("radius" in spec.attributes, balle.HasAttribute("radius"))  # False True
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="layer-fichier",
        level=1,
        source="concept",
        figure="layerAndStage",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les layers est vraie ?", "Une seule de ces phrases décrit correctement un layer. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les layers est fausse ?",
            truths=[
                "Un layer est un fichier de scène et son contenu.",
                "Le root layer est le layer que le stage a ouvert.",
                "Le stage lit la scène à partir de son root layer.",
                "Un layer porte les opinions que quelqu'un y a écrites.",
            ],
            falsehoods=[
                "Un layer est un prim placé sous le root.",
                "Le stage recopie le layer puis cesse de le lire.",
                "Un layer est une copie du stage gardée en mémoire.",
                "Un layer porte les fallbacks des schémas de ses prims.",
                "Le root layer est le premier prim défini dans le stage.",
                "Le root layer est créé par le stage au moment de l'enregistrement.",
                "Un layer garde la trace des valeurs que le stage a lues dans les schémas.",
            ],
            card="Un {{ciel:layer}} est un fichier de scène et ce qu'il contient. Le {{turquoise:stage}} ouvre un layer, son root layer, et lit la scène à partir de lui.",
            explanation="Un {{ciel:layer}} est un fichier de scène et son contenu : les opinions que quelqu'un y a écrites. `Usd.Stage.Open(\"shot.usda\")` ouvre ce layer, qui devient le root layer du {{turquoise:stage}}. Le layer n'est ni un {{or:prim}} ni une copie du stage, et il ne contient pas les fallbacks des schémas.",
        ),
        en=statements(
            prompts=["Which of these statements about layers is true?", "Only one of these sentences describes a layer correctly. Which one?"],
            reverse="Which of these statements about layers is false?",
            truths=[
                "A layer is a scene file and its content.",
                "The root layer is the layer the stage opened.",
                "A layer holds the opinions someone wrote in it.",
                "The stage reads the scene starting from its root layer.",
            ],
            falsehoods=[
                "A layer is a prim placed under the root.",
                "A layer is a copy of the stage kept in memory.",
                "The stage copies the layer then stops reading it.",
                "The root layer is the first prim defined in the stage.",
                "A layer holds the fallbacks of the schemas of its prims.",
                "The root layer is created by the stage at the time of saving.",
                "A layer keeps track of the values the stage read from the schemas.",
            ],
            card="A {{ciel:layer}} is a scene file and what it contains. The {{turquoise:stage}} opens one layer, its root layer, and reads the scene starting from it.",
            explanation="A {{ciel:layer}} is a scene file and its content: the opinions someone wrote in it. `Usd.Stage.Open(\"shot.usda\")` opens that layer, which becomes the root layer of the {{turquoise:stage}}. The layer is neither a {{or:prim}} nor a copy of the stage, and it does not contain the fallbacks of the schemas.",
        ),
    ),
    question(
        id="layer-opinions",
        level=1,
        source="concept",
        figure="opinions",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les opinions est vraie ?", "Une seule de ces phrases décrit correctement une opinion. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les opinions est fausse ?",
            truths=[
                "Une opinion est ce qu'un layer écrit sur un prim.",
                "La ligne `double size = 2` est une opinion du layer.",
                "Le type d'un prim écrit dans le fichier est une opinion.",
                "Un attribut sans ligne dans le fichier n'a pas d'opinion dans ce layer.",
            ],
            falsehoods=[
                "Une opinion est un fallback de schéma.",
                "Le fallback d'un schéma est une opinion du root layer.",
                "Une opinion disparaît du layer dès que le stage l'a lue.",
                "Une opinion est une valeur que le schéma impose au layer.",
                "Le layer écrit une opinion pour chaque attribut du schéma.",
                "Un attribut sans ligne dans le fichier garde une opinion vide dans le layer.",
                "La ligne `double size = 2` est un commentaire que le stage ignore à la lecture.",
            ],
            card="Un {{ciel:layer}} ne contient que des opinions : ce que quelqu'un a écrit. Un fallback de {{violet:schéma}} n'est pas une opinion.",
            explanation="Une opinion est ce qu'un {{ciel:layer}} écrit : qu'un {{or:prim}} existe, son {{violet:type}}, la {{rose:valeur}} d'un {{orange:attribut}}. `double size = 2` en est une. Le layer n'écrit rien pour les attributs que personne n'a touchés : leur valeur vient du fallback du schéma, qui n'est pas une opinion et ne figure pas dans le fichier.",
        ),
        en=statements(
            prompts=["Which of these statements about opinions is true?", "Only one of these sentences describes an opinion correctly. Which one?"],
            reverse="Which of these statements about opinions is false?",
            truths=[
                "An opinion is what a layer writes about a prim.",
                "The line `double size = 2` is an opinion of the layer.",
                "The type of a prim written in the file is an opinion.",
                "An attribute with no line in the file has no opinion in this layer.",
            ],
            falsehoods=[
                "An opinion is a fallback of the schema.",
                "An opinion is a value the schema imposes on the layer.",
                "The fallback of a schema is an opinion of the root layer.",
                "The layer writes an opinion for each attribute of the schema.",
                "An opinion vanishes from the layer once the stage has read it.",
                "An attribute with no line in the file keeps an empty opinion in the layer.",
                "The line `double size = 2` is a comment that the stage ignores when reading.",
            ],
            card="A {{ciel:layer}} contains nothing but opinions: what someone wrote. A {{violet:schema}} fallback is not an opinion.",
            explanation="An opinion is what a {{ciel:layer}} writes: that a {{or:prim}} exists, its {{violet:type}}, the {{rose:value}} of an {{orange:attribute}}. `double size = 2` is one. The layer writes nothing for the attributes nobody touched: their value comes from the fallback of the schema, which is not an opinion and is not in the file.",
        ),
    ),
    question(
        id="layer-usd-sdf",
        level=1,
        source="concept",
        figure="usdAndSdf",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le prim spec est vraie ?", "Une seule de ces phrases distingue correctement le prim spec du prim du stage. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le prim spec est fausse ?",
            truths=[
                "Le module Sdf lit un layer sans schéma ni fallback.",
                "Le prim du stage ajoute les attributs de son schéma.",
                "Un prim spec porte ce qu'un layer écrit pour un prim.",
                "Le prim spec et le prim du stage partagent le même path.",
            ],
            falsehoods=[
                "Un prim spec est une copie du prim du stage.",
                "Le module Usd lit un layer sans passer par un stage.",
                "Un prim spec porte les fallbacks du schéma de son prim.",
                "Le prim spec liste autant d'attributs que le prim du stage.",
                "Le prim du stage ignore les attributs écrits dans le layer.",
                "Le module Sdf complète un layer avec les fallbacks des schémas.",
                "Le prim spec d'un prim se lit sur le stage et non sur le layer.",
            ],
            card="`Usd` lit la scène : le {{or:prim}} du stage répond avec son schéma. `Sdf` lit un {{ciel:layer}} : le prim spec ne porte que ce que ce layer écrit.",
            explanation="`layer.GetPrimAtPath(path)` rend un prim spec : le specifier, le {{violet:type}} et les {{orange:attributs}} que ce {{ciel:layer}} écrit pour le prim, sans rien ajouter. `stage.GetPrimAtPath(path)`, avec le même path, rend le {{or:prim}} du stage, qui ajoute les attributs de son schéma et leurs fallbacks. `Sdf` est le module des layers, `Usd` celui du stage.",
        ),
        en=statements(
            prompts=["Which of these statements about the prim spec is true?", "Only one of these sentences tells the prim spec from the prim of the stage correctly. Which one?"],
            reverse="Which of these statements about the prim spec is false?",
            truths=[
                "A prim spec holds what a layer writes for a prim.",
                "The prim of the stage adds the attributes of its schema.",
                "The Sdf module reads a layer with no schema and no fallback.",
                "The prim spec and the prim of the stage share the same path.",
            ],
            falsehoods=[
                "A prim spec is a copy of the prim of the stage.",
                "A prim spec holds the fallbacks of the schema of its prim.",
                "The Usd module reads a layer without going through a stage.",
                "The prim spec lists as many attributes as the prim of the stage.",
                "The prim of the stage ignores the attributes written in the layer.",
                "The prim spec of a prim is read on the stage and not on the layer.",
                "The Sdf module completes a layer with the fallbacks of the schemas.",
            ],
            card="`Usd` reads the scene: the {{or:prim}} of the stage answers with its schema. `Sdf` reads a {{ciel:layer}}: the prim spec only holds what this layer writes.",
            explanation="`layer.GetPrimAtPath(path)` returns a prim spec: the specifier, the {{violet:type}} and the {{orange:attributes}} this {{ciel:layer}} writes for the prim, with nothing added. `stage.GetPrimAtPath(path)`, with the same path, returns the {{or:prim}} of the stage, which adds the attributes of its schema and their fallbacks. `Sdf` is the module of layers, `Usd` that of the stage.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="layer-attributs-du-spec",
        level=2,
        source="practice",
        figure="usdAndSdf",
        code=SPEC,
        decoys=["['Ball']", "['Sphere']", "['extent']", "['purpose']", "['radius', 2.0]", "['double']", "['visibility']"],
        truths=[
            'spec.typeName == "Sphere"',
            'spec.attributes["radius"].default == 2.0',
            'balle.GetAttribute("visibility").Get() == "inherited"',
            'len(balle.GetAttributes()) > len(spec.attributes)',
        ],
        falsehoods=[
            'spec.name == "Sphere"',
            'spec.attributes["radius"].default == 1.0',
            '"visibility" in spec.attributes',
            'len(balle.GetAttributes()) == len(spec.attributes)',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `visibility` n'est-il pas dans la liste ?",
                "Le layer n'écrit pas de ligne pour cet attribut.",
                [
                    "Une Sphere n'a pas d'attribut visibility.",
                    "Le spec range visibility dans ses métadonnées.",
                    "La liste triée est coupée après son premier nom.",
                    "Un prim spec ne liste que ses attributs de type double.",
                    "Le stage en mémoire n'a pas de root layer.",
                ],
            ),
            card="Un prim spec ne liste que les {{orange:attributs}} que son {{ciel:layer}} écrit. Ceux du schéma n'y sont pas tant que personne n'a écrit de {{rose:valeur}}.",
            explanation="`Set(2.0)` a écrit une opinion : la ligne `double radius = 2` du {{ciel:layer}}. Le prim spec de `Ball` porte donc un seul {{orange:attribut}}, `radius`. `visibility`, `extent` ou `purpose` existent sur le {{or:prim}} du stage, apportés par le schéma Sphere, mais le layer n'en écrit rien.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `visibility` not in the list?",
                "The layer writes no line for this attribute.",
                [
                    "A Sphere has no visibility attribute.",
                    "The spec stores visibility in its metadata.",
                    "The sorted list is cut after its first name.",
                    "A prim spec lists its attributes of type double and no others.",
                    "The stage in memory has no root layer.",
                ],
            ),
            card="A prim spec only lists the {{orange:attributes}} its {{ciel:layer}} writes. Those of the schema are not there as long as nobody wrote a {{rose:value}}.",
            explanation="`Set(2.0)` wrote an opinion: the line `double radius = 2` of the {{ciel:layer}}. So the prim spec of `Ball` holds a single {{orange:attribute}}, `radius`. `visibility`, `extent` or `purpose` exist on the {{or:prim}} of the stage, brought by the Sphere schema, but the layer writes nothing about them.",
        ),
    ),
    api_question(
        id="layer-source",
        level=2,
        source="practice",
        figure="opinionThenFallback",
        code=SOURCE,
        decoys=["True 2.0", "False 1.0", "True 1.0", "False None", "True None", "False 4.0", "True 4.0"],
        truths=[
            'avant == Usd.ResolveInfoSourceFallback',
            'apres == Usd.ResolveInfoSourceDefault',
            'taille.HasAuthoredValue() == True',
            'taille.GetNumTimeSamples() == 0',
        ],
        falsehoods=[
            'avant == Usd.ResolveInfoSourceDefault',
            'apres == Usd.ResolveInfoSourceFallback',
            'taille.HasAuthoredValue() == False',
            'taille.GetNumTimeSamples() == 1',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi la source change-t-elle alors que la valeur reste `2.0` ?",
                "Le Set a écrit une opinion dans le root layer.",
                [
                    "Le Set a changé le fallback du schéma Cube.",
                    "Une valeur égale au fallback n'est pas écrite.",
                    "La source change à chaque lecture de la valeur.",
                    "GetResolveInfo compare la valeur au fallback.",
                    "Le stage en mémoire ignore ses opinions.",
                ],
            ),
            card="Écrire une {{rose:valeur}} égale au fallback écrit quand même une opinion : la valeur lue est la même, sa source ne l'est plus.",
            explanation="Avant le `Set`, le {{ciel:layer}} ne dit rien de `size` : la {{rose:valeur}} `2.0` est le fallback du schéma Cube. `Set(2.0)` écrit la ligne `double size = 2` : la valeur lue est toujours `2.0`, mais elle vient maintenant d'une opinion du layer (`Usd.ResolveInfoSourceDefault`). Les deux sources diffèrent, donc la comparaison rend `False`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the source change when the value stays `2.0`?",
                "The Set wrote an opinion in the root layer.",
                [
                    "The Set changed the fallback of the Cube schema.",
                    "A value equal to the fallback is not written.",
                    "The source changes each time the value is read.",
                    "GetResolveInfo compares the value to the fallback.",
                    "The stage in memory ignores its opinions.",
                ],
            ),
            card="Writing a {{rose:value}} equal to the fallback still writes an opinion: the value read is the same, its source is not.",
            explanation="Before the `Set`, the {{ciel:layer}} says nothing about `size`: the {{rose:value}} `2.0` is the fallback of the Cube schema. `Set(2.0)` writes the line `double size = 2`: the value read is still `2.0`, but it now comes from an opinion of the layer (`Usd.ResolveInfoSourceDefault`). The two sources differ, so the comparison returns `False`.",
        ),
    ),
    api_question(
        id="layer-ecrit-par-sdf",
        level=2,
        source="code",
        figure="usdAndSdf",
        code=PAR_SDF,
        numeric=True,
        decoys=["3.0", "2.0", "1.0", "4.0", "8.0", "6.0", "15.0"],
        truths=[
            'spec.typeName == "Cube"',
            'len(spec.attributes) == 1',
            'spec.attributes["size"].default == 5.0',
            'caisse.GetAttribute("size").HasAuthoredValue() == True',
        ],
        falsehoods=[
            'spec.typeName == "Crate"',
            'len(spec.attributes) == 2',
            'spec.attributes["size"].default == 3.0',
            'caisse.GetAttribute("size").HasAuthoredValue() == False',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi le prim du stage rend-il la valeur écrite par `Sdf` ?",
                "Le stage lit ses valeurs dans le layer.",
                [
                    "Sdf écrit dans le schéma du prim.",
                    "Le stage garde une copie des valeurs à l'ouverture.",
                    "La dernière valeur écrite par Usd reste la plus forte.",
                    "Le prim spec appartient au stage et non au layer.",
                    "Un Set de Usd est annulé par la lecture suivante.",
                ],
            ),
            card="`Usd` et `Sdf` écrivent au même endroit : le {{ciel:layer}}. Le {{turquoise:stage}} lit ses {{rose:valeurs}} dans le layer, quel que soit le module qui les a écrites.",
            explanation="`Set(3.0)` écrit `double size = 3` dans le {{ciel:layer}}. `spec.attributes[\"size\"].default = 5.0` remplace cette {{rose:valeur}} directement dans le layer, par `Sdf`. Le {{turquoise:stage}} ne garde pas de copie : il lit le layer, et rend donc `5.0`. Les deux modules écrivent les mêmes opinions au même endroit.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does the prim of the stage return the value written by `Sdf`?",
                "The stage reads its values from the layer.",
                [
                    "Sdf writes in the schema of the prim.",
                    "The stage keeps a copy of the values on opening.",
                    "The last value written by Usd stays the strongest.",
                    "The prim spec belongs to the stage and not to the layer.",
                    "A Set by Usd is undone by the next read.",
                ],
            ),
            card="`Usd` and `Sdf` write in the same place: the {{ciel:layer}}. The {{turquoise:stage}} reads its {{rose:values}} from the layer, whichever module wrote them.",
            explanation="`Set(3.0)` writes `double size = 3` in the {{ciel:layer}}. `spec.attributes[\"size\"].default = 5.0` replaces that {{rose:value}} directly in the layer, through `Sdf`. The {{turquoise:stage}} keeps no copy: it reads the layer, so it returns `5.0`. Both modules write the same opinions in the same place.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="layer-absent-du-fichier",
        level=3,
        source="practice",
        figure="opinionThenFallback",
        code=ABSENT_DU_TEXTE.replace("  # False", ""),
        checks=['"radius" not in texte', 'balle.GetAttribute("radius").Get() == 1.0', 'not balle.GetAttribute("radius").HasAuthoredValue()'],
        explanation_code=ABSENT_DU_TEXTE,
        fr=statements(
            context="Le graphiste ouvre le fichier dans un éditeur de texte pour changer le rayon de `Ball`. Il ne trouve aucune ligne `radius`, alors que `Ball` a bien un rayon dans la vue 3D.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi le fichier n'a pas de ligne `radius`. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le layer n'a pas d'opinion sur le rayon de Ball.",
                "Le rayon de Ball vient du fallback que porte le schéma Sphere.",
                "Le texte du layer montre ce que quelqu'un a écrit et rien d'autre.",
                "Un `Set` sur `radius` ajouterait la ligne au fichier.",
            ],
            falsehoods=[
                "Le rayon de Ball vient d'une métadonnée.",
                "La ligne `radius` est cachée car elle vaut son fallback.",
                "Le fichier est abîmé et doit être exporté de nouveau.",
                "Un `Set` sur `radius` changerait le fallback du schéma Sphere.",
                "Le texte du layer liste les attributs du schéma sans écrire leur valeur.",
                "ExportToString rend les prims du layer et laisse de côté leurs attributs.",
            ],
            card="Le texte d'un {{ciel:layer}} ne montre que ses opinions. Une {{rose:valeur}} qui vient du fallback du schéma n'a pas de ligne dans le fichier.",
            explanation="Personne n'a écrit le rayon de `Ball` : le {{ciel:layer}} n'a pas d'opinion, donc pas de ligne `radius`. La vue 3D dessine quand même la sphère, avec le fallback du schéma Sphere. Pour changer le rayon, il suffit d'ajouter l'opinion : `balle.GetAttribute(\"radius\").Set(2.0)`, ou la ligne `double radius = 2` dans le fichier.",
        ),
        en=statements(
            context="The artist opens the file in a text editor to change the radius of `Ball`. They find no `radius` line, although `Ball` does have a radius in the 3D view.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the file has no `radius` line. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The layer has no opinion about the radius of Ball.",
                "The radius of Ball comes from the fallback of the Sphere schema.",
                "The text of the layer shows what was written and nothing else.",
                "A `Set` on `radius` would add the line to the file.",
            ],
            falsehoods=[
                "The radius of Ball comes from layer metadata.",
                "The `radius` line is hidden because it equals its fallback.",
                "The file is damaged and has to be exported again.",
                "A `Set` on `radius` would change the fallback of the Sphere schema.",
                "The text of the layer lists the attributes of the schema without their value.",
                "ExportToString returns the prims of the layer and skips their attributes.",
            ],
            card="The text of a {{ciel:layer}} shows nothing but its opinions. A {{rose:value}} that comes from the fallback of the schema has no line in the file.",
            explanation="Nobody wrote the radius of `Ball`: the {{ciel:layer}} has no opinion, so no `radius` line. The 3D view still draws the sphere, with the fallback of the Sphere schema. To change the radius, add the opinion: `balle.GetAttribute(\"radius\").Set(2.0)`, or the line `double radius = 2` in the file.",
        ),
    ),
    question(
        id="layer-absent-du-spec",
        level=3,
        source="practice",
        figure="usdAndSdf",
        code=ABSENT_DU_SPEC.replace("  # False True", ""),
        checks=['"radius" not in spec.attributes', 'balle.HasAttribute("radius")', 'spec.typeName == "Sphere"'],
        explanation_code=ABSENT_DU_SPEC,
        fr=statements(
            context="Le graphiste demande le rayon au prim spec de `Ball` : le spec ne connaît pas `radius`. Le prim du stage, lui, le connaît.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi le prim spec ne connaît pas `radius`. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le prim du stage tient `radius` de son schéma.",
                "Le stage et le layer répondent pour le même path.",
                "Le prim spec porte les attributs écrits dans le layer.",
                "Un `Set` sur `radius` le ferait apparaître dans le prim spec de Ball.",
            ],
            falsehoods=[
                "Le layer en mémoire perd ses prim specs.",
                "Le prim du stage tient `radius` d'un autre prim spec.",
                "Un prim spec ne peut pas porter d'attribut de type double.",
                "Le prim spec porte les attributs du schéma sous un autre nom.",
                "Le prim spec est en retard sur le stage et doit être rechargé à la main.",
                "Un `Set` sur `radius` l'écrirait dans le schéma et non dans le layer.",
            ],
            card="Le prim spec répond pour son {{ciel:layer}} : il ne connaît que les {{orange:attributs}} écrits. Le {{or:prim}} du stage ajoute ceux de son schéma.",
            explanation="`DefinePrim` a écrit une seule opinion : `def Sphere \"Ball\"`. Le prim spec porte donc un {{violet:type}} et aucun {{orange:attribut}}. Le {{or:prim}} du stage, lui, sait qu'une Sphere a un `radius` : son schéma l'apporte, avec un fallback. Après `balle.GetAttribute(\"radius\").Set(2.0)`, le prim spec le porterait aussi.",
        ),
        en=statements(
            context="The artist asks the prim spec of `Ball` for the radius: the spec does not know `radius`. The prim of the stage does.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the prim spec does not know `radius`. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The prim of the stage gets `radius` from its schema.",
                "The stage and the layer answer for the same path.",
                "The prim spec holds the attributes written in the layer.",
                "A `Set` on `radius` would make it appear in the prim spec of Ball.",
            ],
            falsehoods=[
                "The layer in memory loses its prim specs.",
                "The prim of the stage gets `radius` from another prim spec.",
                "A prim spec cannot hold an attribute of type double.",
                "The prim spec holds the attributes of the schema under another name.",
                "The prim spec is behind the stage and has to be reloaded by hand.",
                "A `Set` on `radius` would write it in the schema and not in the layer.",
            ],
            card="The prim spec answers for its {{ciel:layer}}: it only knows the {{orange:attributes}} written. The {{or:prim}} of the stage adds those of its schema.",
            explanation="`DefinePrim` wrote a single opinion: `def Sphere \"Ball\"`. So the prim spec holds a {{violet:type}} and no {{orange:attribute}}. The {{or:prim}} of the stage knows that a Sphere has a `radius`: its schema brings it, with a fallback. After `balle.GetAttribute(\"radius\").Set(2.0)`, the prim spec would hold it too.",
        ),
    ),
]
