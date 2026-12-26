from pxr import Usd, UsdGeom

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr CreateNew(fichier) crée un second layer : anim.usda.
#fr OverridePrim(path) y écrit un over : un prim spec qui ne définit pas le prim, il porte des opinions
#fr sur un prim défini dans un autre layer.
#en CreateNew(file) creates a second layer: anim.usda.
#en OverridePrim(path) writes an over in it: a prim spec that does not define the prim, it carries opinions
#en about a prim defined in another layer.
anim = Usd.Stage.CreateNew("anim.usda")
ball_anim = anim.OverridePrim("/Set/Props/Ball")
UsdGeom.Xformable(ball_anim).AddTranslateOp().Set((3, 2, 0))
crate_anim = anim.OverridePrim("/Set/Props/Crate")
UsdGeom.Xformable(crate_anim).AddRotateXYZOp().Set((0, 45, 0))
pole_anim = anim.OverridePrim("/Set/Pole")
UsdGeom.Imageable(pole_anim).CreateVisibilityAttr("invisible")
anim.Save()

#fr Un troisième layer, lighting.usda : une seule opinion, sur la visibility de Pole.
#en A third layer, lighting.usda: a single opinion, about the visibility of Pole.
lighting = Usd.Stage.CreateNew("lighting.usda")
pole_lighting = lighting.OverridePrim("/Set/Pole")
UsdGeom.Imageable(pole_lighting).CreateVisibilityAttr("inherited")
lighting.Save()

#fr subLayerPaths est la liste des sublayers du root layer. Le premier de la liste est le plus fort.
#en subLayerPaths is the list of the sublayers of the root layer. The first of the list is the strongest.
root = stage.GetRootLayer()
root.subLayerPaths.append("lighting.usda")
root.subLayerPaths.append("anim.usda")

#fr GetLayerStack() rend les layers du stage, du plus fort au plus faible.
#fr includeSessionLayers=False laisse de côté le session layer, un layer de travail vu deux leçons plus loin.
#en GetLayerStack() returns the layers of the stage, from strongest to weakest.
#en includeSessionLayers=False leaves out the session layer, a working layer seen two lessons later.
layer_stack = [layer.GetDisplayName() for layer in stage.GetLayerStack(includeSessionLayers=False)]
print(layer_stack)  # ['shot.usda', 'lighting.usda', 'anim.usda']

#fr GetPropertyStack() rend les opinions sur un attribut, la plus forte d'abord : une par layer qui l'écrit.
#fr Seul anim.usda parle de la rotation de Crate : son opinion s'applique.
#en GetPropertyStack() returns the opinions about an attribute, strongest first: one per layer that writes it.
#en Only anim.usda talks about the rotation of Crate: its opinion applies.
crate = stage.GetPrimAtPath("/Set/Props/Crate")
rotation = crate.GetAttribute("xformOp:rotateXYZ")
rotation_layers = [spec.layer.GetDisplayName() for spec in rotation.GetPropertyStack()]
print(rotation_layers, rotation.Get())  # ['anim.usda'] (0, 45, 0)

#fr Deux sublayers parlent de la visibility de Pole : lighting.usda est avant anim.usda dans la liste, il gagne.
#en Two sublayers talk about the visibility of Pole: lighting.usda comes before anim.usda in the list, it wins.
pole = stage.GetPrimAtPath("/Set/Pole")
visibility = pole.GetAttribute("visibility")
visibility_layers = [spec.layer.GetDisplayName() for spec in visibility.GetPropertyStack()]
print(visibility_layers, visibility.Get())  # ['lighting.usda', 'anim.usda'] inherited

#fr Le root layer écrit déjà la translation de Ball : il passe avant ses sublayers, anim.usda n'y change rien.
#en The root layer already writes the translation of Ball: it comes before its sublayers, anim.usda changes nothing.
ball = stage.GetPrimAtPath("/Set/Props/Ball")
translation = ball.GetAttribute("xformOp:translate")
translation_layers = [spec.layer.GetDisplayName() for spec in translation.GetPropertyStack()]
print(translation_layers, translation.Get())  # ['shot.usda', 'anim.usda'] (0, 2, 0)

#fr GetPrimStack() rend les prim specs dont Pole est fait : un def dans shot.usda, un over par sublayer.
#en GetPrimStack() returns the prim specs Pole is made of: a def in shot.usda, an over per sublayer.
specs = [[spec.layer.GetDisplayName(), str(spec.specifier)] for spec in pole.GetPrimStack()]
print(specs)

results = [
    layer_stack,
    rotation_layers,
    rotation.Get(),
    visibility_layers,
    visibility.Get(),
    translation_layers,
    translation.Get(),
    specs,
]

#fr ExportToString() rend le texte du root layer : il cite ses sublayers, il ne contient pas leurs opinions.
#en ExportToString() returns the text of the root layer: it lists its sublayers, it does not contain their opinions.
usda = root.ExportToString()
print(usda)

#fr Save() écrit shot.usda. anim.usda et lighting.usda sont déjà sur le disque.
#en Save() writes shot.usda. anim.usda and lighting.usda are already on disk.
stage.Save()
