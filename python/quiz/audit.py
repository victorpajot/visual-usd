"""Audit des QCM : repère ceux qui se trahissent par leur forme.

    python -m quiz.audit [fichier.json ...]     par défaut : src/quiz/content/*.json
    python -m quiz.audit --longueurs            affiche aussi les choix de chaque question, triés par longueur

Un QCM se devine quand la bonne réponse se reconnaît sans rien savoir : elle est la plus longue, la plus
précise, la seule à finir par un point, la seule à contenir un chiffre… L'audit ne lit que le JSON
(aucune dépendance) et applique deux sortes de règles.

Règles strictes, vraies pour tous les tirages possibles d'une question :
 - la bonne réponse n'est jamais la plus longue des choix affichés : le moteur ne tire que des jeux de
   choix où un leurre au moins est aussi long qu'elle, et l'audit vérifie que de tels tirages existent ;
 - les choix ont la même forme (ponctuation finale, majuscule, code ou phrase) et des longueurs voisines ;
 - pas de « toutes ces réponses », pas de vrai/faux, pas de doublon ;
 - une question chiffrée a des leurres distincts, trois au moins de chaque côté de la bonne réponse : le
   moteur tire d'abord le rang de la bonne valeur parmi les choix, pour qu'aucun rang ne soit plus probable.

Stratégies de devinette, mesurées sur tous les tirages : « je prends le plus long », « le plus court »,
« celui qui a le plus de chiffres », « celui qui nuance », « le seul sans mot absolu », « la valeur du
milieu »… Chacune doit rester près du hasard (un choix sur quatre) : sous QUESTION_MAX pour une question,
sous LESSON_MAX en moyenne sur la leçon.
"""

import itertools
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CONTENT_DIR = ROOT / "src" / "quiz" / "content"
LOCALES = ("fr", "en")

MIN_QUESTIONS, MAX_QUESTIONS = 8, 15
MIN_PER_LEVEL = 2
#: Le mot que l'interface met en rouge dans une formulation à l'envers (src/app/quiz/reverse.ts).
REVERSE_WORD = {"fr": "fausse", "en": "false"}
MIN_PROMPTS, MIN_DECOYS, MIN_TRUTHS, MIN_FALSEHOODS, MIN_WHY_DECOYS = 2, 6, 3, 2, 3
MIN_EXPLANATION = 100
#: Longueur d'un choix, rapportée à la moyenne des bonnes réponses ; un écart de LENGTH_SLACK caractères est toujours admis.
LENGTH_BAND = (0.6, 1.6)
LENGTH_SLACK = 6
#: Part des questions qui doivent accepter « Aucune de ces réponses », pour qu'il sorte dans 15 % des passages.
MIN_NOTA_SHARE = 0.8
#: Taux de réussite maximal d'une stratégie de devinette : sur une question, et en moyenne sur une leçon.
QUESTION_MAX = 0.5
LESSON_MAX = 0.35

BANNED = (
    "toutes ces réponses", "toutes les réponses", "toutes ces affirmations", "tout ce qui précède",
    "aucune de ces réponses", "aucune des réponses", "all of the above", "all of these", "all the above",
    "none of the above", "none of these",
)
TRUE_FALSE = {"vrai", "faux", "true", "false"}
HEDGES = {
    "fr": ("généralement", "souvent", "parfois", "en général", "la plupart", "habituellement"),
    "en": ("usually", "often", "sometimes", "generally", "most ", "typically"),
}
ABSOLUTES = {
    "fr": ("toujours", "jamais", "tous ", "toutes ", "aucun", "seulement", "uniquement", "forcément", "obligatoirement"),
    "en": ("always", "never", "all ", "none", "only", "every", "must "),
}

TOKEN = re.compile(r"\{\{[a-z]+:([^}]*)\}\}")
NUMBER = re.compile(r"^-?\d+(\.\d+)?$")


def visible(text):
    """Le texte tel que le lecteur le voit : sans les marques de mise en forme."""
    return TOKEN.sub(r"\1", text).replace("**", "").replace("`", "").strip()


