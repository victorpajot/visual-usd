"""Le contenu du quiz : générateur, fichiers JSON à jour, audit des QCM.

 - python/quiz/lecons/*.py produit src/quiz/content/*.json : les fichiers du repo doivent être à jour.
 - Chaque fichier de questions passe l'audit (python/quiz/audit.py).
 - L'audit doit repérer les défauts qu'il prétend repérer : chaque test abîme une bonne question.
"""

import copy
import json
from pathlib import Path

import pytest

from quiz import audit, build, model

ROOT = Path(__file__).resolve().parents[2]
EXEMPLE_PY = Path(__file__).resolve().parent / "exemples" / "quiz_exemple.py"
EXEMPLE_JSON = ROOT / "tests" / "quiz" / "exemple.json"


@pytest.fixture(scope="module")
def exemple():
    return build.build(EXEMPLE_PY)


def errors_of(quiz):
    return audit.audit_lesson(quiz, lesson_rules=False)[0]


def broken(exemple, question_id, change):
    """L'exemple, dont une question est modifiée par `change(question)`."""
    quiz = copy.deepcopy(exemple)
    change(next(q for q in quiz["questions"] if q["id"] == question_id))
    return quiz


def assert_flagged(errors, *words):
    assert any(all(w in e for w in words) for e in errors), f"aucun défaut ne contient {words} :\n" + "\n".join(errors)


# --- Générateur ------------------------------------------------------------------------------------------

def test_le_json_de_l_exemple_est_a_jour(exemple):
    """Pour le régénérer : `python -m pytest tests/test_quiz.py --update-quiz` depuis python/."""
    assert EXEMPLE_JSON.read_text(encoding="utf-8") == build.dump(exemple)


def test_les_json_des_lecons_sont_a_jour():
    assert build.main(["--check"]) == 0, "lancer `python -m quiz.build` depuis python/"


def test_la_bonne_reponse_vient_de_l_execution_du_script(exemple):
    compter = next(q for q in exemple["questions"] if q["id"] == "exemple-compter")
    assert compter["texts"]["fr"]["answers"] == ["3"]
    assert compter["explanationCode"].endswith("print(path.pathElementCount)  # 3")


def api(**changes):
    base = dict(
        id="x-a", level=2, source="code", figure="primTree",
        code='from pxr import Sdf\npath = Sdf.Path("/Set/Ball")\nprint(path.name)',
        decoys=["/Ball", "Set", "/Set", "Set/Ball", "/", "name"],
        truths=['path.name == "Ball"', "path.pathElementCount == 2", 'str(path.GetParentPath()) == "/Set"'],
        falsehoods=['path.name == "/Ball"', "path.pathElementCount == 1"],
        fr=dict(prompts=["a ?", "b ?"], reverse="c ?", card="d", explanation="e"),
        en=dict(prompts=["a?", "b?"], reverse="c?", card="d", explanation="e"),
    )
    return model.api_question(**{**base, **changes})


def test_une_question_d_api_calcule_sa_reponse():
    made = api()
    assert made["texts"]["en"]["answers"] == ["`Ball`"]
    assert made["texts"]["fr"]["decoys"][0] == "`/Ball`"
    assert made["texts"]["fr"]["reverse"]["truths"][0] == '`path.name == "Ball"`'


def test_un_leurre_qui_est_la_bonne_reponse_est_refuse():
    with pytest.raises(AssertionError, match="est la bonne réponse"):
        api(decoys=["Ball", "Set", "/Set", "Set/Ball", "/", "name"])


def test_une_comparaison_mal_rangee_est_refusee():
    with pytest.raises(AssertionError, match="devrait valoir True"):
        api(truths=['path.name == "Set"', "path.pathElementCount == 2", 'str(path.GetParentPath()) == "/Set"'])
    with pytest.raises(AssertionError, match="devrait valoir False"):
        api(falsehoods=['path.name == "Ball"', "path.pathElementCount == 1"])


def test_un_script_qui_n_affiche_pas_une_seule_ligne_est_refuse():
    with pytest.raises(AssertionError, match="un seul print"):
        api(code='from pxr import Sdf\npath = Sdf.Path("/Set/Ball")\nprint(path.name)\nprint(path)')


