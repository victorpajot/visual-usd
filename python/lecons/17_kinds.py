from pxr import Kind, Usd

#fr Dans chaque asset, le default prim est le prim que le plan référence. Usd.ModelAPI(prim) lit et écrit
#fr son kind : component, un asset complet.
#en In each asset, the default prim is the prim the shot references. Usd.ModelAPI(prim) reads and writes
#en its kind: component, a complete asset.
for file in ("assets/barrel.usda", "assets/tree.usda"):
    asset = Usd.Stage.Open(file)
    model_api = Usd.ModelAPI(asset.GetDefaultPrim())
    model_api.SetKind(Kind.Tokens.component)
    asset.Save()

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Le kind de Barrel1 arrive avec la reference. Mais ni Props ni Set n'ont de kind : Barrel1 n'est pas
#fr encore un model.
#en The kind of Barrel1 comes with the reference. But neither Props nor Set has a kind: Barrel1 is not a
#en model yet.
barrel1 = stage.GetPrimAtPath("/Set/Props/Barrel1")
before = [Usd.ModelAPI(barrel1).GetKind(), barrel1.IsModel()]
print(before)  # ['component', False]

#fr Du root jusqu'à un component, chaque prim porte un kind de groupe : assembly pour le décor entier,
#fr group pour Props.
#en From the root down to a component, each prim holds a group kind: assembly for the whole set,
#en group for Props.
set_model = Usd.ModelAPI(stage.GetPrimAtPath("/Set"))
set_model.SetKind(Kind.Tokens.assembly)
props_model = Usd.ModelAPI(stage.GetPrimAtPath("/Set/Props"))
props_model.SetKind(Kind.Tokens.group)
after = [Usd.ModelAPI(barrel1).GetKind(), barrel1.IsModel()]
print(after)  # ['component', True]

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
total = len(list(stage.Traverse()))
print(len(models), total)  # 6 17

#fr Les assets du plan : les components.
#en The assets of the shot: the components.
assets = [str(prim.GetPath()) for prim in stage.Traverse(Usd.PrimIsModel) if prim.IsComponent()]
print(assets)  # ['/Set/Props/Barrel1', '/Set/Props/Barrel2', '/Set/Props/Barrel3', '/Set/Tree1']

#fr Le kind de Tree1 est écrit dans le fichier de son payload : payload non chargé, il n'est plus lisible.
#en The kind of Tree1 is written in the file of its payload: with the payload unloaded, it can no longer be read.
tree1 = stage.GetPrimAtPath("/Set/Tree1")
stage.Unload("/Set/Tree1")
unloaded = [Usd.ModelAPI(tree1).GetKind(), tree1.IsModel()]
print(unloaded)  # ['', False]
stage.Load("/Set/Tree1")

results = [before, after, models, [len(models), total], assets, unloaded]
usda = stage.GetRootLayer().ExportToString()
stage.Save()