def prose(text):
    """Le texte sans ses morceaux de code : la ponctuation d'un appel Python n'est pas celle de la phrase."""
    return visible(re.sub(r"`[^`]*`", "", text))


def is_code(text):
    return len(text) > 1 and text.startswith("`") and text.endswith("`") and text.count("`") == 2


def shape(text):
    """La forme d'un choix : code ou phrase, majuscule initiale, point final."""
    if is_code(text):
        return ("code",)
    shown = visible(text)
    return ("phrase", shown[:1].isupper(), shown.endswith("."))


def norm(text):
    return re.sub(r"\s+", " ", visible(text)).lower()


# --- Stratégies de devinette -------------------------------------------------------------------------------

def _has_any(words):
    """Vrai si la phrase, hors code, contient un des mots ; « tous » suivi d'une espace ne retient que le mot entier."""
    patterns = [re.compile(r"(?<!\w)" + re.escape(w.strip()) + (r"(?!\w)" if w.endswith(" ") else "")) for w in words]
    return lambda text: any(p.search(prose(text).lower()) for p in patterns)


def strategies(locale, numeric):
    """Chaque stratégie donne une note à un choix ; le devineur prend la note la plus haute."""
    out = {
        "le plus long": lambda t: len(visible(t)),
        "le plus court": lambda t: -len(visible(t)),
        "le plus de chiffres": lambda t: sum(c.isdigit() for c in visible(t)),
        "le plus de virgules et de parenthèses": lambda t: sum(prose(t).count(c) for c in ",;:()"),
        "le plus de code": lambda t: t.count("`"),
        "celui qui nuance": lambda t: int(_has_any(HEDGES[locale])(t)),
        "celui sans mot absolu": lambda t: -int(_has_any(ABSOLUTES[locale])(t)),
        "celui avec un mot absolu": lambda t: int(_has_any(ABSOLUTES[locale])(t)),
    }
    if numeric:
        out["la plus grande valeur"] = lambda t: float(t)
        out["la plus petite valeur"] = lambda t: -float(t)
    return out


def guess_rate(score, draws):
    """Taux de réussite d'une stratégie sur des tirages [(bon choix, mauvais choix, poids)] ; à égalité, elle tire au sort."""
    total = 0.0
    for right, wrong, weight in draws:
        best = max(score(c) for c in (right, *wrong))
        tied = [c for c in (right, *wrong) if score(c) == best]
        if score(right) == best:
            total += weight / len(tied)
    return total / sum(weight for _, _, weight in draws) if draws else 0.0


def median_rate(draws):
    """La stratégie « ni la plus grande ni la plus petite » sur une question chiffrée."""
    total = 0.0
    for right, wrong, weight in draws:
        values = sorted(float(c) for c in (right, *wrong))
        inner = values[1:-1]
        if float(right) in inner:
            total += weight / len(inner)
    return total / sum(weight for _, _, weight in draws) if draws else 0.0


def numeric_draws(answers, decoys, count=3):
    """Les tirages du moteur pour une question chiffrée : le rang de la bonne valeur est tiré d'abord, chaque
    rang a donc le même poids, puis les leurres de part et d'autre. Rend [(bon choix, mauvais choix, poids)]."""
    draws = []
    for answer in answers:
        below = [d for d in decoys if float(d) < float(answer)]
        above = [d for d in decoys if float(d) > float(answer)]
        ranks = [k for k in range(count + 1) if k <= len(below) and count - k <= len(above)]
        for rank in ranks:
            combos = [(*low, *high) for low in itertools.combinations(below, rank) for high in itertools.combinations(above, count - rank)]
            draws += [(answer, combo, 1 / (len(ranks) * len(combos))) for combo in combos]
    return draws


def covered(right, wrongs, chosen):
    """La règle du moteur (src/quiz/draw.ts) : dans chaque langue, un mauvais choix affiché au moins est aussi
    long que le bon. `right[langue]` est un texte, `wrongs[langue]` la liste où `chosen` prend ses indices."""
    return all(any(len(visible(wrongs[locale][i])) >= len(visible(right[locale])) for i in chosen) for locale in LOCALES)


