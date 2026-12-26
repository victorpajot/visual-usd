"""Quiz de la leçon 18, « Purpose et visibilité ».

Niveau 1 : reconnaître ce que dit un purpose, comment un prim reçoit le sien, ce que les outils dessinent.
Niveau 2 : prédire l'attribut et le purpose calculé, la géométrie d'un rendu final, une visibility calculée.
Niveau 3 : diagnostiquer un purpose écrit trop haut, un purpose employé pour cacher un prim.
"""

from quiz.model import API, api_question, question, statements

LESSON = "purpose"

ENTETE = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
table = UsdGeom.Xform.Define(stage, "/Table")
plateau = UsdGeom.Cube.Define(stage, "/Table/Top")
pied = UsdGeom.Cylinder.Define(stage, "/Table/Leg")
sol = UsdGeom.Cube.Define(stage, "/Ground")
table.CreatePurposeAttr(UsdGeom.Tokens.render)
pied.CreatePurposeAttr(UsdGeom.Tokens.proxy)
"""

ATTRIBUT_ET_CALCUL = ENTETE + """attribut = plateau.GetPurposeAttr().Get()
print(attribut, plateau.ComputePurpose(), pied.ComputePurpose())
"""

RENDU_FINAL = ENTETE + """rendu = []
for prim in stage.Traverse():
    purpose = UsdGeom.Imageable(prim).ComputePurpose()
    if purpose in ("default", "render"):
        rendu.append(prim.GetName())
print(rendu)
"""

INVISIBLE = ENTETE + """table.MakeInvisible()
attribut = plateau.GetVisibilityAttr().Get()
print(plateau.ComputeVisibility(), attribut, plateau.ComputePurpose())
"""

TROP_HAUT = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
table = UsdGeom.Xform.Define(stage, "/Table")
plateau = UsdGeom.Cube.Define(stage, "/Table/Top")
boite = UsdGeom.Cube.Define(stage, "/Table/Proxy")
table.CreatePurposeAttr(UsdGeom.Tokens.proxy)

rendu = []
for prim in stage.Traverse():
    purpose = UsdGeom.Imageable(prim).ComputePurpose()
    if prim.IsA(UsdGeom.Gprim) and purpose in ("default", "render"):
        rendu.append(prim.GetName())
print(rendu)  # []
"""

GUIDE_POUR_CACHER = """
from pxr import Usd, UsdGeom

stage = Usd.Stage.CreateInMemory()
table = UsdGeom.Xform.Define(stage, "/Table")
plateau = UsdGeom.Cube.Define(stage, "/Table/Top")
pied = UsdGeom.Cylinder.Define(stage, "/Table/Leg")
pied.CreatePurposeAttr(UsdGeom.Tokens.guide)
print(pied.ComputeVisibility(), pied.ComputePurpose())  # inherited guide
"""

