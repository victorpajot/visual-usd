from pxr import Kind, Usd

#fr Dans chaque asset, le default prim est le prim que le plan référence. Usd.ModelAPI(prim) lit et écrit
#fr son kind : component, un asset complet.
#en In each asset, the default prim is the prim the shot references. Usd.ModelAPI(prim) reads and writes
#en its kind: component, a complete asset.
for fichier in ("assets/barrel.usda", "assets/tree.usda"):
    asset = Usd.Stage.Open(fichier)
    modele = Usd.ModelAPI(asset.GetDefaultPrim())
    modele.SetKind(Kind.Tokens.component)
    asset.Save()

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Le kind de Barrel1 arrive avec la reference. Mais ni Props ni Set n'ont de kind : Barrel1 n'est pas
#fr encore un model.
#en The kind of Barrel1 comes with the reference. But neither Props nor Set has a kind: Barrel1 is not a
#en model yet.
tonneau = stage.GetPrimAtPath("/Set/Props/Barrel1")
avant = [Usd.ModelAPI(tonneau).GetKind(), tonneau.IsModel()]
print(avant)  # ['component', False]

#fr Du root jusqu'à un component, chaque prim porte un kind de groupe : assembly pour le décor entier,
#fr group pour Props.
#en From the root down to a component, each prim holds a group kind: assembly for the whole set,
#en group for Props.
decor = Usd.ModelAPI(stage.GetPrimAtPath("/Set"))
decor.SetKind(Kind.Tokens.assembly)
props = Usd.ModelAPI(stage.GetPrimAtPath("/Set/Props"))
props.SetKind(Kind.Tokens.group)
apres = [Usd.ModelAPI(tonneau).GetKind(), tonneau.IsModel()]
print(apres)  # ['component', True]

#fr Traverse(Usd.PrimIsModel) parcourt la model hierarchy : il s'arrête aux components, sans descendre
#fr dans leur géométrie.
#en Traverse(Usd.PrimIsModel) walks the model hierarchy: it stops at components, without going down
#en into their geometry.
models = [[str(prim.GetPath()), Usd.ModelAPI(prim).GetKind()] for prim in stage.Traverse(Usd.PrimIsModel)]
for model in models:
    print(model)
#fr ['/Set', 'assembly']
#fr ['/Set/Props', 'group']
#fr ['/Set/Props/Barrel1', 'component']
#fr ['/Set/Props/Barrel2', 'component']
#fr ['/Set/Props/Barrel3', 'component']
#fr ['/Set/Tree1', 'component']
#en ['/Set', 'assembly']
#en ['/Set/Props', 'group']
#en ['/Set/Props/Barrel1', 'component']
#en ['/Set/Props/Barrel2', 'component']
#en ['/Set/Props/Barrel3', 'component']
#en ['/Set/Tree1', 'component']
tous = len(list(stage.Traverse()))
print(len(models), tous)  # 6 17

#fr Les assets du plan : les components.
#en The assets of the shot: the components.
assets = [str(prim.GetPath()) for prim in stage.Traverse(Usd.PrimIsModel) if prim.IsComponent()]
print(assets)  # ['/Set/Props/Barrel1', '/Set/Props/Barrel2', '/Set/Props/Barrel3', '/Set/Tree1']

#fr Le kind de Tree1 est écrit dans le fichier de son payload : payload non chargé, il n'est plus lisible.
#en The kind of Tree1 is written in the file of its payload: with the payload unloaded, it can no longer be read.
arbre = stage.GetPrimAtPath("/Set/Tree1")
stage.Unload("/Set/Tree1")
non_charge = [Usd.ModelAPI(arbre).GetKind(), arbre.IsModel()]
print(non_charge)  # ['', False]
stage.Load("/Set/Tree1")

results = [avant, apres, models, [len(models), tous], assets, non_charge]
usda = stage.GetRootLayer().ExportToString()
stage.Save()