def valid_draws(rights, wrongs, count=3):
    """Les tirages que le moteur peut faire : [(indice du bon choix, indices des mauvais choix)]."""
    size = len(rights[LOCALES[0]])
    pool = range(len(wrongs[LOCALES[0]]))
    return [
        (r, chosen)
        for r in range(size)
        for chosen in itertools.combinations(pool, count)
        if covered({locale: rights[locale][r] for locale in LOCALES}, wrongs, chosen)
    ]


def pools(question):
    """Les jeux de choix d'une question : {forme: (bons choix par langue, mauvais choix par langue)}."""
    texts = question["texts"]
    out = {
        "à l'endroit": ({l: texts[l]["answers"] for l in LOCALES}, {l: texts[l]["decoys"] for l in LOCALES}),
        "à l'envers": ({l: texts[l]["reverse"]["falsehoods"] for l in LOCALES}, {l: texts[l]["reverse"]["truths"] for l in LOCALES}),
    }
    if all(texts[l].get("why") for l in LOCALES):
        out["pourquoi"] = ({l: [texts[l]["why"]["answer"]] for l in LOCALES}, {l: texts[l]["why"]["decoys"] for l in LOCALES})
    return out


# --- Règles strictes ---------------------------------------------------------------------------------------

def check_pool(where, label, rights, wrongs, errors):
    """Un jeu de choix dans une langue : `rights` sont les choix à désigner, `wrongs` les autres."""
    everything = [*rights, *wrongs]
    seen = set()
    for text in everything:
        if not text.strip():
            errors.append(f"{where} {label} : choix vide")
        if norm(text) in seen:
            errors.append(f"{where} {label} : doublon « {visible(text)} »")
        seen.add(norm(text))
        if any(b in norm(text) for b in BANNED):
            errors.append(f"{where} {label} : « {visible(text)} » est interdit (toutes / aucune de ces réponses)")
    if {norm(t) for t in everything} <= TRUE_FALSE:
        errors.append(f"{where} {label} : question vrai/faux")
    if len({shape(t) for t in everything}) > 1:
        errors.append(f"{where} {label} : les choix n'ont pas la même forme (code ou phrase, majuscule, point final)")
    mean = sum(len(visible(t)) for t in rights) / max(1, len(rights))
    for text in wrongs:
        size = len(visible(text))
        if not (LENGTH_BAND[0] * mean <= size <= LENGTH_BAND[1] * mean) and abs(size - mean) > LENGTH_SLACK:
            errors.append(f"{where} {label} : « {visible(text)} » ({size} caractères) s'écarte trop des bons choix ({mean:.0f} en moyenne)")


def check_numeric(where, texts, errors):
    choices = [*texts["answers"], *texts["decoys"]]
    if not all(NUMBER.match(c) for c in choices):
        errors.append(f"{where} : question chiffrée dont un choix n'est pas un nombre")
        return
    values = [float(c) for c in choices]
    if len(set(values)) != len(values):
        errors.append(f"{where} : deux choix chiffrés ont la même valeur")
    for answer in texts["answers"]:
        below = sum(v < float(answer) for v in values)
        above = sum(v > float(answer) for v in values)
        if below < 3 or above < 3:
            errors.append(f"{where} : les leurres chiffrés doivent entourer {answer} (au moins trois en dessous et trois au-dessus)")