def test_les_resultats_annonces_dans_le_code_d_une_explication_sont_verifies():
    texts = dict(prompts=["a", "b"], reverse="c", truths=["t"], falsehoods=["f"], card="d", explanation="e")
    made = dict(id="x-b", level=3, source="code", figure="primTree", fr=model.statements(**texts), en=model.statements(**texts))
    model.question(**made, explanation_code="print(1 + 1)  # 2")
    with pytest.raises(AssertionError, match="annoncent"):
        model.question(**made, explanation_code="print(1 + 1)  # 3")
    with pytest.raises(AssertionError, match="n'est pas vrai"):
        model.question(**made, code="x = 1", checks=["x == 2"], explanation_code="x = 1")


# --- Audit -----------------------------------------------------------------------------------------------

def test_l_exemple_passe_l_audit(exemple):
    assert errors_of(exemple) == []


@pytest.mark.parametrize("path", sorted(build.CONTENT_DIR.glob("*.json")), ids=lambda p: p.stem)
def test_les_questions_d_une_lecon_passent_l_audit(path):
    errors, _ = audit.audit_lesson(json.loads(path.read_text(encoding="utf-8")))
    assert errors == []


def test_une_lecon_a_de_8_a_15_questions_sur_trois_niveaux(exemple):
    errors, _ = audit.audit_lesson(exemple)
    assert_flagged(errors, "3 questions", "de 8 à 15")
    quiz = copy.deepcopy(exemple)
    quiz["questions"] = [dict(q, id=f"{q['id']}-{k}", level=1) for k in range(3) for q in quiz["questions"]]
    errors, _ = audit.audit_lesson(quiz)
    assert not any("de 8 à 15" in e for e in errors)
    assert_flagged(errors, "niveau 2")


def test_la_bonne_reponse_la_plus_longue_est_reperee(exemple):
    def change(q):
        for locale in ("fr", "en"):
            q["texts"][locale]["why"]["answer"] += " Deux prims ne peuvent donc pas occuper la même."
    assert_flagged(errors_of(broken(exemple, "exemple-prim", change)), "pourquoi", "toujours le plus long")


def test_la_bonne_reponse_plus_longue_dans_une_seule_langue_est_reperee(exemple):
    def change(q):
        q["texts"]["en"]["why"]["answer"] = "The path is the address of the prim in the tree of the stage."
    assert_flagged(errors_of(broken(exemple, "exemple-prim", change)), "pourquoi", "toujours le plus long")


def test_un_seul_leurre_assez_long_est_repere(exemple):
    def change(q):
        for locale in ("fr", "en"):
            q["texts"][locale]["answers"] = ["33333"]
            q["texts"][locale]["decoys"] = ["0", "1", "2", "4", "5", "666666"]
        q.pop("numeric")
    assert_flagged(errors_of(broken(exemple, "exemple-compter", change)), "un seul leurre est aussi long")


def test_une_forme_differente_est_reperee(exemple):
    def no_period(q):
        q["texts"]["fr"]["decoys"][2] = q["texts"]["fr"]["decoys"][2].rstrip(".")
    assert_flagged(errors_of(broken(exemple, "exemple-prim", no_period)), "(fr)", "même forme")

    def lower(q):
        q["texts"]["en"]["reverse"]["truths"][0] = "two prims on the same stage never have the same path."
    assert_flagged(errors_of(broken(exemple, "exemple-prim", lower)), "(en)", "à l'envers", "même forme")


def test_un_leurre_trop_court_ou_trop_long_est_repere(exemple):
    def change(q):
        q["texts"]["fr"]["decoys"][0] = "Le path change."
    assert_flagged(errors_of(broken(exemple, "exemple-prim", change)), "s'écarte trop")


def test_toutes_ces_reponses_et_aucune_de_ces_reponses_sont_interdits(exemple):
    for banned in ("Toutes ces réponses sont justes pour un prim du stage.", "Aucune de ces réponses ne décrit un prim du stage USD."):
        def change(q, banned=banned):
            q["texts"]["fr"]["decoys"][1] = banned
        assert_flagged(errors_of(broken(exemple, "exemple-prim", change)), "interdit")


def test_un_doublon_est_repere(exemple):
    def change(q):
        q["texts"]["fr"]["decoys"][1] = q["texts"]["fr"]["decoys"][0].upper()
    assert_flagged(errors_of(broken(exemple, "exemple-prim", change)), "doublon")


def test_un_motif_reconnaissable_est_repere(exemple):
    """Toutes les affirmations fausses contiennent un mot absolu, aucune vraie n'en contient."""
    def change(q):
        t = q["texts"]["fr"]
        t["answers"] = [a.replace("n'ont jamais", "n'ont pas") for a in t["answers"]]
        t["decoys"] = [d.replace(".", " toujours.") for d in t["decoys"]]
    assert_flagged(errors_of(broken(exemple, "exemple-prim", change)), "celui sans mot absolu")


