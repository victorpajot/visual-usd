from pxr import Usd, UsdGeom

#fr Deux petits assets pour un panneau. Chacun écrit une couleur : l'un sera référencé, l'autre arrivera par un payload.
#en Two small assets for a sign. Each writes a colour: one will be referenced, the other will come through a payload.
for fichier, couleur in (("assets/sign.usda", (0, 1, 0)), ("assets/sign_payload.usda", (0, 1, 1))):
    asset = Usd.Stage.CreateNew(fichier)
    modele = UsdGeom.Cube.Define(asset, "/Sign")
    modele.CreateDisplayColorAttr([couleur])
    asset.SetDefaultPrim(modele.GetPrim())
    asset.Save()

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Un prim de base pour le specialize, avec sa couleur.
#en A base prim for the specialize, with its colour.
base = stage.CreateClassPrim("/_class_Base")
UsdGeom.Gprim(base).CreateDisplayColorAttr([(0, 0, 1)])

#fr Sign reçoit une couleur par chaque arc : specialize, payload, reference, variant set, inherit.
#en Sign receives a colour through each arc: specialize, payload, reference, variant set, inherit.
panneau = stage.DefinePrim("/Set/Props/Sign")
panneau.GetSpecializes().AddSpecialize("/_class_Base")
panneau.GetPayloads().AddPayload("assets/sign_payload.usda")
panneau.GetReferences().AddReference("assets/sign.usda")
teinte = panneau.GetVariantSets().AddVariantSet("tint")
teinte.AddVariant("yellow")
teinte.SetVariantSelection("yellow")
with teinte.GetVariantEditContext():
    UsdGeom.Gprim(panneau).CreateDisplayColorAttr([(1, 1, 0)])
panneau.GetInherits().AddInherit("/_class_Prop")

#fr Et une opinion locale, écrite sur le prim dans le plan.
#en And a local opinion, written on the prim in the shot.
UsdGeom.Gprim(panneau).CreateDisplayColorAttr([(1, 0, 0)])
UsdGeom.Xformable(panneau).AddTranslateOp().Set((6, 1, 0))

#fr PrimCompositionQuery rend les arcs qui composent un prim, du plus fort au plus faible. Le premier, root,
#fr est le prim lui-même dans le layer stack du plan : ses opinions locales.
#en PrimCompositionQuery returns the arcs that compose a prim, from strongest to weakest. The first one, root,
#en is the prim itself in the layer stack of the shot: its local opinions.
arcs = [arc.GetArcType().displayName for arc in Usd.PrimCompositionQuery(panneau).GetCompositionArcs()]
print(arcs)  # ['root', 'inherit', 'variant', 'reference', 'payload', 'specialize']

#fr GetPropertyStack rend les six opinions sur la couleur dans le même ordre. La plus forte gagne.
#en GetPropertyStack returns the six opinions on the colour in the same order. The strongest wins.
couleur = panneau.GetAttribute("primvars:displayColor")
opinions = [[spec.layer.GetDisplayName(), str(spec.path.GetParentPath())] for spec in couleur.GetPropertyStack()]
for opinion in opinions:
    print(opinion)
#fr ['shot.usda', '/Set/Props/Sign']                local
#fr ['shot.usda', '/_class_Prop']                   inherit
#fr ['shot.usda', '/Set/Props/Sign{tint=yellow}']   variant
#fr ['sign.usda', '/Sign']                          reference
#fr ['sign_payload.usda', '/Sign']                  payload
#fr ['shot.usda', '/_class_Base']                   specialize
#en ['shot.usda', '/Set/Props/Sign']                local
#en ['shot.usda', '/_class_Prop']                   inherit
#en ['shot.usda', '/Set/Props/Sign{tint=yellow}']   variant
#en ['sign.usda', '/Sign']                          reference
#en ['sign_payload.usda', '/Sign']                  payload
#en ['shot.usda', '/_class_Base']                   specialize
print(couleur.Get())  # [(1, 0, 0)]

#fr Derrière un arc, le même ordre a déjà rangé ce qu'il apporte. Le variant de Tree1 est écrit dans l'asset :
#fr il arrive avec le payload, après lui.
#en Behind an arc, the same order has already sorted what it brings. The variant of Tree1 is written in the
#en asset: it comes with the payload, after it.
arbre = stage.GetPrimAtPath("/Set/Tree1")
arcs_arbre = [arc.GetArcType().displayName for arc in Usd.PrimCompositionQuery(arbre).GetCompositionArcs()]
print(arcs_arbre)  # ['root', 'payload', 'variant']

results = [arcs, opinions, couleur.Get(), arcs_arbre]
usda = stage.GetRootLayer().ExportToString()
stage.Save()