def audit_question(question, lesson, errors, rates):
    qid = question.get("id", "?")
    if not qid.startswith(f"{lesson}-"):
        errors.append(f"{qid} : l'id doit commencer par « {lesson}- »")
    if question.get("level") not in (1, 2, 3):
        errors.append(f"{qid} : niveau {question.get('level')!r}")
    if not question.get("source") or not question.get("figure"):
        errors.append(f"{qid} : source ou figure manquante")
    if question.get("code") and not question.get("explanationCode"):
        errors.append(f"{qid} : une question avec un script donne le code exact dans son explication")
    sizes = set()
    for locale in LOCALES:
        texts = question.get("texts", {}).get(locale)
        where = f"{qid} ({locale})"
        if not texts:
            errors.append(f"{where} : textes manquants")
            continue
        reverse = texts["reverse"]
        why = texts.get("why")
        sizes.add((len(texts["prompts"]), len(texts["answers"]), len(texts["decoys"]), len(reverse["prompts"]), len(reverse["truths"]), len(reverse["falsehoods"]), len(why["decoys"]) if why else -1))
        if len(texts["prompts"]) < MIN_PROMPTS or len(set(map(norm, texts["prompts"]))) < len(texts["prompts"]):
            errors.append(f"{where} : au moins {MIN_PROMPTS} formulations différentes")
        if not reverse["prompts"]:
            errors.append(f"{where} : pas de formulation à l'envers")
        if any(not re.search(rf"\b{REVERSE_WORD[locale]}\b", prompt) for prompt in reverse["prompts"]):
            errors.append(f"{where} : une formulation à l'envers doit contenir le mot « {REVERSE_WORD[locale]} », que l'interface met en rouge")
        if not texts["answers"]:
            errors.append(f"{where} : pas de bonne réponse")
        if len(texts["decoys"]) < MIN_DECOYS:
            errors.append(f"{where} : {len(texts['decoys'])} leurres, {MIN_DECOYS} au moins")
        if len(reverse["truths"]) < MIN_TRUTHS or len(reverse["falsehoods"]) < MIN_FALSEHOODS:
            errors.append(f"{where} : à l'envers, {MIN_TRUTHS} affirmations vraies et {MIN_FALSEHOODS} fausses au moins")
        if why and len(why["decoys"]) < MIN_WHY_DECOYS:
            errors.append(f"{where} : « pourquoi ? » avec moins de {MIN_WHY_DECOYS} mauvaises raisons")
        if not texts.get("card"):
            errors.append(f"{where} : fiche manquante")
        if len(visible(texts.get("explanation", ""))) < MIN_EXPLANATION:
            errors.append(f"{where} : explication trop courte ({MIN_EXPLANATION} caractères au moins)")

        check_pool(where, "à l'endroit", texts["answers"], texts["decoys"], errors)
        check_pool(where, "à l'envers", reverse["falsehoods"], reverse["truths"], errors)
        if why:
            check_pool(where, "pourquoi", [why["answer"]], why["decoys"], errors)
        if question.get("numeric"):
            check_numeric(where, texts, errors)
    if len(sizes) > 1:
        errors.append(f"{qid} : les listes n'ont pas la même taille en français et en anglais")
        return
    if any(not question.get("texts", {}).get(locale) for locale in LOCALES):
        return

    numeric = bool(question.get("numeric")) and all(NUMBER.match(c) for l in LOCALES for c in [*question["texts"][l]["answers"], *question["texts"][l]["decoys"]])
    for form, (rights, wrongs) in pools(question).items():
        by_value = numeric and form == "à l'endroit"
        if by_value:
            shown = {locale: numeric_draws(rights[locale], wrongs[locale]) for locale in LOCALES}
        else:
            draws = valid_draws(rights, wrongs)
            if not draws:
                errors.append(f"{qid} {form} : le bon choix est toujours le plus long, aucun tirage n'est possible (il faut un mauvais choix au moins aussi long, dans les deux langues)")
                continue
            if form == "à l'endroit":
                # Avec « Aucune de ces réponses », deux leurres seulement entourent la bonne réponse.
                if question.get("nota", True) and not valid_draws(rights, wrongs, 2):
                    errors.append(f"{qid} {form} : aucun tirage possible avec « Aucune de ces réponses »")
                for locale in LOCALES:
                    for r in sorted({r for r, _ in draws}):
                        longer = sum(len(visible(w)) >= len(visible(rights[locale][r])) for w in wrongs[locale])
                        if longer < 2:
                            errors.append(f"{qid} ({locale}) {form} : un seul leurre est aussi long que « {visible(rights[locale][r])} », il sortirait à chaque passage")
            shown = {locale: [(rights[locale][r], tuple(wrongs[locale][i] for i in chosen), 1) for r, chosen in draws] for locale in LOCALES}
        for locale in LOCALES:
            found = {name: guess_rate(score, shown[locale]) for name, score in strategies(locale, by_value).items()}
            if by_value:
                found["la valeur du milieu"] = median_rate(shown[locale])
            for name, rate in found.items():
                rates.setdefault((locale, name), []).append(rate)
                if rate > QUESTION_MAX:
                    errors.append(f"{qid} ({locale}) {form} : la stratégie « {name} » trouve la bonne réponse {rate:.0%} du temps (hasard : 25 %)")


