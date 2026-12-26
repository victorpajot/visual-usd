"""Quiz de la leçon 2, « Attributs et types de valeurs ».

Niveau 1 : reconnaître un attribut, un type de valeur, un schéma, un fallback.
Niveau 2 : prédire ce qu'affiche un script (Get, Set, Clear, HasAuthoredValue, GetTypeName).
Niveau 3 : diagnostiquer une valeur absente ou un fichier plus court qu'attendu.
"""

from quiz.model import API, api_question, question, statements

LESSON = "attributes"

DEBUT = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
ball = stage.DefinePrim("/Ball", "Sphere")
"""

LIRE = DEBUT + """
radius = ball.GetAttribute("radius")
print(radius.Get(), radius.HasAuthoredValue())
"""

ECRIRE = DEBUT + """
radius = ball.GetAttribute("radius")
radius.Set(3)
print(radius.Get(), radius.HasAuthoredValue())
"""

EFFACER = DEBUT + """
radius = ball.GetAttribute("radius")
radius.Set(3)
radius.Clear()
print(radius.Get(), radius.HasAuthoredValue())
"""

TYPES = DEBUT + """
radius = ball.GetAttribute("radius")
visibility = ball.GetAttribute("visibility")
print(radius.GetTypeName(), visibility.GetTypeName())
"""

COMPTER = DEBUT + """
radius = ball.GetAttribute("radius")
visibility = ball.GetAttribute("visibility")
color = ball.GetAttribute("primvars:displayColor")
radius.Set(2)
radius.Set(3)
visibility.Set("invisible")
color.Set([(1, 0, 0)])
authored = [a for a in ball.GetAttributes() if a.HasAuthoredValue()]
print(len(authored))
"""

MAUVAIS_SCHEMA = """
from pxr import Usd

