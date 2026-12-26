from pxr import Sdf, Usd, UsdGeom
from pxr import UsdLux, UsdRender, UsdShade

#fr Open(fichier) rend le stage de shot.usda : la
#fr scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the
#en scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Hydra lit le stage composé, pas les fichiers.
#fr Pour dessiner un prim, il lui faut ce que
#fr l'API donne déjà. Ici, pour Crate.
#en Hydra reads the composed stage, not the files.
#en To draw a prim, it needs answers the API
#en already gives. Here, for Crate.
crate = stage.GetPrimAtPath("/Set/Props/Crate")

#fr Le dessiner ? Son purpose, sa visibilité.
#en Draw it? Its purpose, its visibility.
dessin = UsdGeom.Imageable(crate)
purpose = dessin.ComputePurpose()
visibilite = dessin.ComputeVisibility()
print(purpose, visibilite)  # default inherited

#fr Où ? Sa matrice dans le monde.
#en Where? Its matrix in the world.
temps = Usd.TimeCode.Default()
place = UsdGeom.Xformable(crate)
monde = place.ComputeLocalToWorldTransform(
    temps)
position = monde.ExtractTranslation()
print(position)  # (-2, 0, 0)

#fr Avec quel material ?
#en With which material?
binding = UsdShade.MaterialBindingAPI(crate)
wood = binding.ComputeBoundMaterial()[0]
print(wood.GetPath())  # /Set/Looks/Wood

#fr Éclairé par quelles lampes ? Chaque lampe
#fr répond par sa collection lightLink.
#en Lit by which lights? Each light answers
#en through its lightLink collection.
chemin = crate.GetPath()
lampes = ["/Set/Lights/Key", "/Set/Lights/Fill"]
eclaire = []
for chemin_lampe in lampes:
    lampe = stage.GetPrimAtPath(chemin_lampe)
    lien = UsdLux.LightAPI(lampe)
    membres = lien.GetLightLinkCollectionAPI()
    question = membres.ComputeMembershipQuery()
    oui = question.IsPathIncluded(chemin)
    eclaire.append(oui)
print(eclaire)  # [True, True]

#fr Un render delegate branche un moteur de rendu
#fr sur Hydra, et nomme son render context :
#fr glslfx pour Storm, le moteur du viewport de
#fr usdview. Un material porte une sortie par
#fr render context. Ici, un second shader, pour
#fr Storm seulement.
#en A render delegate plugs a renderer into
#en Hydra, and names its render context: glslfx
#en for Storm, the renderer of the usdview
#en viewport. A material holds one output per
#en render context. Here, a second shader, for
#en Storm only.
viewport = UsdShade.Shader.Define(
    stage, "/Set/Looks/Wood/Viewport")
viewport.CreateIdAttr("UsdPreviewSurface")
couleur = viewport.CreateInput(
    "diffuseColor", Sdf.ValueTypeNames.Color3f)
couleur.Set((0.25, 0.5, 0.75))
sortie = wood.CreateSurfaceOutput("glslfx")
source = viewport.ConnectableAPI()
sortie.ConnectToSource(source, "surface")
nom = sortie.GetFullName()
print(nom)  # outputs:glslfx:surface

#fr ComputeSurfaceSource(render context) rend le
#fr shader que ce moteur lit. Sans sortie à son
#fr nom, la sortie universelle outputs:surface
#fr répond.
#en ComputeSurfaceSource(render context) returns
#en the shader this renderer reads. With no
#en output under its name, the universal output
#en outputs:surface answers.
storm = wood.ComputeSurfaceSource("glslfx")[0]
print(storm.GetPrim().GetName())  # Viewport
autre = wood.ComputeSurfaceSource("ri")[0]
print(autre.GetPrim().GetName())  # Surface

#fr L'application choisit les purposes à
#fr dessiner. Pour l'image finale, le
#fr RenderSettings les liste.
#en The application chooses the purposes to
#en draw. For the final image, the
#en RenderSettings lists them.
rendu = UsdRender.Settings
settings = rendu.GetStageRenderSettings(stage)
liste = settings.GetIncludedPurposesAttr()
purposes = liste.Get()
print(purposes)  # [default, render]

stage.Save()

results = [
    purpose,
    visibilite,
    list(position),
    str(wood.GetPath()),
    eclaire,
    nom,
    str(storm.GetPath()),
    str(autre.GetPath()),
    list(purposes),
]
usda = stage.GetRootLayer().ExportToString()