def audit_lesson(quiz, lesson_rules=True):
    """Rend (défauts, taux moyens des stratégies de devinette). `lesson_rules` : vérifie aussi le nombre de questions."""
    errors, rates = [], {}
    questions = quiz.get("questions", [])
    lesson = quiz.get("lesson", "?")
    ids = [q.get("id") for q in questions]
    for qid in {i for i in ids if ids.count(i) > 1}:
        errors.append(f"{qid} : id en double")
    if lesson_rules:
        if not MIN_QUESTIONS <= len(questions) <= MAX_QUESTIONS:
            errors.append(f"{lesson} : {len(questions)} questions, il en faut de {MIN_QUESTIONS} à {MAX_QUESTIONS}")
        for level in (1, 2, 3):
            count = sum(q.get("level") == level for q in questions)
            if count < MIN_PER_LEVEL:
                errors.append(f"{lesson} : {count} question(s) de niveau {level}, {MIN_PER_LEVEL} au moins")
        nota = sum(q.get("nota", True) for q in questions)
        if questions and nota / len(questions) < MIN_NOTA_SHARE:
            errors.append(f"{lesson} : trop de questions refusent « Aucune de ces réponses » ({len(questions) - nota} sur {len(questions)})")
    for question in questions:
        audit_question(question, lesson, errors, rates)
    means = {key: sum(values) / len(values) for key, values in rates.items()}
    if lesson_rules:
        for (locale, name), mean in sorted(means.items()):
            if mean > LESSON_MAX:
                errors.append(f"{lesson} ({locale}) : sur la leçon, la stratégie « {name} » réussit {mean:.0%} du temps (hasard : 25 %, limite : {LESSON_MAX:.0%})")
    return errors, means


def lengths(quiz):
    """Pour qui écrit des questions : les choix de chaque jeu, du plus court au plus long, les bons marqués d'un +."""
    lines = []
    for question in quiz.get("questions", []):
        for form, (rights, wrongs) in pools(question).items():
            for locale in LOCALES:
                lines.append(f"{question['id']} ({locale}) {form}")
                rows = [(len(visible(t)), "+", t) for t in rights[locale]] + [(len(visible(t)), " ", t) for t in wrongs[locale]]
                lines += [f"  {size:3d} {mark} {visible(text)}" for size, mark, text in sorted(rows)]
    return lines


def main(argv):
    detail = "--longueurs" in argv
    files = [Path(a) for a in argv if not a.startswith("--")] or sorted(CONTENT_DIR.glob("*.json"))
    failed = False
    for path in files:
        quiz = json.loads(path.read_text(encoding="utf-8"))
        if detail:
            print(*lengths(quiz), sep="\n")
        errors, means = audit_lesson(quiz)
        worst = max(means.items(), key=lambda item: item[1], default=None)
        summary = f"meilleure devinette : « {worst[0][1]} » ({worst[0][0]}) {worst[1]:.0%}" if worst else "aucune question"
        print(f"{path.name} : {len(quiz.get('questions', []))} questions, {len(errors)} défaut(s), {summary}")
        for error in errors:
            print(f"  - {error}")
        failed = failed or bool(errors)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