stage = Usd.Stage.CreateInMemory()
crate = stage.DefinePrim("/Crate", "Cube")
radius = crate.GetAttribute("radius")
size = crate.GetAttribute("size")
print(radius.Get(), size.Get())  # None 2.0
"""

FICHIER = DEBUT + """
ball.GetAttribute("radius").Set(3)
attributes = ball.GetAttributes()
authored = [a.GetName() for a in attributes if a.HasAuthoredValue()]
print(len(attributes), authored)  # 9 ['radius']
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="attributes-attribut",
        level=1,
        source="concept",
        figure="primAttributes",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur les {{orange:attributs}} est vraie ?", "Une seule de ces phrases décrit correctement un {{orange:attribut}}. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur les {{orange:attributs}} est fausse ?",
            truths=[
                "Un attribut d'un prim a un nom et une valeur.",
                "Le radius d'une Sphere est un attribut de ce prim.",
                "Un prim porte des attributs comme sa couleur d'affichage.",
                "Les attributs du prim sélectionné s'affichent dans usdview.",
            ],
            falsehoods=[
                "Un attribut est l'enfant d'un prim.",
                "Le radius d'une Sphere fait partie de son path.",
                "Un attribut est un prim placé sous un autre prim.",
                "Un attribut appartient au stage et non à un prim.",
                "Le nom d'un attribut change à chaque fois que sa valeur change.",
                "Les attributs d'un prim sont ses enfants dans l'arbre de usdview.",
            ],
            card="Un {{or:prim}} porte des {{orange:attributs}} : chacun a un nom et une {{rose:valeur}}.",
            explanation="Un {{orange:attribut}} appartient à un {{or:prim}} et a un nom et une {{rose:valeur}} : le `radius` d'une `Sphere`, sa couleur d'affichage, sa visibilité. Ce ne sont pas des prims : ils ne figurent pas dans l'arbre. usdview les affiche sous son arbre, une ligne par attribut, pour le prim sélectionné.",
        ),
        en=statements(
            prompts=["Which of these statements about {{orange:attributes}} is true?", "Only one of these sentences describes an {{orange:attribute}} correctly. Which one?"],
            reverse="Which of these statements about {{orange:attributes}} is false?",
            truths=[
                "An attribute of a prim has a name and a value.",
                "The radius of a Sphere is an attribute of that prim.",
                "A prim carries attributes such as its display colour.",
                "The attributes of the selected prim are shown in usdview.",
            ],
            falsehoods=[
                "An attribute is the child of a prim.",
                "The radius of a Sphere is a part of its own path.",
                "An attribute is a prim placed under another prim.",
                "An attribute belongs to the stage and not to a prim.",
                "The name of an attribute changes each time its value changes.",
                "The attributes of a prim are its children in the usdview tree.",
            ],
            card="A {{or:prim}} carries {{orange:attributes}}: each one has a name and a {{rose:value}}.",
            explanation="An {{orange:attribute}} belongs to a {{or:prim}} and has a name and a {{rose:value}}: the `radius` of a `Sphere`, its display colour, its visibility. They are not prims: they are not part of the tree. usdview shows them below its tree, one row per attribute, for the selected prim.",
        ),
    ),
    question(
        id="attributes-type-de-valeur",
        level=1,
        source="concept",
        figure="valueTypes",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le {{lime:type de valeur}} est vraie ?", "Une seule de ces phrases sur le {{lime:type de valeur}} d'un attribut est juste. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le {{lime:type de valeur}} est fausse ?",
            truths=[
                "Le type de valeur dit ce que l'attribut accepte.",
                "Le type de valeur `double` désigne un nombre.",
                "Le type de valeur `token` désigne un mot-clé.",
                "Suivi de `[]` un type de valeur désigne un tableau.",
                "Le type de valeur `color3f[]` désigne un tableau de couleurs.",
            ],
            falsehoods=[
                "Le type de valeur `token` désigne un nombre.",
                "Le type de valeur `double` désigne deux valeurs.",
                "Le type de valeur est le nom du schéma du prim.",
                "Les attributs d'un même prim partagent un type de valeur.",
                "Le type de valeur d'un attribut change à chaque `Set`.",
                "Suivi de `[]` un type de valeur désigne un attribut encore vide.",
                "Le type de valeur `color3f` désigne un tableau de trois couleurs.",
            ],
            card="Le {{lime:type de valeur}} dit ce que l'{{orange:attribut}} accepte : `double` un nombre, `token` un mot-clé, `color3f` une couleur ; `[]` un tableau.",
            explanation="Chaque {{orange:attribut}} a un {{lime:type de valeur}}, qui dit ce qu'il accepte : un nombre (`double`), un mot-clé (`token`), une couleur (`color3f`). Suivi de `[]`, il désigne un tableau de ces valeurs : `color3f[]` est un tableau de couleurs. Le type de valeur appartient à l'attribut et ne change pas quand on écrit une valeur.",
        ),
        en=statements(
            prompts=["Which of these statements about the {{lime:value type}} is true?", "Only one of these sentences about the {{lime:value type}} of an attribute is right. Which one?"],
            reverse="Which of these statements about the {{lime:value type}} is false?",
            truths=[
                "The value type says what the attribute accepts.",
                "The value type `double` stands for a number.",
                "The value type `token` stands for a keyword.",
                "Followed by `[]` a value type stands for an array.",
                "The value type `color3f[]` stands for an array of colours.",
            ],
            falsehoods=[
                "The value type `token` stands for a number.",
                "The value type `double` stands for two values.",
                "The value type is the name of the schema of the prim.",
                "The attributes of one prim share a single value type.",
                "The value type of an attribute changes with each `Set`.",
                "Followed by `[]` a value type stands for an empty attribute.",
                "The value type `color3f` stands for an array of three colours.",
            ],
            card="The {{lime:value type}} says what the {{orange:attribute}} accepts: `double` a number, `token` a keyword, `color3f` a colour; `[]` an array.",
            explanation="Every {{orange:attribute}} has a {{lime:value type}}, which says what it accepts: a number (`double`), a keyword (`token`), a colour (`color3f`). Followed by `[]`, it means an array of such values: `color3f[]` is an array of colours. The value type belongs to the attribute and does not change when a value is written.",
        ),
    ),
    question(
        id="attributes-fallback",
        level=1,
        source="concept",
        figure="schemaFallback",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le {{violet:schéma}} et le fallback est vraie ?", "Une seule de ces phrases sur le {{violet:schéma}} et le fallback est juste. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le {{violet:schéma}} et le fallback est fausse ?",
            truths=[
                "Le type du prim est le nom d'un schéma.",
                "Le schéma apporte les attributs du prim.",
                "Une valeur écrite dans le fichier passe avant le fallback.",
                "Le fallback est la valeur lue quand le fichier n'écrit rien.",
            ],
            falsehoods=[
                "Le fallback est écrit dans le fichier.",
                "Chaque prim choisit le fallback de ses attributs.",
                "Le type du prim est le nom de son premier attribut.",
                "Le fallback est la dernière valeur écrite par un Set.",
                "Le fallback passe avant la valeur écrite dans le fichier.",
                "Le schéma est le fichier qui contient les attributs du prim.",
                "Un attribut sans valeur écrite dans le fichier ne se lit pas.",
                "Le fallback remplace la valeur du fichier quand usdview l'affiche.",
            ],
            why=(
                "Pourquoi `Get` rend-il une valeur pour un attribut que le fichier n'écrit pas ?",
                "Le schéma du prim donne un fallback à cet attribut.",
                [
                    "Le logiciel garde la dernière valeur saisie.",
                    "Get écrit lui-même une valeur dans le fichier.",
                    "Le stage copie la valeur d'un prim du même type.",
                    "Le stage tire la valeur du parent de ce prim.",
                    "Le fichier écrit une valeur cachée pour chaque attribut.",
                    "La vue 3D de usdview calcule la valeur qu'elle affiche.",
                ],
            ),
            card="Le {{violet:schéma}} apporte les {{orange:attributs}} et leur fallback, lu tant que le {{ciel:fichier}} n'écrit rien.",
            explanation="Le {{violet:type}} du prim est le nom d'un {{violet:schéma}}. C'est le schéma qui apporte les {{orange:attributs}}, chacun avec une valeur de repli, le fallback. Tant que le {{ciel:fichier}} n'écrit rien pour un attribut, c'est le fallback qui est lu ; dès qu'il écrit une {{rose:valeur}}, elle passe avant.",
        ),
        en=statements(
            prompts=["Which of these statements about the {{violet:schema}} and the fallback is true?", "Only one of these sentences about the {{violet:schema}} and the fallback is right. Which one?"],
            reverse="Which of these statements about the {{violet:schema}} and the fallback is false?",
            truths=[
                "The type of the prim is the name of a schema.",
                "The schema brings the attributes of the prim.",
                "A value written in the file comes before the fallback.",
                "The fallback is the value read while the file writes nothing.",
            ],
            falsehoods=[
                "The fallback is written in the file.",
                "Each prim chooses the fallback of its attributes.",
                "The type of the prim is the name of its first attribute.",
                "The fallback is the last value written by a Set.",
                "The fallback comes before the value written in the file.",
                "The schema is the file that holds the attributes of the prim.",
                "An attribute with no value written in the file cannot be read.",
                "The fallback replaces the value of the file when usdview shows it.",
            ],
            why=(
                "Why does `Get` return a value for an attribute the file does not write?",
                "The schema of the prim gives this attribute a fallback.",
                [
                    "The software keeps the last value typed in.",
                    "Get writes a value into the file by itself.",
                    "The stage copies the value of a prim of the same type.",
                    "The stage takes the value from the parent of the prim.",
                    "The file writes a hidden value for each attribute.",
                    "The 3D view of usdview works out the value that it shows.",
                ],
            ),
            card="The {{violet:schema}} brings the {{orange:attributes}} and their fallback, read as long as the {{ciel:file}} writes nothing.",
            explanation="The {{violet:type}} of the prim is the name of a {{violet:schema}}. The schema is what brings the {{orange:attributes}}, each with a default value, the fallback. As long as the {{ciel:file}} writes nothing for an attribute, the fallback is what gets read; once it writes a {{rose:value}}, that value comes first.",
        ),
    ),
    question(
        id="attributes-api",
        level=1,
        source="code",
        figure="primAttributes",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur l'API Python est vraie ?", "Une seule de ces phrases associe le bon appel à ce qu'il fait. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur l'API Python est fausse ?",
            truths=[
                "La valeur d'un attribut se lit avec `attribute.Get()`.",
                "Le type de valeur se lit avec `attribute.GetTypeName()`.",
                "Un prim se demande au stage avec `stage.GetPrimAtPath(path)`.",
                "Une valeur s'écrit dans le fichier avec `attribute.Set(value)`.",
            ],
            falsehoods=[
                "Le fallback s'écrit avec `attribute.Clear()`.",
                "Le nom d'un attribut se lit avec `attribute.Get()`.",
                "La valeur d'un attribut se lit avec `attribute.Set()`.",
                "Le type de valeur se lit avec `attribute.HasAuthoredValue()`.",
                "Un prim se demande au stage avec `stage.GetAttribute(path)`.",
                "Les attributs d'un prim se listent avec `prim.GetTypeName()`.",
                "Une valeur s'écrit dans le fichier avec `attribute.Get(value)`.",
                "Le fallback d'un attribut se change avec `attribute.HasAuthoredValue()`.",
            ],
            card="`GetAttribute(name)` rend l'{{orange:attribut}} ; `Get()` lit sa {{rose:valeur}}, `Set(value)` l'écrit, `GetTypeName()` rend son {{lime:type de valeur}}.",
            explanation="`stage.GetPrimAtPath(path)` rend le {{or:prim}} placé à ce {{vert:path}}, et `prim.GetAttribute(name)` l'un de ses {{orange:attributs}}. `attribute.Get()` lit sa {{rose:valeur}}, `attribute.Set(value)` l'écrit dans le {{ciel:fichier}}, `attribute.GetTypeName()` rend son {{lime:type de valeur}}. `attribute.HasAuthoredValue()` dit si le fichier écrit une valeur, et `prim.GetAttributes()` rend tous les attributs du prim.",
        ),
        en=statements(
            prompts=["Which of these statements about the Python API is true?", "Only one of these sentences pairs a call with what it does. Which one?"],
            reverse="Which of these statements about the Python API is false?",
            truths=[
                "The value of an attribute is read with `attribute.Get()`.",
                "The value type is read with `attribute.GetTypeName()`.",
                "A prim is fetched from the stage with `stage.GetPrimAtPath(path)`.",
                "A value is written into the file with `attribute.Set(value)`.",
            ],
            falsehoods=[
                "The fallback is written with `attribute.Clear()`.",
                "The name of an attribute is read with `attribute.Get()`.",
                "The value of an attribute is read with `attribute.Set()`.",
                "The value type is read with `attribute.HasAuthoredValue()`.",
                "A prim is fetched from the stage with `stage.GetAttributes(path)`.",
                "The attributes of a prim are listed with `prim.GetTypeName()`.",
                "A value is written into the file with `attribute.Get(value)`.",
                "The fallback of an attribute is changed with `attribute.HasAuthoredValue()`.",
            ],
            card="`GetAttribute(name)` returns the {{orange:attribute}}; `Get()` reads its {{rose:value}}, `Set(value)` writes it, `GetTypeName()` returns its {{lime:value type}}.",
            explanation="`stage.GetPrimAtPath(path)` returns the {{or:prim}} found at that {{vert:path}}, and `prim.GetAttribute(name)` one of its {{orange:attributes}}. `attribute.Get()` reads its {{rose:value}}, `attribute.Set(value)` writes it into the {{ciel:file}}, `attribute.GetTypeName()` returns its {{lime:value type}}. `attribute.HasAuthoredValue()` says whether the file writes a value, and `prim.GetAttributes()` returns every attribute of the prim.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="attributes-lire",
        level=2,
        source="practice",
        figure="schemaFallback",
        code=LIRE,
        decoys=["None False", "1.0 True", "0.0 False", "2.0 False", "0.0 True", "None True"],
        truths=['radius.GetTypeName() == "double"', 'ball.GetTypeName() == "Sphere"', 'radius.HasAuthoredValue() == False', 'radius.GetName() == "radius"'],
        falsehoods=['radius.GetTypeName() == "float"', 'radius.HasAuthoredValue() == True', 'radius.GetName() == "Ball"', 'radius.GetTypeName() == "radius"'],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `HasAuthoredValue()` rend-il `False` ?",
                "Le fichier n'écrit pas de valeur pour radius.",
                [
                    "Le schéma Sphere n'a pas d'attribut radius.",
                    "Le rayon d'une Sphere ne s'écrit pas dans un fichier.",
                    "HasAuthoredValue compare la valeur au fallback.",
                    "Il faut d'abord appeler Get pour écrire la valeur.",
                    "Le prim Ball n'a pas de parent dans ce stage.",
                ],
            ),
            card="Sans valeur écrite dans le {{ciel:fichier}}, `Get()` rend le fallback du {{violet:schéma}} et `HasAuthoredValue()` rend `False`.",
            explanation="Le script ne fait aucun `Set` : le {{ciel:fichier}} n'écrit rien pour `radius`. `Get()` rend donc le fallback que le {{violet:schéma}} `Sphere` donne à cet {{orange:attribut}}, `1.0`. `HasAuthoredValue()` dit si la valeur lue vient du fichier : ici non, il rend `False`.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `HasAuthoredValue()` return `False`?",
                "The file does not write a value for radius.",
                [
                    "The Sphere schema has no radius attribute.",
                    "The radius of a Sphere cannot be written in a file.",
                    "HasAuthoredValue compares the value to the fallback.",
                    "Get has to be called first to write the value.",
                    "The prim Ball has no parent on this stage.",
                ],
            ),
            card="With no value written in the {{ciel:file}}, `Get()` returns the fallback of the {{violet:schema}} and `HasAuthoredValue()` returns `False`.",
            explanation="The script makes no `Set`: the {{ciel:file}} writes nothing for `radius`. So `Get()` returns the fallback the `Sphere` {{violet:schema}} gives this {{orange:attribute}}, `1.0`. `HasAuthoredValue()` says whether the value read comes from the file: here it does not, so it returns `False`.",
        ),
    ),
    api_question(
        id="attributes-ecrire",
        level=2,
        source="practice",
        figure="schemaFallback",
        code=ECRIRE,
        decoys=["3 True", "3.0 False", "1.0 True", "1.0 False", "3 False", "4.0 True", "None True"],
        truths=['radius.GetTypeName() == "double"', 'radius.HasAuthoredValue() == True', 'radius.GetName() == "radius"', 'ball.GetAttribute("radius").Get() == 3.0'],
        falsehoods=['radius.HasAuthoredValue() == False', 'radius.GetTypeName() == "int"', 'ball.GetAttribute("radius").Get() == 1.0', 'radius.GetName() == "Ball"'],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Get()` rend-il `3.0` alors que le script écrit `3` ?",
                "Le type de valeur de radius est double.",
                [
                    "Set ajoute le fallback à la valeur écrite.",
                    "Get arrondit les valeurs au dixième.",
                    "Le schéma Sphere double la valeur du rayon.",
                    "Le fichier range les nombres comme du texte.",
                    "Le fallback 1.0 est converti avant la valeur.",
                ],
            ),
            card="`Set(value)` écrit la {{rose:valeur}} dans le {{ciel:fichier}} : elle passe avant le fallback, et `HasAuthoredValue()` rend `True`.",
            explanation="`Set(3)` écrit la {{rose:valeur}} dans le {{ciel:fichier}}. À la lecture, elle passe avant le fallback du {{violet:schéma}} : `Get()` ne rend plus `1.0`. Il rend `3.0` et non `3`, car le {{lime:type de valeur}} de `radius` est `double`, un nombre à virgule. `HasAuthoredValue()` rend `True` : la valeur vient du fichier.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `Get()` return `3.0` when the script writes `3`?",
                "The value type of radius is double.",
                [
                    "Set adds the fallback to the value written.",
                    "Get rounds values to one decimal.",
                    "The Sphere schema doubles the radius value.",
                    "The file stores numbers as text.",
                    "The 1.0 fallback is converted before the value.",
                ],
            ),
            card="`Set(value)` writes the {{rose:value}} into the {{ciel:file}}: it comes before the fallback, and `HasAuthoredValue()` returns `True`.",
            explanation="`Set(3)` writes the {{rose:value}} into the {{ciel:file}}. On reading, it comes before the fallback of the {{violet:schema}}: `Get()` no longer returns `1.0`. It returns `3.0` and not `3`, because the {{lime:value type}} of `radius` is `double`, a floating-point number. `HasAuthoredValue()` returns `True`: the value comes from the file.",
        ),
    ),
    api_question(
        id="attributes-types",
        level=2,
        source="practice",
        figure="valueTypes",
        code=TYPES,
        decoys=["float token", "double string", "float string", "double bool", "int token", "token double", "double double"],
        truths=['radius.GetTypeName() == "double"', 'visibility.Get() == "inherited"', 'radius.GetName() == "radius"', 'visibility.GetTypeName() == "token"'],
        falsehoods=['radius.GetTypeName() == "token"', 'visibility.Get() == "invisible"', 'radius.GetName() == "double"', 'visibility.GetName() == "token"'],
        fr=dict(
            **API["fr"],
            card="`GetTypeName()` rend le {{lime:type de valeur}} d'un {{orange:attribut}} : `double` pour `radius`, `token` pour `visibility`.",
            explanation="Sur un {{orange:attribut}}, `GetTypeName()` rend son {{lime:type de valeur}}. `radius` est un nombre : son type de valeur est `double`. `visibility` attend un mot-clé, `inherited` ou `invisible` : son type de valeur est `token`. Chaque attribut a le sien, donné par le {{violet:schéma}}.",
        ),
        en=dict(
            **API["en"],
            card="`GetTypeName()` returns the {{lime:value type}} of an {{orange:attribute}}: `double` for `radius`, `token` for `visibility`.",
            explanation="On an {{orange:attribute}}, `GetTypeName()` returns its {{lime:value type}}. `radius` is a number: its value type is `double`. `visibility` expects a keyword, `inherited` or `invisible`: its value type is `token`. Each attribute has its own, given by the {{violet:schema}}.",
        ),
    ),
    api_question(
        id="attributes-compter",
        level=2,
        source="practice",
        figure="schemaFallback",
        code=COMPTER,
        numeric=True,
        decoys=["0", "1", "2", "4", "5", "9"],
        truths=['radius.HasAuthoredValue() == True', 'visibility.Get() == "invisible"', 'len(ball.GetAttributes()) == 9', 'radius.GetName() == "radius"'],
        falsehoods=['visibility.Get() == "inherited"', 'len(ball.GetAttributes()) == 3', 'radius.HasAuthoredValue() == False', 'radius.GetTypeName() == "float"'],
        fr=dict(
            prompts=["Quel nombre ce script affiche-t-il ?", "Combien d'{{orange:attributs}} de `Ball` ont une valeur écrite dans le fichier à la fin de ce script ?"],
            reverse=API["fr"]["reverse"],
            why=(
                "Pourquoi les deux `Set` sur `radius` ne comptent-ils que pour un attribut ?",
                "Le second Set remplace la valeur du premier.",
                [
                    "Le second Set est refusé car la valeur existe déjà.",
                    "Le fichier garde la première valeur et ignore la suite.",
                    "Deux Set de suite remettent le fallback.",
                    "Le second Set crée un autre attribut nommé radius.",
                    "HasAuthoredValue ne voit que le dernier attribut écrit.",
                ],
            ),
            card="Le {{ciel:fichier}} contient une {{rose:valeur}} par {{orange:attribut}} écrit : un second `Set` remplace la première.",
            explanation="`HasAuthoredValue()` rend `True` pour les {{orange:attributs}} dont le {{ciel:fichier}} écrit la {{rose:valeur}}. Le script écrit `radius`, `visibility` et `primvars:displayColor` : trois attributs. Le second `Set` sur `radius` remplace la valeur du premier, il n'ajoute rien. Les six autres attributs de `Ball` ne sont pas écrits.",
        ),
        en=dict(
            prompts=["What number does this script print?", "How many {{orange:attributes}} of `Ball` have a value written in the file at the end of this script?"],
            reverse=API["en"]["reverse"],
            why=(
                "Why do the two `Set` calls on `radius` count for a single attribute?",
                "The second Set replaces the value of the first.",
                [
                    "The second Set is refused as the value already exists.",
                    "The file keeps the first value and ignores the rest.",
                    "Two Set calls in a row restore the fallback.",
                    "The second Set creates another attribute named radius.",
                    "HasAuthoredValue just sees the last attribute written.",
                ],
            ),
            card="The {{ciel:file}} holds one {{rose:value}} per written {{orange:attribute}}: a second `Set` replaces the first one.",
            explanation="`HasAuthoredValue()` returns `True` for the {{orange:attributes}} whose {{rose:value}} the {{ciel:file}} writes. The script writes `radius`, `visibility` and `primvars:displayColor`: three attributes. The second `Set` on `radius` replaces the value of the first, it adds nothing. The six other attributes of `Ball` are not written.",
        ),
    ),
    api_question(
        id="attributes-effacer",
        level=2,
        source="render",
        figure="schemaFallback",
        code=EFFACER,
        decoys=["3.0 False", "None False", "3.0 True", "1.0 True", "0.0 False", "None True"],
        truths=['radius.HasAuthoredValue() == False', 'radius.GetTypeName() == "double"', 'radius.GetName() == "radius"', 'ball.GetAttribute("radius").Get() == 1.0'],
        falsehoods=['radius.HasAuthoredValue() == True', 'ball.GetAttribute("radius").Get() == 3.0', 'radius.GetName() == "Ball"', 'radius.GetTypeName() == "float"'],
        fr=dict(
            **API["fr"],
            card="`Clear()` retire la {{rose:valeur}} du {{ciel:fichier}} : le fallback du {{violet:schéma}} revient.",
            explanation="`Set(3)` écrit la {{rose:valeur}} dans le {{ciel:fichier}}, puis `Clear()` la retire. Le fichier n'écrit alors plus rien pour `radius` : `Get()` rend de nouveau le fallback du {{violet:schéma}} `Sphere`, `1.0`, et `HasAuthoredValue()` rend `False`. L'{{orange:attribut}} lui-même ne disparaît pas : c'est le schéma qui l'apporte.",
        ),
        en=dict(
            **API["en"],
            card="`Clear()` removes the {{rose:value}} from the {{ciel:file}}: the fallback of the {{violet:schema}} comes back.",
            explanation="`Set(3)` writes the {{rose:value}} into the {{ciel:file}}, then `Clear()` removes it. The file then writes nothing for `radius`: `Get()` returns the fallback of the `Sphere` {{violet:schema}} again, `1.0`, and `HasAuthoredValue()` returns `False`. The {{orange:attribute}} itself does not go away: the schema is what brings it.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="attributes-mauvais-schema",
        level=3,
        source="practice",
        figure="primAttributes",
        code=MAUVAIS_SCHEMA.replace("  # None 2.0", ""),
        checks=["radius.Get() is None", "size.Get() == 2.0", "not radius.IsValid()"],
        explanation_code=MAUVAIS_SCHEMA,
        fr=statements(
            context="Le graphiste attendait `1.0` pour le rayon de `Crate`. Le script affiche `None 2.0`.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique ce que le script affiche. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Le schéma Cube n'apporte pas d'attribut nommé radius.",
                "La taille de Crate se lit dans son attribut size.",
                "Crate n'a pas d'attribut radius et Get rend alors None.",
                "Le fallback 1.0 de radius vient du schéma Sphere et non de Cube.",
            ],
            falsehoods=[
                "Le radius d'un Cube a pour fallback None.",
                "Il faut un Set sur radius avant de pouvoir le lire.",
                "Le fallback de radius se lit avec HasAuthoredValue.",
                "L'attribut radius de Crate a le type de valeur token.",
                "Le schéma Cube apporte un attribut radius sans fallback.",
                "Get rend None tant que le fichier n'écrit pas de valeur.",
                "Le prim Crate doit avoir un parent pour porter un attribut radius.",
                "Le premier appel à Get d'un script rend None quel que soit l'attribut.",
            ],
            card="Les {{orange:attributs}} viennent du {{violet:schéma}} : un `Cube` a `size`, pas `radius`. Sur un attribut qui n'existe pas, `Get()` rend `None`.",
            explanation="Ce sont les {{violet:schémas}} qui apportent les {{orange:attributs}}, et deux schémas n'apportent pas les mêmes : `Sphere` a `radius`, `Cube` a `size`. `Crate` est un `Cube` : il n'a pas de `radius`, et `Get()` rend `None`. `size` existe : sans valeur écrite, `Get()` rend son fallback, `2.0`.",
        ),
        en=statements(
            context="The artist expected `1.0` for the radius of `Crate`. The script prints `None 2.0`.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains what the script prints. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The Cube schema brings no attribute named radius.",
                "The size of Crate is read in its size attribute.",
                "Crate has no radius attribute and so Get returns None.",
                "The 1.0 fallback of radius comes from Sphere and not from Cube.",
            ],
            falsehoods=[
                "The radius of a Cube has None as fallback.",
                "A Set on radius is needed before it can be read.",
                "The fallback of radius is read with HasAuthoredValue.",
                "The radius attribute of Crate has the value type token.",
                "The Cube schema brings a radius attribute with no fallback.",
                "Get returns None as long as the file writes no value.",
                "The prim Crate needs a parent in order to carry a radius attribute.",
                "The first call to Get in a script returns None whatever the attribute is.",
            ],
            card="{{orange:Attributes}} come from the {{violet:schema}}: a `Cube` has `size`, not `radius`. On an attribute that does not exist, `Get()` returns `None`.",
            explanation="The {{violet:schemas}} are what bring the {{orange:attributes}}, and two schemas do not bring the same ones: `Sphere` has `radius`, `Cube` has `size`. `Crate` is a `Cube`: it has no `radius`, and `Get()` returns `None`. `size` does exist: with no value written, `Get()` returns its fallback, `2.0`.",
        ),
    ),
    question(
        id="attributes-fichier",
        level=3,
        source="backstage",
        figure="schemaFallback",
        code=FICHIER.replace("  # 9 ['radius']", ""),
        checks=["len(attributes) == 9", 'authored == ["radius"]'],
        explanation_code=FICHIER,
        fr=statements(
            context="usdview affiche neuf attributs pour `Ball`. Le graphiste ouvre le fichier `.usda` et n'y trouve que `radius`.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique ce que contient le fichier. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Les autres attributs sont apportés par le schéma Sphere.",
                "La visibility de Ball est lue dans le fallback du schéma.",
                "Dans usdview on voit aussi les attributs lus dans le fallback.",
                "Le fichier contient la valeur écrite par Set et pas les fallbacks.",
            ],
            falsehoods=[
                "Set a effacé les fallbacks des autres attributs.",
                "Le fichier a perdu les huit autres attributs à l'export.",
                "Les autres attributs sont écrits dans un second fichier.",
                "Le schéma Sphere apporte un seul attribut qui est radius.",
                "Dans usdview on voit aussi des attributs que le stage ne contient pas.",
                "Il faut un Set sur chaque attribut pour que usdview l'affiche.",
                "Un attribut existe sur le stage une fois écrit dans le fichier.",
                "Le fichier contient les neuf attributs mais usdview en cache huit.",
            ],
            card="Le {{ciel:fichier}} ne contient que les {{rose:valeurs}} écrites par `Set`. Les autres {{orange:attributs}} viennent du {{violet:schéma}}.",
            explanation="Le {{ciel:fichier .usda}} ne contient que ce qui a été écrit : ici la {{rose:valeur}} de `radius`. Les huit autres {{orange:attributs}} de `Ball` ne sont pas perdus : c'est le {{violet:schéma}} `Sphere` qui les apporte, avec leur fallback. usdview affiche les neuf, et distingue par la couleur la valeur du fichier des fallbacks.",
        ),
        en=statements(
            context="usdview shows nine attributes for `Ball`. The artist opens the `.usda` file and finds only `radius` in it.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains what the file holds. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "The other attributes come from the Sphere schema.",
                "The visibility of Ball is read from the fallback of the schema.",
                "In usdview the attributes read from the fallback are shown too.",
                "The file holds the value written by Set and not the fallbacks.",
            ],
            falsehoods=[
                "Set erased the fallbacks of the other attributes.",
                "The file lost the eight other attributes during the export.",
                "The other attributes are written out in a second USD file.",
                "The Sphere schema brings a single attribute which is radius.",
                "In usdview some attributes are shown that are not on the stage.",
                "A Set on each attribute is needed for usdview to show it.",
                "An attribute exists on the stage once it is written to the file.",
                "The file holds the nine attributes but usdview hides eight of them.",
            ],
            card="The {{ciel:file}} only holds the {{rose:values}} written by `Set`. The other {{orange:attributes}} come from the {{violet:schema}}.",
            explanation="The {{ciel:.usda file}} only holds what has been written: here the {{rose:value}} of `radius`. The eight other {{orange:attributes}} of `Ball` are not lost: the `Sphere` {{violet:schema}} brings them, with their fallback. usdview shows all nine, and tells the value of the file from the fallbacks by colour.",
        ),
    ),
]
