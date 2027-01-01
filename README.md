# Visual USD

Comprendre USD (Universal Scene Description) visuellement, une notion à la fois.

Une web app pour les graphistes : le stage, les prims, les layers, la composition, expliqués avec des
schémas à manipuler et le code Python qui fait la même chose avec la vraie API de Pixar.

Site : https://usd.victorpajot.com

Même philosophie et même gabarit de leçon que [visual-raytracing](https://github.com/victorpajot/visual-raytracing).

## Licence

[CC0 1.0](LICENSE). Aucun crédit requis.

## Développement

```sh
npm install
npm run dev        # app sur http://localhost:5173
npm test           # tests unitaires (Vitest), dont « fixtures à jour »
npm run fixtures   # régénère fixtures/lecons.json après avoir modifié une leçon ou le moteur

npm run test:quiz  # les tests du moteur du quiz seuls (lancés avant chaque commit, voir .githooks)
npm run quiz       # régénère le JSON des questions du quiz, puis lance l'audit des QCM

cd python
pip install -r requirements.txt
pytest -q          # parité entre l'API USD (pxr) et le mini moteur TypeScript, contenu et audit du quiz
```

## Organisation

- `src/engine/` : le mini moteur USD en TypeScript, limité à ce que les leçons enseignent.
  - `stage.ts` : le stage et ses prims (`definePrim`, `traverse`, `getPrimAtPath`), nommés comme l'API Python.
  - `path.ts` : les paths, fonction par fonction comme `Sdf.Path` ; `hierarchy.ts` : parent, enfants, sous-arbre, visibility calculée.
  - `schemas.ts` : les classes de schémas et leur arbre d'héritage (`IsA`), les attributs que chaque étage apporte, les API schemas (`Apply`, `HasAPI`).
  - `xform.ts` : les xformOps, `xformOpOrder`, les matrices locale et monde, comme `UsdGeom.Xformable` (tous les types d'ops, sans suffixe ni op inversé).
  - `attributes.ts`, `values.ts`, `time.ts` : les attributs et leurs valeurs, lus à un time code (time samples, interpolation linear ou held, valeur par défaut, fallback) ; la plage du stage.
  - `compose.ts` : la composition de plusieurs layers en un stage (layer stack, opinion la plus forte, prim stack et property stack) et les arcs de composition (references, payloads, inherits, specializes, classes reprises par le plan, variant sets) ; `arcs.ts` et `variants.ts` : les écrire sur un prim, comme `GetReferences().AddReference` et `GetVariantSets().AddVariantSet`.
  - `model.ts` : les kinds et la model hierarchy, comme `Usd.ModelAPI(prim).SetKind`, `prim.IsModel()` et `stage.Traverse(Usd.PrimIsModel)`.
  - `primvars.ts` : l'interpolation des primvars, le nombre de valeurs qu'un Mesh attend, les valeurs ramenées aux coins des faces, et `FindPrimvarWithInheritance`.
  - `instancing.ts` : les instances (`instanceable`), leurs prototypes et leurs instance proxies ; `compose.ts` ignore les opinions locales écrites sous une instance.
  - `relationships.ts` : les relationships (`rel`), leurs cibles ; `pointInstancer.ts` : le nombre de copies d'un PointInstancer, leurs matrices, leur masque.
  - `collections.ts` : les collections (`CollectionAPI`), `includes`, `excludes`, `expansionRule`, la requête d'appartenance et les membres.
  - `shade.ts` : les materials et leurs shaders (`UsdShade`), les connexions entre attributs, le binding d'un prim et le material que ses ancêtres lui donnent, la sortie surface que lit un render context (`glslfx` pour Storm).
  - `lights.ts` : les lampes (`UsdLux`), `LightAPI` et ses réglages, le light linking (la collection `lightLink` de chaque lampe).
  - `render.ts` : les réglages du rendu (`UsdRender`), le RenderSettings que le layer désigne, ses images (RenderProduct) et leurs AOV (RenderVar).
  - `usda.ts` : lecture et écriture du format texte `.usda`.
- `src/lessons/` : une leçon = un dossier `src/lessons/<nn>-<id>/index.ts` (contrat dans `types.ts`), découvert automatiquement.
  - `plan.ts` : le sommaire (chapitres et leçons, prêtes ou à venir).
  - `blocks.ts` : les schémas qu'une leçon déclare dans son module (`figures`, `worked`, `controls`) : extraits de fichier, tableaux, pile de layers, vue de face, réglages. `src/app/figures/Blocks.svelte` les dessine.
  - `lexicon.ts` : le lexique, source unique des définitions ; les leçons citent ses entrées par id.
- `src/app/` : le shell (Svelte 5) : routes `/fr` et `/en`, en-tête « Chapitre › Étape », onglets, panneau de réglages.
  - `figures/` : les schémas et les cas pratiques, cités par id depuis les leçons (`figures/index.ts`).
  - `views/` : la vue 3D (Three.js, chargée à la demande) et l'éditeur `.usda` des coulisses.
- `src/quiz/` : le moteur du quiz (tirage, rappels, séances, sauvegarde), sans dépendance à l'interface.
- `python/quiz/` : les questions du quiz, écrites en Python, et l'audit des QCM (voir « Le quiz »).
- `python/lecons/` : le script Python de chaque leçon (API `pxr`, paquet `usd-core`), affiché dans l'app.
- `fixtures/lecons.json` : ce que le mini moteur trouve pour chaque leçon et chaque combinaison de réglages.

## Parité avec la vraie API

Les schémas sont dessinés par le mini moteur, pas par USD. Pour qu'ils montrent ce que USD fait vraiment,
la CI vérifie à chaque modification que :

1. la table des schémas du mini moteur (attributs, types de valeurs, fallbacks, classe parente de chaque schéma, attributs des API schemas) est celle de `pxr`, et ses fonctions de path rendent ce que rend `Sdf.Path` ;
2. les matrices du mini moteur (chaque op, leur ordre, les ancêtres) sont celles de `UsdGeom.Xformable`, à l'arrondi du calcul près ;
3. le script Python de la leçon donne les mêmes prims, les mêmes valeurs écrites et le même texte `.usda` que le mini moteur ;
4. chaque `.usda` écrit par le mini moteur est relu par `pxr`, donne les mêmes prims et les mêmes valeurs, et se réécrit à l'identique.

## Captures de usdview

Quand une leçon cite un panneau de logiciel, elle en montre une capture faite dans usdview, sur son propre
fichier `.usda`. `tools/captures/run.sh` les refait toutes dans `public/captures` (la marche à suivre est en
tête du script). Les images sont versionnées : la CI ne lance pas usdview.

## La scène fil rouge

Toutes les leçons travaillent sur un seul fichier, `shot.usda`. Le script de la leçon 1 le crée
(`Usd.Stage.CreateNew("shot.usda")`), chacun des suivants l'ouvre (`Usd.Stage.Open("shot.usda")`), n'y
ajoute que ce que sa leçon enseigne, et l'enregistre (`stage.Save()`). Lancés à la suite dans un même
dossier, les scripts de `python/lecons/` reconstruisent la scène pas à pas.

| Leçon | Ce qu'elle ajoute à `shot.usda` |
| --- | --- |
| 1. Le stage et ses prims | `/Set`, `/Set/Props`, `/Set/Props/Ball`, `/Set/Props/Crate`, `/Set/Pole` |
| 2. Attributs | `size` de Crate, `primvars:displayColor` de Ball, `axis`, `height` et `radius` de Pole |
| 3. Paths et hiérarchie | rien de durable : `visibility` de Props passe à `invisible`, puis revient à `inherited` |
| 4. Schémas et classes Python | `size` de Crate réécrit par `UsdGeom.Cube`, le Scope `/Set/Lights`, `apiSchemas` sur Ball |
| 5. Transformations | les xformOps de Ball, Pole et Props |
| 6. Valeurs animées | trois time samples sur `xformOp:translate` de Ball, `startTimeCode` et `endTimeCode` |
| 7. Un layer, des opinions | `primvars:displayColor` de Crate |
| 8. Sublayers et layer stack | deux fichiers de plus, `anim.usda` et `lighting.usda`, cités dans la liste `subLayers` de `shot.usda` |
| 9. def, over, class | un `over` sur `/Set/Props/Cone` dans `anim.usda`, puis son `def` dans `shot.usda` ; la class `/_class_Prop` et sa couleur |
| 10. Session layer et edit target | dans `anim.usda`, deux time samples sur la rotation de Crate, écrits depuis le stage (`SetEditTarget`) ; rien dans `shot.usda`, rien du session layer |
| 11. References | l'asset `assets/barrel.usda` et son default prim ; sous Props, `Barrel1` et `Barrel2` le référencent, `Barrel2` avec une couleur écrite dans `shot.usda` |
| 12. Payloads | l'asset `assets/tree.usda` ; `/Set/Tree1` le reçoit par un payload, placé par une opinion de `shot.usda` ; charger ou non n'écrit rien |
| 13. Variant sets | dans `assets/tree.usda`, le variant set `season` (`summer`, `autumn`) qui porte la couleur du feuillage ; dans `shot.usda`, le choix `autumn` sur `Tree1` |
| 14. Inherits | dans `shot.usda`, `Cone` et `Ball` héritent de `/_class_Prop`, qui passe au magenta, et un `over` sur `/_class_Barrel/Body` écrit un gris ; dans `assets/barrel.usda`, la class `_class_Barrel` dont `Barrel` hérite |
| 15. Specializes | dans `assets/barrel.usda`, `TallBarrel`, qui spécialise `Barrel` et écrit sa hauteur ; dans `shot.usda`, `Barrel3` qui le référence, et un `over` sur `/Barrel/Body` (rayon et hauteur) |
| 16. L'ordre de force : LIVRPS | `assets/sign.usda` et `assets/sign_payload.usda` (un Cube `Sign` et sa couleur) ; dans `shot.usda`, la class `_class_Base` et `Sign`, qui reçoit une couleur par chaque arc (inherit, variant set `tint`, reference, payload, specialize) et en écrit une |
| 17. Structure d'un asset et kinds | `kind = "component"` sur `Barrel` dans `assets/barrel.usda` et sur `Tree` dans `assets/tree.usda` ; dans `shot.usda`, `kind = "assembly"` sur `Set` et `kind = "group"` sur `Props` |
| 18. Purpose et visibilité | Dans `assets/tree.usda`, `purpose = "render"` sur `Tree` et un Cube `Proxy` de purpose `proxy` ; dans `shot.usda`, `purpose = "guide"` sur `Pole` et la ligne `visibility` que `MakeVisible()` laisse sur `Tree1` |
| 19. Primvars et interpolation | Dans `shot.usda`, le Mesh `Ground` (six points, deux faces, `subdivisionScheme = "none"`) avec `primvars:displayColor` en interpolation `uniform`, et `primvars:wetness = 0.5` sur `Props` |
| 20. Instances | Dans `shot.usda`, `instanceable = true` sur `Barrel1`, `Barrel2` et `Barrel3` : deux prototypes, et le `over "Body"` vert de `Barrel2` n'est plus lu |
| 21. PointInstancer | Dans `shot.usda`, le PointInstancer `Rocks` sous `Set` : deux prototypes sous `Rocks/Prototypes` (`Pebble`, `Block`), la relationship `prototypes`, cinq copies (`protoIndices`, `positions`, `scales`), dont une cachée par `invisibleIds` |
| 22. Collections | Dans `shot.usda`, la collection `hero` sur `Set` (`CollectionAPI:hero`) : `Props` dans `includes`, `Sign` dans `excludes`, `expansionRule` écrit à `expandPrims` |
| 23. Matériaux et bindings | Dans `shot.usda`, le Scope `Looks` sous `Set` : le Material `Wood`, son Shader `Surface` (`UsdPreviewSurface`, `inputs:diffuseColor`, `inputs:roughness`), la connexion de `outputs:surface`, et le binding de `Crate` |
| 24. Lampes et light linking | Dans `shot.usda`, sous le Scope `Lights` : la DistantLight `Key` (rotation, `inputs:intensity`) et la SphereLight `Fill` (position, `inputs:color`, `inputs:intensity`, `inputs:exposure`), dont le light linking exclut `Ground` |
| 25. Render settings, AOV et LPE | Dans `shot.usda`, la caméra `/Set/Camera`, et sous `/Render` : le RenderSettings `Settings` (résolution, `camera`, `products`), le RenderProduct `Beauty` (`productName`, `orderedVars`), les RenderVar `color` et `diffuse` (une LPE), et la métadonnée `renderSettingsPrimPath` du layer |
| 26. Hydra et les render delegates | Dans `shot.usda`, sous le material `Wood` : le Shader `Viewport` (un second `UsdPreviewSurface`, d'une autre couleur) et la sortie `outputs:glslfx:surface` branchée sur lui, que Storm seul lit |

Dans le mini moteur, une leçon déclare le stage qu'elle ouvre (`start`) et, s'il diffère de celui qu'elle
montre, celui que son script enregistre (`end`). La CI vérifie le chaînage des deux côtés :
`tests/chain.test.ts` (le `start` d'une leçon est le `end` de la précédente) et `python/tests`
(chaque script tourne sur le fichier de la leçon précédente, et les scripts lancés à la suite donnent à
chaque étape le fichier attendu). L'onglet Python de chaque leçon propose ce fichier au téléchargement.

À partir de la leçon 8, le plan compte plusieurs fichiers : `shot.usda` reste le root layer, les autres
(sublayers, assets) sont écrits à côté de lui. Le mini moteur les compose (`src/engine/compose.ts`), les
fixtures portent leur texte (`layers`, `endLayers`) et les layers qui écrivent chaque prim et chaque valeur
(`stacks`), comparés à `GetPrimStack()` et `GetPropertyStack()` de pxr, ainsi que les arcs de chaque prim
(`arcs`), comparés à son prim index (`Pcp`). `tests/composeCases.ts` ajoute des
plans écrits à la main, un par règle de composition.

Une nouvelle leçon commence donc par `Usd.Stage.Open("shot.usda")` : elle ne recrée aucun prim existant.

## La page d'accueil

Une bannière, le bandeau des onglets, quatre tuiles (trois parties et le quiz) et les crédits. Les parties
regroupent les chapitres du sommaire (`parts` dans `src/lessons/plan.ts`) ; chacune a sa page, `/fr/partie-1`.

Le bouton de la bannière dit « Commencer la leçon 1 » à la première visite, puis « Continuer » : il rouvre la
dernière leçon à la dernière étape lue, gardées dans le navigateur (`localStorage`, clé `visual-usd:last`,
`src/app/lastRead.ts`). L'accueil, les pages de partie, le lexique, la méthode et la page des quiz ne comptent
pas. Un second bouton apparaît quand des rappels de quiz sont à faire aujourd'hui ; il ouvre la page des quiz.

Les images (`public/home/*.webp`) sont des scènes USD qui partent de `shot.usda`, rendues en path tracing
avec Cycles. Pour les refaire, dans un environnement Python 3.13 :

```
pip install usd-core==26.11 bpy==5.3.1
python tools/home-images/scenes.py /tmp/scenes
python tools/home-images/render.py /tmp/scenes public/home
```

## Écrire une leçon

Onglets : Idée, Formule (si utile), Cas pratiques, Python, Rendu, Coulisses.

- Idée : 2 à 4 puces, une phrase clé en gras puis deux phrases au plus, aucun chiffre, un schéma sous chaque puce.
- Cas pratiques : pas à pas, une ligne nommée par valeur, un dessin par ligne, petites valeurs entières.
- Une couleur par notion, la même dans les textes et les schémas (`src/app/theme.css`), jamais dans le code.
- Vocabulaire de production, analogies exactes ou rien, une simplification provisoire s'annonce comme telle.

## Le quiz

Chaque leçon a un quiz optionnel, un QCM à répétition espacée : une leçon est une compétence, qui se
gagne (8 questions, 6 bonnes réponses), s'entretient par des rappels à J+1, 3, 7, 14, 30, 90 puis 180
jours (4 questions, 3 bonnes réponses) et se perd sur un rappel raté ou trop en retard. Les questions
ratées vont sur un mur de révision et reviennent dès le lendemain. La progression est gardée dans le
navigateur du lecteur (`localStorage`), sans compte ni serveur. Une fois la compétence détenue, un second
bouton repose le quiz complet (8 questions) : réussi alors qu'un rappel est dû, il vaut ce rappel ; raté, ou
passé avant la date du rappel, il ne change rien.

- **Le moteur** (`src/quiz/`) ne connaît ni Svelte ni le navigateur : le jour courant, le hasard et le
  stockage lui sont passés en argument. `draw.ts` tire un passage (formulation, leurres, ordre, « Aucune
  de ces réponses », « pourquoi ? », réponse au clavier), `schedule.ts` programme les rappels,
  `session.ts` compose une séance et applique ses réponses, `store.ts` lit et écrit la sauvegarde.
- **La sauvegarde** est versionnée. Changer son format, c'est ajouter une migration dans `store.ts` et
  incrémenter `SAVE_VERSION` ; `tests/quiz/sauvegarde-v1.json` est une sauvegarde figée qui doit toujours se relire.
- **Les questions** s'écrivent en Python, dans `python/quiz/lecons/qNN_<id>.py`, avec les fonctions de
  `python/quiz/model.py`. `npm run quiz` en fait `src/quiz/content/<id>.json`. La bonne réponse d'une
  question sur l'API est la sortie du script exécuté avec `usd-core`, jamais une valeur recopiée.
- **L'audit** (`python/quiz/audit.py`) refuse un QCM qui se devine à sa forme : bonne réponse la plus
  longue, choix de formes différentes, « toutes ces réponses », valeur chiffrée isolée. Il joue aussi des
  stratégies de devinette (« le plus long », « celui qui nuance », « la valeur du milieu »…) sur tous les
  tirages possibles : chacune doit rester près du hasard. `python -m quiz.audit --longueurs` aide à équilibrer.

Écrire une question : un énoncé avec son contexte, au moins deux formulations à l'endroit et une à
l'envers (« laquelle est fausse ? »), au moins six leurres plausibles tirés des erreurs fréquentes, de
même longueur et de même forme que la bonne réponse, une fiche d'une phrase et une explication longue.
De 8 à 15 questions par leçon, sur trois niveaux : reconnaître, prédire, diagnostiquer.

- **L'interface** (`src/app/quiz/`) : l'onglet Quiz de chaque leçon, la page `/fr/quiz` (séance sur les
  thèmes que le lecteur coche, lus ou non, compétences, mur de révision), la correction après chaque
  réponse (juste en vert, faux en rouge) et le bilan avec la courbe de l'oubli. Une question à l'envers s'annonce en rouge, et sa
  correction étiquette chaque phrase « vraie » ou « fausse ».
- **Le rappel dans un agenda** (`src/quiz/calendar.ts`) : le bilan d'une séance et l'onglet Quiz d'une compétence
  détenue proposent un lien Google Agenda pré-rempli et un fichier `.ics`. Le site ne lit aucun agenda.
- **Essayer les rappels sans attendre** : `?jour=N` dans l'URL avance la date de N jours (`/fr/quiz?jour=1`
  pour le premier rappel). La sauvegarde n'est pas modifiée par ce réglage, seulement par les réponses.

Une nouvelle leçon arrive avec son quiz : un test échoue si une leçon en ligne n'a pas son fichier de
questions. Pour l'écrire, viser des affirmations vraies et fausses de longueurs entremêlées dans les deux
langues, sans virgule ni mot absolu d'un seul côté ; les mauvaises raisons d'un « pourquoi ? » doivent
être fausses, pas seulement hors sujet. Une affirmation fausse l'est dès son début : pas de fait vrai
suivi d'une raison fausse (« le script affiche 3 car… »), le lecteur y reconnaît le fait et la croit
vraie. Une formulation à l'envers contient le mot « fausse » (« false »), que l'interface souligne.
