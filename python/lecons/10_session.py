from pxr import Sdf, Usd

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée, avec ses deux sublayers.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left, with its two sublayers.
stage = Usd.Stage.Open("shot.usda")
caisse = stage.GetPrimAtPath("/Set/Props/Crate")
poteau = stage.GetPrimAtPath("/Set/Pole")

#fr L'edit target est le layer où le stage écrit. À l'ouverture, c'est le root layer.
#fr GetDisplayName() rend le nom du fichier d'un layer.
#en The edit target is the layer the stage writes into. When the stage opens, it is the root layer.
#en GetDisplayName() returns the file name of a layer.
cible_au_depart = stage.GetEditTarget().GetLayer().GetDisplayName()
print(cible_au_depart)  # shot.usda

#fr SetEditTarget(layer) change ce layer. Sdf.Layer.FindOrOpen rend le layer d'un fichier : celui que le stage a déjà chargé.
#fr Les deux Set() écrivent des time samples dans anim.usda : shot.usda ne change pas.
#en SetEditTarget(layer) changes that layer. Sdf.Layer.FindOrOpen returns the layer of a file: the one the stage already loaded.
#en Both Set() calls write time samples in anim.usda: shot.usda does not change.
anim = Sdf.Layer.FindOrOpen("anim.usda")
stage.SetEditTarget(anim)
rotation = caisse.GetAttribute("xformOp:rotateXYZ")
rotation.Set((0, 45, 0), 1)
rotation.Set((0, 135, 0), 7)
print(rotation.Get(4))  # (0, 90, 0)

#fr Le session layer est le layer le plus fort du stage : le premier de GetLayerStack(). Il n'a pas de fichier.
#en The session layer is the strongest layer of the stage: the first of GetLayerStack(). It has no file.
session = stage.GetSessionLayer()
layer_stack = [layer.GetDisplayName() for layer in stage.GetLayerStack()]
print(layer_stack)  # ['shot-session.usda', 'shot.usda', 'lighting.usda', 'anim.usda']

#fr Une opinion écrite dans le session layer gagne sur celle de lighting.usda : Pole est caché.
#en An opinion written in the session layer wins over the one of lighting.usda: Pole is hidden.
stage.SetEditTarget(session)
visibilite = poteau.GetAttribute("visibility")
visibilite.Set("invisible")
dans_la_session = [visibilite.Get(), session.anonymous]
print(dans_la_session)  # ['invisible', True]

#fr Save() écrit les fichiers du stage : shot.usda et anim.usda. Le session layer n'est écrit nulle part.
#en Save() writes the files of the stage: shot.usda and anim.usda. The session layer is written nowhere.
stage.Save()

#fr Un stage ouvert à neuf a un session layer vide : Pole retrouve l'opinion de lighting.usda.
#en A freshly opened stage has an empty session layer: Pole gets back the opinion of lighting.usda.
rouvert = Usd.Stage.Open("shot.usda")
apres_ouverture = rouvert.GetPrimAtPath("/Set/Pole").GetAttribute("visibility").Get()
print(apres_ouverture)  # inherited

results = [
    cible_au_depart,
    rotation.Get(4),
    layer_stack,
    dans_la_session,
    apres_ouverture,
]

#fr ExportToString() rend le texte du root layer : il est le même qu'à l'ouverture.
#en ExportToString() returns the text of the root layer: it is the same as when the stage opened.
usda = stage.GetRootLayer().ExportToString()
print(usda)
