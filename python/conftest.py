"""Rend le paquet `quiz` importable depuis les tests, et ajoute l'option qui régénère le JSON d'exemple."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))


def pytest_addoption(parser):
    parser.addoption("--update-quiz", action="store_true", help="réécrit tests/quiz/exemple.json")


def pytest_configure(config):
    if config.getoption("--update-quiz"):
        from quiz import build

        root = Path(__file__).resolve().parents[1]
        source = Path(__file__).resolve().parent / "tests" / "exemples" / "quiz_exemple.py"
        (root / "tests" / "quiz" / "exemple.json").write_text(build.dump(build.build(source)), encoding="utf-8")
