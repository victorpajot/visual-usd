from pxr import Usd, UsdGeom

#fr Dans l'asset, Tree reçoit le purpose render : sa géométrie est celle du rendu final.
#en In the asset, Tree receives the purpose render: its geometry is the one of the final render.
asset = Usd.Stage.Open("assets/tree.usda")
tree = UsdGeom.Imageable(asset.GetDefaultPrim())
tree.CreatePurposeAttr(UsdGeom.Tokens.render)

#fr Sa version légère : une boîte à la taille de l'arbre, de purpose proxy.
#en Its lightweight version: a box the size of the tree, of purpose proxy.
proxy = UsdGeom.Cube.Define(asset, "/Tree/Proxy")
proxy.CreateSizeAttr(2)
proxy.CreateDisplayColorAttr([(0, 0.5, 0)])
proxy.AddTranslateOp().Set((0, 1, 0))
proxy.AddScaleOp().Set((1, 2, 1))
proxy.CreatePurposeAttr(UsdGeom.Tokens.proxy)
asset.Save()

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")

#fr Dans le plan, le poteau sert de repère : guide.
#en In the shot, the pole is a marker: guide.
poteau = UsdGeom.Imageable.Get(stage, "/Set/Pole")
poteau.CreatePurposeAttr(UsdGeom.Tokens.guide)

#fr GetPurposeAttr().Get() lit l'attribut du prim. ComputePurpose() regarde aussi ses ancêtres :
#fr Crown n'écrit rien et reçoit le purpose de Tree1.
#en GetPurposeAttr().Get() reads the attribute of the prim. ComputePurpose() also looks at its ancestors:
#en Crown writes nothing and receives the purpose of Tree1.
purposes = []
for path in ("/Set/Tree1", "/Set/Tree1/Crown", "/Set/Tree1/Proxy", "/Set/Props/Ball"):
    prim = UsdGeom.Imageable.Get(stage, path)
    purposes.append([path, prim.GetPurposeAttr().Get(), prim.ComputePurpose()])
    print(purposes[-1])
#fr ['/Set/Tree1', 'render', 'render']
#fr ['/Set/Tree1/Crown', 'default', 'render']
#fr ['/Set/Tree1/Proxy', 'proxy', 'proxy']
#fr ['/Set/Props/Ball', 'default', 'default']
#en ['/Set/Tree1', 'render', 'render']
#en ['/Set/Tree1/Crown', 'default', 'render']
#en ['/Set/Tree1/Proxy', 'proxy', 'proxy']
#en ['/Set/Props/Ball', 'default', 'default']

#fr La géométrie du plan, rangée par purpose. Un moteur de rendu dessine default et render ;
#fr un viewport, default et proxy.
#en The geometry of the shot, sorted by purpose. A renderer draws default and render;
#en a viewport, default and proxy.
par_purpose = {"default": [], "render": [], "proxy": [], "guide": []}
for prim in stage.Traverse():
    if prim.IsA(UsdGeom.Gprim):
        purpose = UsdGeom.Imageable(prim).ComputePurpose()
        par_purpose[purpose].append(prim.GetName())
for purpose, noms in par_purpose.items():
    print(purpose, noms)
#fr default ['Ball', 'Crate', 'Cone', 'Body', 'Body', 'Body', 'Sign']
#fr render ['Crown', 'Trunk']
#fr proxy ['Proxy']
#fr guide ['Pole']
#en default ['Ball', 'Crate', 'Cone', 'Body', 'Body', 'Body', 'Sign']
#en render ['Crown', 'Trunk']
#en proxy ['Proxy']
#en guide ['Pole']

#fr visibility passe avant le purpose : un prim invisible cache ses descendants, quel que soit leur purpose.
#en visibility comes before the purpose: an invisible prim hides its descendants, whatever their purpose.
arbre = UsdGeom.Imageable.Get(stage, "/Set/Tree1")
arbre.MakeInvisible()
visibilites = []
for path in ("/Set/Tree1/Crown", "/Set/Tree1/Proxy"):
    prim = UsdGeom.Imageable.Get(stage, path)
    visibilites.append([path, prim.ComputeVisibility()])
print(visibilites)  # [['/Set/Tree1/Crown', 'invisible'], ['/Set/Tree1/Proxy', 'invisible']]
arbre.MakeVisible()

results = [purposes, [[purpose, noms] for purpose, noms in par_purpose.items()], visibilites]
usda = stage.GetRootLayer().ExportToString()
stage.Save()