QUESTIONS = [
    # --- Niveau 1 : reconnaître ---------------------------------------------------------------------------
    question(
        id="purpose-role",
        level=1,
        source="concept",
        figure="roles",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le purpose est vraie ?", "Une seule de ces phrases décrit correctement le purpose. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le purpose est fausse ?",
            truths=[
                "Le purpose proxy désigne une version légère.",
                "Le purpose est un attribut que le prim porte.",
                "Un prim qui n'écrit pas de purpose a le purpose default.",
                "Le purpose render désigne la géométrie destinée au rendu final.",
            ],
            falsehoods=[
                "Le purpose est une métadonnée du stage.",
                "Le purpose guide désigne la géométrie du rendu final.",
                "Le purpose proxy désigne un prim retiré du stage à l'ouverture.",
                "Un prim qui n'écrit pas de purpose reste caché dans chaque outil.",
                "Le purpose d'un prim change au fil des time codes comme sa visibility.",
                "Le purpose render désigne la version légère qu'un viewport dessine vite.",
            ],
            card="Le {{orange:purpose}} est un attribut qui dit à quoi sert un {{or:prim}} : `render`, `proxy`, `guide`, ou `default` quand rien n'est écrit.",
            explanation="Le {{orange:purpose}} est un attribut de tout prim qui peut se dessiner. `render` désigne la géométrie du rendu final, `proxy` sa version légère, `guide` un repère. Son fallback est `default` : un prim qui n'écrit rien, et dont aucun ancêtre n'écrit rien, a ce purpose. C'est un attribut `uniform` : il ne s'anime pas.",
        ),
        en=statements(
            prompts=["Which of these statements about the purpose is true?", "Only one of these sentences describes the purpose correctly. Which one?"],
            reverse="Which of these statements about the purpose is false?",
            truths=[
                "The purpose proxy means a lightweight version.",
                "The purpose is an attribute that the prim holds.",
                "A prim that writes no purpose has the purpose default.",
                "The purpose render means the geometry meant for the final render.",
            ],
            falsehoods=[
                "The purpose is a metadata of the stage.",
                "The purpose guide means the geometry of the final render.",
                "The purpose proxy means a prim removed from the stage on opening.",
                "A prim that writes no purpose stays hidden in each tool.",
                "The purpose of a prim changes along the time codes like its visibility.",
                "The purpose render means the lightweight version a viewport draws fast.",
            ],
            card="The {{orange:purpose}} is an attribute that states what a {{or:prim}} is for: `render`, `proxy`, `guide`, or `default` when nothing is written.",
            explanation="The {{orange:purpose}} is an attribute of every prim that can be drawn. `render` means the geometry of the final render, `proxy` its lightweight version, `guide` a marker. Its fallback is `default`: a prim that writes nothing, and whose ancestors write nothing, has that purpose. It is a `uniform` attribute: it cannot be animated.",
        ),
    ),
    question(
        id="purpose-recu",
        level=1,
        source="concept",
        figure="received",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur le purpose d'un prim est vraie ?", "Une seule de ces phrases décrit correctement le purpose qu'un prim reçoit. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur le purpose d'un prim est fausse ?",
            truths=[
                "Le purpose calculé compte les ancêtres du prim.",
                "Un prim sans purpose écrit reçoit celui de son parent.",
                "Un purpose écrit sur un prim passe avant celui de son parent.",
                "L'attribut d'un prim qui reçoit son purpose rend encore la valeur default.",
            ],
            falsehoods=[
                "Un purpose écrit vaut pour ce prim seul.",
                "Le purpose du parent remplace celui que l'enfant écrit.",
                "Un prim reçoit le purpose de ses enfants quand il n'en écrit pas.",
                "L'attribut purpose d'un prim rend la valeur écrite sur son parent.",
                "Le purpose d'un asset reste dans son fichier et n'arrive pas dans le plan.",
                "Un prim sans purpose écrit garde default sous un parent de purpose render.",
            ],
            card="Un {{or:prim}} qui n'écrit pas de purpose reçoit celui de son parent. `ComputePurpose()` le calcule ; l'attribut, lui, rend toujours le fallback.",
            explanation="`render`, écrit sur un prim, vaut pour tout ce qu'il contient, tant qu'un descendant n'écrit pas son propre purpose. `ComputePurpose()` cherche ce purpose sur le prim, puis sur ses ancêtres. `GetPurposeAttr().Get()` ne regarde que le prim : sans valeur écrite, il rend le fallback `default`.",
        ),
        en=statements(
            prompts=["Which of these statements about the purpose of a prim is true?", "Only one of these sentences describes the purpose a prim receives correctly. Which one?"],
            reverse="Which of these statements about the purpose of a prim is false?",
            truths=[
                "The computed purpose counts the ancestors of the prim.",
                "A prim with no written purpose receives the one of its parent.",
                "A purpose written on a prim comes before the one of its parent.",
                "The attribute of a prim that receives its purpose still returns the value default.",
            ],
            falsehoods=[
                "A written purpose holds for that prim alone.",
                "The purpose of the parent replaces the one the child writes.",
                "A prim receives the purpose of its children when it writes none.",
                "The purpose attribute of a prim returns the value written on its parent.",
                "The purpose of an asset stays in its file and does not come into the shot.",
                "A prim with no written purpose keeps default under a parent of purpose render.",
            ],
            card="A {{or:prim}} that writes no purpose receives the one of its parent. `ComputePurpose()` computes it; the attribute itself still returns the fallback.",
            explanation="`render`, written on a prim, holds for everything it contains, as long as a descendant does not write its own purpose. `ComputePurpose()` looks for that purpose on the prim, then on its ancestors. `GetPurposeAttr().Get()` looks at the prim alone: with no written value, it returns the fallback `default`.",
        ),
    ),
    question(
        id="purpose-outils",
        level=1,
        source="concept",
        figure="whoDraws",
        fr=statements(
            prompts=["Laquelle de ces affirmations sur ce qu'un outil dessine est vraie ?", "Une seule de ces phrases décrit correctement ce qu'un outil dessine. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce qu'un outil dessine est fausse ?",
            truths=[
                "Chaque outil choisit les purposes qu'il dessine.",
                "Un rendu final dessine les purposes default et render.",
                "Une visibility peut s'animer alors qu'un purpose reste fixe.",
                "Un prim invisible cache ses descendants quel que soit leur purpose.",
            ],
            falsehoods=[
                "Un viewport dessine les quatre purposes.",
                "Le purpose render reste dessiné sous un parent invisible.",
                "Le purpose dessiné se choisit dans le stage pour chaque outil.",
                "Un rendu final dessine le purpose proxy et non render.",
                "Un prim de purpose guide est dessiné par le rendu final comme par le viewport.",
                "Une visibility invisible cache le prim mais laisse ses descendants visibles.",
            ],
            card="Chaque outil choisit les purposes qu'il dessine, en plus de `default`. La {{orange:visibility}} passe avant : un prim `invisible` cache ses descendants.",
            explanation="Le purpose range la géométrie par rôle ; il ne cache rien lui-même. C'est l'outil qui choisit : le rendu final dessine `default` et `render`, un viewport de travail `default` et `proxy`, et `guide` se montre à la demande. La {{orange:visibility}} est d'une autre nature : `invisible` cache le prim et ses descendants dans chaque outil, et elle peut s'animer.",
        ),
        en=statements(
            prompts=["Which of these statements about what a tool draws is true?", "Only one of these sentences describes what a tool draws correctly. Which one?"],
            reverse="Which of these statements about what a tool draws is false?",
            truths=[
                "Each tool chooses the purposes it draws.",
                "A final render draws the purposes default and render.",
                "A visibility can be animated while a purpose stays fixed.",
                "An invisible prim hides its descendants whatever their purpose.",
            ],
            falsehoods=[
                "A viewport draws the four purposes.",
                "The purpose render is still drawn under an invisible parent.",
                "The drawn purpose is chosen in the stage for each tool.",
                "A final render draws the purpose proxy and not render.",
                "A prim of purpose guide is drawn by the final render as well as by the viewport.",
                "An invisible visibility hides the prim but leaves its descendants visible.",
            ],
            card="Each tool chooses the purposes it draws, on top of `default`. The {{orange:visibility}} comes first: an `invisible` prim hides its descendants.",
            explanation="The purpose sorts the geometry by role; it hides nothing by itself. The tool chooses: the final render draws `default` and `render`, a working viewport `default` and `proxy`, and `guide` is shown on demand. The {{orange:visibility}} is of another nature: `invisible` hides the prim and its descendants in each tool, and it can be animated.",
        ),
    ),
    # --- Niveau 2 : prédire -------------------------------------------------------------------------------
    api_question(
        id="purpose-attribut-et-calcul",
        level=2,
        source="practice",
        figure="received",
        code=ATTRIBUT_ET_CALCUL,
        decoys=["render render proxy", "default default proxy", "render render render", "default render render", "proxy render proxy", "default proxy proxy", "render default proxy"],
        truths=[
            'table.ComputePurpose() == "render"',
            'pied.GetPurposeAttr().Get() == "proxy"',
            'sol.ComputePurpose() == "default"',
            'not plateau.GetPurposeAttr().HasAuthoredValue()',
        ],
        falsehoods=[
            'table.ComputePurpose() == "default"',
            'pied.GetPurposeAttr().Get() == "render"',
            'sol.ComputePurpose() == "render"',
            'plateau.GetPurposeAttr().HasAuthoredValue()',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `ComputePurpose()` rend-il `render` pour `Top` ?",
                "Top n'écrit pas de purpose et reçoit celui de son parent Table.",
                [
                    "Un Cube a le purpose render pour fallback.",
                    "Top est le premier enfant de Table dans le fichier.",
                    "CreatePurposeAttr écrit le purpose sur chaque descendant de Table.",
                    "Le purpose render passe avant le purpose proxy que Leg écrit à côté.",
                    "ComputePurpose rend le purpose que le rendu final demande au stage.",
                ],
            ),
            card="`GetPurposeAttr().Get()` lit l'attribut du {{or:prim}} ; `ComputePurpose()` compte aussi ses ancêtres.",
            explanation="`Table` écrit `render`, `Leg` écrit `proxy`, `Top` n'écrit rien. L'attribut de `Top` rend donc le fallback, `default`. `ComputePurpose()` remonte : `Top` reçoit `render` de `Table`. `Leg` garde `proxy`, le purpose qu'il écrit lui-même.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why does `ComputePurpose()` return `render` for `Top`?",
                "Top writes no purpose and receives the one of its parent Table.",
                [
                    "A Cube has the purpose render as its fallback.",
                    "Top is the first child of Table in the file.",
                    "CreatePurposeAttr writes the purpose on each descendant of Table.",
                    "The purpose render comes before the purpose proxy that Leg writes next to it.",
                    "ComputePurpose returns the purpose the final render asks the stage for.",
                ],
            ),
            card="`GetPurposeAttr().Get()` reads the attribute of the {{or:prim}}; `ComputePurpose()` also counts its ancestors.",
            explanation="`Table` writes `render`, `Leg` writes `proxy`, `Top` writes nothing. So the attribute of `Top` returns the fallback, `default`. `ComputePurpose()` goes up: `Top` receives `render` from `Table`. `Leg` keeps `proxy`, the purpose it writes itself.",
        ),
    ),
    api_question(
        id="purpose-rendu-final",
        level=2,
        source="practice",
        figure="whoDraws",
        code=RENDU_FINAL,
        decoys=[
            "['Table', 'Top', 'Leg', 'Ground']",
            "['Table', 'Top']",
            "['Table', 'Ground']",
            "['Top', 'Ground']",
            "['Table', 'Leg', 'Ground']",
            "['Table', 'Top', 'Leg']",
            "['Top', 'Leg', 'Ground']",
        ],
        truths=[
            'pied.ComputePurpose() == "proxy"',
            'plateau.ComputePurpose() == "render"',
            'sol.ComputePurpose() == "default"',
            'table.ComputePurpose() == "render"',
        ],
        falsehoods=[
            'pied.ComputePurpose() == "render"',
            'plateau.ComputePurpose() == "default"',
            'sol.ComputePurpose() == "render"',
            'table.ComputePurpose() == "proxy"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Leg` n'est-il pas dans la liste ?",
                "Leg écrit le purpose proxy et la liste garde default et render.",
                [
                    "Leg est invisible depuis que Table a un purpose.",
                    "Un Cylinder ne compte pas parmi les prims que Traverse parcourt.",
                    "Leg reçoit le purpose render de Table et le rendu le laisse de côté.",
                    "La boucle s'arrête au premier prim dont le purpose diffère de default.",
                    "Leg est créé après Top et la liste garde le premier enfant.",
                ],
            ),
            card="Trier la géométrie par purpose calculé donne ce qu'un outil dessine : `default` et `render` pour le rendu final.",
            explanation="La boucle garde les prims de purpose `default` ou `render`, comme un rendu final. `Table` écrit `render` et `Top` le reçoit. `Ground` n'écrit rien et n'a pas de parent : `default`. `Leg` écrit `proxy` : il sert au viewport, pas au rendu final.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `Leg` not in the list?",
                "Leg writes the purpose proxy and the list keeps default and render.",
                [
                    "Leg is invisible since Table has a purpose.",
                    "A Cylinder does not count among the prims that Traverse walks.",
                    "Leg receives the purpose render of Table and the render leaves it out.",
                    "The loop stops at the first prim whose purpose differs from default.",
                    "Leg is created after Top and the list keeps the first child.",
                ],
            ),
            card="Sorting the geometry by computed purpose gives what a tool draws: `default` and `render` for the final render.",
            explanation="The loop keeps the prims of purpose `default` or `render`, like a final render. `Table` writes `render` and `Top` receives it. `Ground` writes nothing and has no parent: `default`. `Leg` writes `proxy`: it is for the viewport, not for the final render.",
        ),
    ),
    api_question(
        id="purpose-invisible",
        level=2,
        source="practice",
        figure="hidden",
        code=INVISIBLE,
        decoys=[
            "invisible invisible render",
            "inherited inherited render",
            "invisible inherited default",
            "inherited invisible render",
            "invisible invisible default",
            "inherited inherited default",
            "invisible inherited proxy",
        ],
        truths=[
            'pied.ComputeVisibility() == "invisible"',
            'pied.ComputePurpose() == "proxy"',
            'sol.ComputeVisibility() == "inherited"',
            'table.GetVisibilityAttr().Get() == "invisible"',
        ],
        falsehoods=[
            'pied.ComputeVisibility() == "inherited"',
            'pied.ComputePurpose() == "default"',
            'sol.ComputeVisibility() == "invisible"',
            'table.GetVisibilityAttr().Get() == "inherited"',
        ],
        fr=dict(
            **API["fr"],
            why=(
                "Pourquoi `Top` est-il invisible alors que son attribut vaut `inherited` ?",
                "Son parent Table est invisible et la visibility calculée compte les ancêtres.",
                [
                    "MakeInvisible écrit invisible sur chaque enfant de Table.",
                    "Top est un Cube et un Cube suit la visibility du root du stage.",
                    "Un prim de purpose render est invisible tant qu'un rendu n'est pas lancé.",
                    "La valeur inherited désigne un prim qui est caché par le purpose de son parent Table.",
                    "ComputeVisibility rend invisible pour un prim qui n'écrit pas de visibility.",
                ],
            ),
            card="`MakeInvisible()` écrit `invisible` sur un {{or:prim}} : ses descendants sont cachés, quel que soit leur purpose.",
            explanation="`MakeInvisible()` écrit `visibility = \"invisible\"` sur `Table`. `Top` n'écrit rien : son attribut rend `inherited`, mais `ComputeVisibility()`, qui compte les ancêtres, rend `invisible`. Son purpose ne change pas : `render`, reçu de `Table`. La visibility et le purpose sont deux réponses à deux questions.",
        ),
        en=dict(
            **API["en"],
            why=(
                "Why is `Top` invisible when its attribute is `inherited`?",
                "Its parent Table is invisible and the computed visibility counts the ancestors.",
                [
                    "MakeInvisible writes invisible on each child of Table.",
                    "Top is a Cube and a Cube follows the visibility of the root of the stage.",
                    "A prim of purpose render is invisible as long as no render is started.",
                    "The value inherited means a prim that is hidden by the purpose of its parent Table.",
                    "ComputeVisibility returns invisible for a prim that writes no visibility.",
                ],
            ),
            card="`MakeInvisible()` writes `invisible` on a {{or:prim}}: its descendants are hidden, whatever their purpose.",
            explanation="`MakeInvisible()` writes `visibility = \"invisible\"` on `Table`. `Top` writes nothing: its attribute returns `inherited`, but `ComputeVisibility()`, which counts the ancestors, returns `invisible`. Its purpose does not change: `render`, received from `Table`. The visibility and the purpose are two answers to two questions.",
        ),
    ),
    # --- Niveau 3 : diagnostiquer -------------------------------------------------------------------------
    question(
        id="purpose-ecrit-trop-haut",
        level=3,
        source="practice",
        figure="received",
        code=TROP_HAUT.replace("  # []", ""),
        checks=['plateau.ComputePurpose() == "proxy"', 'boite.ComputePurpose() == "proxy"', 'rendu == []', 'table.ComputeVisibility() == "inherited"'],
        explanation_code=TROP_HAUT,
        fr=statements(
            context="Le script veut donner à Table une version légère, le Cube Proxy. Le rendu final, qui dessine default et render, ne montre plus rien de Table.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi le rendu final est vide. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Top reçoit le purpose proxy de son parent Table.",
                "Le purpose proxy est écrit sur Table et non sur Proxy.",
                "Un viewport qui dessine le purpose proxy montrerait Top et Proxy.",
                "Écrire proxy sur Proxy et non sur Table corrigerait le script.",
            ],
            falsehoods=[
                "Top garde le purpose default du schéma Cube.",
                "Table est invisible et cache ses deux enfants au rendu final.",
                "Le rendu final dessine aussi les prims de purpose proxy.",
                "Un purpose écrit sur un Xform reste sans effet sur ses enfants.",
                "Le script devait appeler MakeVisible sur Table pour que le rendu la dessine.",
                "ComputePurpose rend default pour Proxy car ce prim n'écrit pas de purpose.",
            ],
            card="Un purpose écrit sur un {{or:prim}} vaut pour tout ce qu'il contient : `proxy` s'écrit sur la version légère, pas sur le prim qui la porte.",
            explanation="`proxy` est écrit sur `Table`. `Top` et `Proxy` n'écrivent rien : tous deux reçoivent `proxy`. Le rendu final, qui dessine `default` et `render`, ne trouve plus aucune géométrie. Le purpose `proxy` devait être écrit sur le Cube `Proxy` : `Top` serait resté `default`.",
        ),
        en=statements(
            context="The script wants to give Table a lightweight version, the Cube Proxy. The final render, which draws default and render, shows nothing of Table any more.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why the final render is empty. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Top receives the purpose proxy of its parent Table.",
                "The purpose proxy is written on Table and not on Proxy.",
                "A viewport that draws the purpose proxy would show Top and Proxy.",
                "Writing proxy on Proxy and not on Table would fix the script.",
            ],
            falsehoods=[
                "Top keeps the purpose default of the Cube schema.",
                "Table is invisible and hides its two children in the render.",
                "The final render also draws the prims of purpose proxy.",
                "A purpose written on an Xform has no effect on its children.",
                "The script had to call MakeVisible on Table for the render to draw it.",
                "ComputePurpose returns default for Proxy since that prim writes no purpose.",
            ],
            card="A purpose written on a {{or:prim}} holds for everything it contains: `proxy` is written on the lightweight version, not on the prim that holds it.",
            explanation="`proxy` is written on `Table`. `Top` and `Proxy` write nothing: both receive `proxy`. The final render, which draws `default` and `render`, finds no geometry left. The purpose `proxy` had to be written on the Cube `Proxy`: `Top` would have stayed `default`.",
        ),
    ),
    question(
        id="purpose-guide-pour-cacher",
        level=3,
        source="code",
        figure="hidden",
        code=GUIDE_POUR_CACHER.replace("  # inherited guide", ""),
        checks=['pied.ComputeVisibility() == "inherited"', 'pied.ComputePurpose() == "guide"', 'plateau.ComputePurpose() == "default"', 'not pied.GetVisibilityAttr().HasAuthoredValue()'],
        explanation_code=GUIDE_POUR_CACHER,
        fr=statements(
            context="Le script veut cacher Leg dans chaque outil. Dans usdview, Leg réapparaît dès que Guide est coché dans Display Purposes.",
            prompts=["Laquelle de ces affirmations sur ce script est vraie ?", "Une seule de ces phrases explique pourquoi Leg réapparaît. Laquelle ?"],
            reverse="Laquelle de ces affirmations sur ce script est fausse ?",
            truths=[
                "Leg reste visible et son purpose est guide.",
                "Un outil qui dessine les guides dessine aussi Leg.",
                "MakeInvisible sur Leg le cacherait dans chaque outil.",
                "Le purpose range Leg dans une catégorie que chaque outil dessine ou non.",
            ],
            falsehoods=[
                "Le purpose guide rend Leg invisible.",
                "La visibility calculée de Leg est invisible.",
                "Un prim de purpose guide est retiré du stage à l'ouverture.",
                "Le rendu final dessine Leg car guide vaut render pour lui.",
                "Leg reçoit le purpose de Table et le sien est ignoré par le stage.",
                "Cocher Guide dans usdview récrit le purpose de Leg dans le fichier.",
            ],
            card="Un purpose ne cache rien : il range un {{or:prim}} dans une catégorie. Pour cacher un prim dans chaque outil, c'est la {{orange:visibility}}.",
            explanation="`guide` range `Leg` parmi les repères. Sa visibility calculée reste `inherited` : `Leg` n'est pas caché, il est dessiné par tout outil qui montre les guides. Pour qu'aucun outil ne le dessine, il faut `MakeInvisible()`, qui écrit `visibility = \"invisible\"`.",
        ),
        en=statements(
            context="The script wants to hide Leg in each tool. In usdview, Leg comes back as soon as Guide is checked in Display Purposes.",
            prompts=["Which of these statements about this script is true?", "Only one of these sentences explains why Leg comes back. Which one?"],
            reverse="Which of these statements about this script is false?",
            truths=[
                "Leg stays visible and its purpose is guide.",
                "A tool that draws the guides also draws Leg.",
                "MakeInvisible on Leg would hide it in each tool.",
                "The purpose puts Leg in a category that each tool draws or not.",
            ],
            falsehoods=[
                "The purpose guide makes Leg invisible.",
                "The computed visibility of Leg is invisible.",
                "A prim of purpose guide is removed from the stage on opening.",
                "The final render draws Leg since guide counts as render for it.",
                "Leg receives the purpose of Table and its own is ignored by the stage.",
                "Checking Guide in usdview writes the purpose of Leg again in the file.",
            ],
            card="A purpose hides nothing: it puts a {{or:prim}} in a category. To hide a prim in each tool, use the {{orange:visibility}}.",
            explanation="`guide` puts `Leg` among the markers. Its computed visibility stays `inherited`: `Leg` is not hidden, it is drawn by every tool that shows the guides. For no tool to draw it, call `MakeInvisible()`, which writes `visibility = \"invisible\"`.",
        ),
    ),
]
