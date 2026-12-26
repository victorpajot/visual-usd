from pxr import Usd

#fr Open(fichier) rend le stage de shot.usda : la scène que la leçon précédente a laissée.
#en Open(file) returns the stage of shot.usda: the scene the previous lesson left.
stage = Usd.Stage.Open("shot.usda")
set_prim = stage.GetPrimAtPath("/Set")

#fr Une collection : une liste nommée de prims, portée par un prim.
#fr CollectionAPI s'applique plusieurs fois sur un prim : chaque collection a son nom.
#en A collection: a named list of prims, held by a prim.
#en CollectionAPI is applied several times on a prim: each collection has its name.
hero = Usd.CollectionAPI.Apply(set_prim, "hero")
print(set_prim.GetAppliedSchemas())  # ['CollectionAPI:hero']
print(hero.GetCollectionPath())  # /Set.collection:hero

#fr IncludePath écrit la relationship includes. Inclure un prim inclut ses descendants.
#en IncludePath writes the includes relationship. Including a prim includes its descendants.
hero.IncludePath("/Set/Props")
query = hero.ComputeMembershipQuery()
included = Usd.CollectionAPI.ComputeIncludedPaths(query, stage)
print(len(included))  # 8

#fr ExcludePath écrit la relationship excludes : une partie de ce qui est inclus en sort.
#en ExcludePath writes the excludes relationship: a part of what is included leaves.
hero.ExcludePath("/Set/Props/Sign")
query = hero.ComputeMembershipQuery()
inside = [
    query.IsPathIncluded("/Set/Props/Ball"),
    query.IsPathIncluded("/Set/Props/Sign"),
    query.IsPathIncluded("/Set/Pole"),
]
print(inside)  # [True, False, False]

#fr expansionRule dit jusqu'où va une inclusion. Sans valeur écrite : expandPrims, les descendants.
#fr explicitOnly s'arrête aux prims nommés.
#en expansionRule says how far an inclusion goes. With no value written: expandPrims, the descendants.
#en explicitOnly stops at the named prims.
rule = hero.GetExpansionRuleAttr()
print(rule.Get())  # expandPrims
rule.Set(Usd.Tokens.explicitOnly)
query = hero.ComputeMembershipQuery()
named = Usd.CollectionAPI.ComputeIncludedPaths(query, stage)
print([str(path) for path in named])  # ['/Set/Props']

#fr La scène garde expandPrims : Props et ses descendants, sans Sign.
#en The scene keeps expandPrims: Props and its descendants, without Sign.
rule.Set(Usd.Tokens.expandPrims)
query = hero.ComputeMembershipQuery()
members = Usd.CollectionAPI.ComputeIncludedPaths(query, stage)

results = [
    list(set_prim.GetAppliedSchemas()),
    str(hero.GetCollectionPath()),
    len(included),
    inside,
    [str(path) for path in named],
    [str(path) for path in members],
]
usda = stage.GetRootLayer().ExportToString()
stage.Save()
