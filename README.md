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

cd python
pip install -r requirements.txt
pytest -q          # parité entre l'API USD (pxr) et le mini moteur TypeScript
```

## Organisation

- `src/engine/` : le mini moteur USD en TypeScript, limité à ce que les leçons enseignent.
  - `stage.ts` : le stage et ses prims (`definePrim`, `traverse`, `getPrimAtPath`), nommés comme l'API Python.
  - `path.ts` : les paths, fonction par fonction comme `Sdf.Path` ; `hierarchy.ts` : parent, enfants, sous-arbre, visibility calculée.
  - `usda.ts` : lecture et écriture du format texte `.usda`.
- `src/lessons/` : une leçon = un dossier `src/lessons/<nn>-<id>/index.ts` (contrat dans `types.ts`), découvert automatiquement.
  - `plan.ts` : le sommaire (chapitres et leçons, prêtes ou à venir).
  - `lexicon.ts` : le lexique, source unique des définitions ; les leçons citent ses entrées par id.
- `src/app/` : le shell (Svelte 5) : routes `/fr` et `/en`, en-tête « Chapitre › Étape », onglets, panneau de réglages.
  - `figures/` : les schémas et les cas pratiques, cités par id depuis les leçons (`figures/index.ts`).
  - `views/` : la vue 3D (Three.js, chargée à la demande) et l'éditeur `.usda` des coulisses.
- `python/lecons/` : le script Python de chaque leçon (API `pxr`, paquet `usd-core`), affiché dans l'app.
- `fixtures/lecons.json` : ce que le mini moteur trouve pour chaque leçon et chaque combinaison de réglages.

## Parité avec la vraie API

Les schémas sont dessinés par le mini moteur, pas par USD. Pour qu'ils montrent ce que USD fait vraiment,
la CI vérifie à chaque modification que :

1. la table des schémas du mini moteur (attributs, types de valeurs, fallbacks) est celle de `pxr`, et ses fonctions de path rendent ce que rend `Sdf.Path` ;
2. le script Python de la leçon donne les mêmes prims, les mêmes valeurs écrites et le même texte `.usda` que le mini moteur ;
3. chaque `.usda` écrit par le mini moteur est relu par `pxr`, donne les mêmes prims et les mêmes valeurs, et se réécrit à l'identique.

## Captures de usdview

Quand une leçon cite un panneau de logiciel, elle en montre une capture faite dans usdview, sur son propre
fichier `.usda`. `tools/captures/run.sh` les refait toutes dans `public/captures` (la marche à suivre est en
tête du script). Les images sont versionnées : la CI ne lance pas usdview.

## Écrire une leçon

Onglets : Idée, Formule (si utile), Cas pratiques, Python, Rendu, Coulisses.

- Idée : 2 à 4 puces, une phrase clé en gras puis deux phrases au plus, aucun chiffre, un schéma sous chaque puce.
- Cas pratiques : pas à pas, une ligne nommée par valeur, un dessin par ligne, petites valeurs entières.
- Une couleur par notion, la même dans les textes et les schémas (`src/app/theme.css`), jamais dans le code.
- Vocabulaire de production, analogies exactes ou rien, une simplification provisoire s'annonce comme telle.