def test_la_reponse_seule_a_contenir_un_chiffre_est_reperee(exemple):
    def change(q):
        q["texts"]["fr"]["why"]["answer"] = "Le path est l'adresse du prim dans l'arbre du USD 1."
        q["texts"]["en"]["why"]["answer"] = "The path is the address of the prim in the USD 1 tree."
    assert_flagged(errors_of(broken(exemple, "exemple-prim", change)), "pourquoi", "le plus de chiffres")


def test_des_leurres_chiffres_d_un_seul_cote_sont_reperes(exemple):
    def change(q):
        for locale in ("fr", "en"):
            q["texts"][locale]["decoys"] = ["2", "4", "5", "6", "7", "8"]
    errors = errors_of(broken(exemple, "exemple-compter", change))
    assert_flagged(errors, "doivent entourer 3")


def test_une_valeur_chiffree_ne_se_devine_pas_a_son_rang(exemple):
    """Le moteur tire d'abord le rang de la bonne valeur : plus petite, plus grande ou au milieu, aucune stratégie ne gagne."""
    compter = next(q for q in exemple["questions"] if q["id"] == "exemple-compter")["texts"]["fr"]
    draws = audit.numeric_draws(compter["answers"], compter["decoys"])
    assert audit.guess_rate(lambda text: float(text), draws) == pytest.approx(0.25)
    assert audit.guess_rate(lambda text: -float(text), draws) == pytest.approx(0.25)
    assert audit.median_rate(draws) == pytest.approx(0.25)


def test_une_formulation_a_l_envers_sans_le_mot_fausse_est_reperee(exemple):
    def change(q):
        q["texts"]["fr"]["reverse"]["prompts"] = ["Laquelle de ces phrases ne décrit pas ce script ?"]
    assert_flagged(errors_of(broken(exemple, "exemple-compter", change)), "le mot « fausse »")


def test_deux_choix_chiffres_de_meme_valeur_sont_reperes(exemple):
    def change(q):
        for locale in ("fr", "en"):
            q["texts"][locale]["decoys"][0] = "3.0"
    assert_flagged(errors_of(broken(exemple, "exemple-compter", change)), "même valeur")


def test_trop_peu_de_leurres_ou_de_formulations_est_repere(exemple):
    def change(q):
        for locale in ("fr", "en"):
            q["texts"][locale]["decoys"] = q["texts"][locale]["decoys"][:5]
            q["texts"][locale]["prompts"] = q["texts"][locale]["prompts"][:1]
            q["texts"][locale]["reverse"]["prompts"] = []
    errors = errors_of(broken(exemple, "exemple-prim", change))
    assert_flagged(errors, "5 leurres")
    assert_flagged(errors, "formulations différentes")
    assert_flagged(errors, "pas de formulation à l'envers")


def test_des_listes_de_tailles_differentes_entre_les_langues_sont_reperees(exemple):
    def change(q):
        q["texts"]["en"]["decoys"].append("The path of a prim is chosen by the renderer at render time.")
    assert_flagged(errors_of(broken(exemple, "exemple-prim", change)), "même taille")


def test_une_explication_trop_courte_ou_sans_code_est_reperee(exemple):
    def short(q):
        q["texts"]["fr"]["explanation"] = "C'est le fallback."
    assert_flagged(errors_of(broken(exemple, "exemple-fallback", short)), "explication trop courte")

    def no_code(q):
        q.pop("explanationCode")
    assert_flagged(errors_of(broken(exemple, "exemple-fallback", no_code)), "code exact")


def test_le_devineur_au_hasard_reussit_une_fois_sur_quatre():
    draws = [("a", ("b", "c", "d"), 1)]
    assert audit.guess_rate(lambda text: 0, draws) == 0.25
    assert audit.guess_rate(lambda text: text == "a", draws) == 1
    assert audit.guess_rate(lambda text: text != "a", draws) == 0


def test_absolute_words_are_whole_words_outside_code():
    """« /Ball » ou « Usd.Stage.Open(all) » ne sont pas le mot « all » : le code et les morceaux de mots ne comptent pas."""
    absolute = audit.strategies("en", False)["celui avec un mot absolu"]
    assert absolute("`/Ball`") == 0
    assert absolute("The prim `all` is small.") == 0
    assert absolute("All prims are shown.") == 1
    assert audit.strategies("fr", False)["celui avec un mot absolu"]("Aucune valeur n'est écrite.") == 1
