"""Écrire les questions d'une leçon.

Une leçon (python/quiz/lecons/qNN_<id>.py) expose LESSON, l'id de la leçon, et QUESTIONS, une liste
faite avec les deux fonctions d'ici :

 - question(...) : des affirmations. `statements` range les vraies et les fausses ; à l'endroit, on
   cherche la vraie parmi trois fausses, à l'envers la fausse parmi trois vraies.
 - api_question(...) : un script et ce qu'il affiche. La bonne réponse est la sortie du script exécuté
   avec usd-core ; les lignes de la formulation à l'envers sont évaluées de la même façon.

Les textes suivent la syntaxe des leçons : `code`, **gras**, {{or:prim}}.
"""

import contextlib
import io
import re

PRINT_WITH_RESULT = re.compile(r"^print\(.*\)\s+# (.+)$")

#: Les formulations d'une question d'API : `fr=dict(**API["fr"], card=..., explanation=...)`.
API = {
    "fr": {"prompts": ["Qu'affiche ce script ?", "Quelle est la sortie de ce script ?"], "reverse": "Après ce script, laquelle de ces comparaisons est fausse ?"},
    "en": {"prompts": ["What does this script print?", "What is the output of this script?"], "reverse": "After this script, which of these comparisons is false?"},
}


def execute(code):
    """Exécute un script avec usd-core. Rend ses variables et les lignes qu'il affiche."""
    namespace = {}
    output = io.StringIO()
    with contextlib.redirect_stdout(output):
        exec(compile(code, "<quiz>", "exec"), namespace)  # noqa: S102 - le code est celui du repo
    return namespace, output.getvalue().splitlines()


def check_printed(code, where):
    """Dans un script d'explication, chaque `print(...)  # résultat` doit afficher ce résultat."""
    _, printed = execute(code)
    expected = [m.group(1) for line in code.splitlines() if (m := PRINT_WITH_RESULT.match(line))]
    if expected != printed:
        raise AssertionError(f"{where} : le script affiche {printed}, ses commentaires annoncent {expected}")


def statements(*, prompts, reverse, truths, falsehoods, card, explanation, context=None, why=None):
    """Les textes d'une question faite d'affirmations, dans une langue.

    prompts : les formulations à l'endroit (« laquelle est vraie ? ») ; reverse : celles à l'envers.
    why : (question, bonne raison, mauvaises raisons).
    """
    texts = {}
    if context:
        texts["context"] = context
    texts.update(
        prompts=list(prompts),
        answers=list(truths),
        decoys=list(falsehoods),
        reverse={"prompts": [reverse] if isinstance(reverse, str) else list(reverse), "truths": list(truths), "falsehoods": list(falsehoods)},
    )
    if why:
        texts["why"] = {"prompt": why[0], "answer": why[1], "decoys": list(why[2])}
    texts.update(card=card, explanation=explanation)
    return texts


def question(*, id, level, source, figure, fr, en, code=None, checks=(), explanation_code=None, nota=True):
    """Une question faite d'affirmations. `checks` : ce qui doit être vrai une fois `code` exécuté."""
    out = {"id": id, "level": level}
    if code:
        namespace, _ = execute(code)
        for check in checks:
            if eval(check, namespace) is not True:  # noqa: S307
                raise AssertionError(f"{id} : `{check}` n'est pas vrai après le script")
        out["code"] = code.strip("\n")
    elif checks:
        raise AssertionError(f"{id} : des vérifications sans script")
    if not nota:
        out["nota"] = False
    if explanation_code:
        check_printed(explanation_code, id)
        out["explanationCode"] = explanation_code.strip("\n")
    out.update(source=source, figure=figure, texts={"fr": fr, "en": en})
    return out


def api_question(*, id, level, source, figure, code, decoys, truths, falsehoods, fr, en, numeric=False, nota=True):
    """Une question sur ce qu'affiche un script.

    code : le script ; il finit par un seul `print(...)`, dont la sortie est la bonne réponse.
    decoys : les mauvaises sorties. truths, falsehoods : des comparaisons Python, vraies et fausses
    une fois le script exécuté, pour la formulation à l'envers.
    fr, en : dict(prompts, reverse, card, explanation, why=None).
    L'explication reçoit le script avec sa sortie en commentaire.
    """
    code = code.strip("\n")
    namespace, printed = execute(code)
    lines = code.splitlines()
    if len(printed) != 1 or not lines[-1].startswith("print(") or sum(line.startswith("print(") for line in lines) != 1:
        raise AssertionError(f"{id} : le script doit finir par un seul print, il affiche {printed}")
    answer = printed[0]
    wrap = (lambda text: text) if numeric else (lambda text: f"`{text}`")
    if answer in decoys:
        raise AssertionError(f"{id} : le leurre {answer} est la bonne réponse")
    for line, expected in [(t, True) for t in truths] + [(f, False) for f in falsehoods]:
        if eval(line, namespace) is not expected:  # noqa: S307
            raise AssertionError(f"{id} : `{line}` devrait valoir {expected}")

    def texts(t):
        out = {}
        if t.get("context"):
            out["context"] = t["context"]
        out.update(
            prompts=list(t["prompts"]),
            answers=[wrap(answer)],
            decoys=[wrap(d) for d in decoys],
            reverse={"prompts": [t["reverse"]], "truths": [f"`{line}`" for line in truths], "falsehoods": [f"`{line}`" for line in falsehoods]},
        )
        if t.get("why"):
            out["why"] = {"prompt": t["why"][0], "answer": t["why"][1], "decoys": list(t["why"][2])}
        out.update(card=t["card"], explanation=t["explanation"])
        return out

    out = {"id": id, "level": level, "code": code}
    if numeric:
        out["numeric"] = True
    if not nota:
        out["nota"] = False
    out.update(explanationCode=f"{code}  # {answer}", source=source, figure=figure, texts={"fr": texts(fr), "en": texts(en)})
    return out
