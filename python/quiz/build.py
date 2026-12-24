"""Écrit le JSON du quiz à partir des questions écrites en Python.

    python -m quiz.build            écrit src/quiz/content/<leçon>.json pour chaque leçon de quiz/lecons
    python -m quiz.build --check    n'écrit rien ; échoue si un fichier du repo n'est plus à jour

À lancer depuis le dossier python/, avec usd-core installé (pip install -r requirements.txt).
"""

import json
import runpy
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LESSONS_DIR = Path(__file__).resolve().parent / "lecons"
CONTENT_DIR = ROOT / "src" / "quiz" / "content"
FORMAT = 1


def lesson_files():
    return sorted(LESSONS_DIR.glob("q[0-9]*.py"))


def build(source):
    """Exécute un fichier de questions et rend son contenu : {format, lesson, questions}."""
    module = runpy.run_path(str(source))
    return {"format": FORMAT, "lesson": module["LESSON"], "questions": module["QUESTIONS"]}


def dump(quiz):
    return json.dumps(quiz, ensure_ascii=False, indent=2) + "\n"


def target(quiz):
    return CONTENT_DIR / f"{quiz['lesson']}.json"


def main(argv):
    check = "--check" in argv
    stale = []
    for source in lesson_files():
        quiz = build(source)
        path = target(quiz)
        text = dump(quiz)
        if check:
            if not path.exists() or path.read_text(encoding="utf-8") != text:
                stale.append(path.relative_to(ROOT))
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding="utf-8")
            print(f"{path.relative_to(ROOT)} : {len(quiz['questions'])} questions")
    expected = {f"{build(source)['lesson']}.json" for source in lesson_files()} if check else None
    if check:
        stale += [path.relative_to(ROOT) for path in sorted(CONTENT_DIR.glob("*.json")) if path.name not in expected]
    if stale:
        print("Pas à jour (lancer `python -m quiz.build` depuis python/) :", *stale, sep="\n  ")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
