"""Le contenu du quiz : les questions s'écrivent en Python (lecons/), ce paquet en fait du JSON.

 - model.py : les fonctions avec lesquelles une leçon écrit ses questions. Ce qui porte sur l'API est
   calculé en exécutant le code avec usd-core, jamais recopié à la main.
 - build.py : écrit src/quiz/content/<leçon>.json ; `--check` échoue si un fichier n'est plus à jour.
 - audit.py : repère les QCM qui se trahissent par leur forme. Il ne lit que le JSON.
"""
