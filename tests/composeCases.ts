/**
 * Des petits plans de plusieurs layers, écrits à la main : la CI les donne au mini moteur et à pxr, et
 * compare les stages composés (fixtures/lecons.json, `composeCases`). Chaque cas vise une règle de composition.
 */
export const COMPOSE_CASES: { name: string; files: Record<string, string>; /** Le texte du session layer, s'il a des opinions. */ session?: string }[] = [
  {
    name: 'ordre des enfants : le layer le plus faible d\'abord',
    files: {
      'shot.usda': '#usda 1.0\n(\n    subLayers = [\n        @a.usda@,\n        @b.usda@\n    ]\n)\n\ndef Xform "Set"\n{\n    def Sphere "Ball"\n    {\n    }\n\n    def Cube "Crate"\n    {\n    }\n}\n\n',
      'a.usda': '#usda 1.0\n\nover "Set"\n{\n    def Cone "Cone"\n    {\n    }\n\n    over "Crate"\n    {\n        double size = 3\n    }\n}\n\n',
      'b.usda': '#usda 1.0\n\ndef Scope "Extra"\n{\n}\n\nover "Set"\n{\n    over "Crate"\n    {\n        double size = 4\n    }\n\n    def Cylinder "Pole"\n    {\n    }\n}\n\n',
    },
  },
  {
    name: 'time samples : une valeur par défaut plus forte les cache',
    files: {
      'shot.usda': '#usda 1.0\n(\n    subLayers = [\n        @a.usda@,\n        @b.usda@\n    ]\n)\n\ndef Xform "Set"\n{\n    def Sphere "Ball"\n    {\n        double radius = 2\n    }\n\n    def Cube "Crate"\n    {\n        double size.timeSamples = {\n            1: 1,\n            5: 3,\n        }\n    }\n\n    def Cylinder "Pole"\n    {\n    }\n}\n\n',
      'a.usda': '#usda 1.0\n\nover "Set"\n{\n    over "Ball"\n    {\n        double radius.timeSamples = {\n            1: 1,\n            5: 5,\n        }\n    }\n\n    over "Crate"\n    {\n        double size = 4\n    }\n\n    over "Pole"\n    {\n        double height.timeSamples = {\n            2: 2,\n            4: 6,\n        }\n    }\n}\n\n',
      'b.usda': '#usda 1.0\n\nover "Set"\n{\n    over "Pole"\n    {\n        double height = 5\n        double height.timeSamples = {\n            1: 1,\n            3: 3,\n        }\n        double radius = 2\n    }\n}\n\n',
    },
  },
  {
    name: 'genre et type : le def d\'un sublayer, les over seuls, les classes',
    files: {
      'shot.usda': '#usda 1.0\n(\n    subLayers = [\n        @a.usda@,\n        @b.usda@\n    ]\n)\n\nover "Set"\n{\n    over "Ball"\n    {\n        double radius = 3\n    }\n\n    over "Ghost"\n    {\n        double radius = 3\n    }\n\n    over Cube "Typed"\n    {\n    }\n}\n\n',
      'a.usda': '#usda 1.0\n\ndef Xform "Set"\n{\n    def Sphere "Ball"\n    {\n    }\n\n    class Sphere "_class_Ball"\n    {\n    }\n\n    def "Typed"\n    {\n        double size = 5\n    }\n}\n\n',
      'b.usda': '#usda 1.0\n\ndef Scope "Set"\n{\n    def Cube "Ball"\n    {\n        double radius = 1\n        double size = 4\n    }\n\n    def Sphere "Typed"\n    {\n    }\n}\n\n',
    },
  },
  {
    name: 'sublayers de sublayers, et API schemas de deux layers',
    files: {
      'shot.usda': '#usda 1.0\n(\n    subLayers = [\n        @a.usda@,\n        @b.usda@\n    ]\n)\n\ndef Xform "Set"\n{\n    def Sphere "Ball"\n    {\n    }\n}\n\n',
      'a.usda': '#usda 1.0\n(\n    subLayers = [\n        @c.usda@\n    ]\n)\n\nover "Set"\n{\n    over "Ball" (\n        prepend apiSchemas = ["VisibilityAPI"]\n    )\n    {\n        token purpose = "render"\n    }\n}\n\n',
      'b.usda': '#usda 1.0\n\nover "Set"\n{\n    over "Ball"\n    {\n        double radius = 2\n        token visibility = "invisible"\n    }\n}\n\n',
      'c.usda': '#usda 1.0\n\nover "Set"\n{\n    over "Ball"\n    {\n        token purpose = "proxy"\n        double radius = 3\n        token renderVisibility = "invisible"\n    }\n}\n\n',
    },
  },
  {
    name: 'session layer : plus fort que le root layer, time samples compris',
    files: {
      'shot.usda': '#usda 1.0\n(\n    subLayers = [\n        @a.usda@\n    ]\n)\n\ndef Xform "Set"\n{\n    def Sphere "Ball"\n    {\n        double radius = 2\n    }\n\n    def Cube "Crate"\n    {\n        double size.timeSamples = {\n            1: 1,\n            5: 3,\n        }\n    }\n}\n\n',
      'a.usda': '#usda 1.0\n\nover "Set"\n{\n    over "Ball"\n    {\n        token visibility = "invisible"\n    }\n}\n\n',
    },
    session: '#usda 1.0\n\nover "Set"\n{\n    over "Ball"\n    {\n        double radius = 5\n        token visibility = "inherited"\n    }\n\n    over "Crate"\n    {\n        double size = 4\n    }\n\n    over "Ghost"\n    {\n    }\n}\n\n',
  },
  {
    name: 'references : default prim, path explicite, opinions locales, reference interne',
    files: {
      'shot.usda': '#usda 1.0\n\ndef Xform "Set"\n{\n    def "A" (\n        prepend references = @assets/barrel.usda@\n    )\n    {\n        double3 xformOp:translate = (1, 0, 0)\n        uniform token[] xformOpOrder = ["xformOp:translate"]\n\n        over "Body"\n        {\n            double radius = 2\n        }\n\n        def Cube "Extra"\n        {\n        }\n    }\n\n    def "B" (\n        prepend references = @assets/barrel.usda@</Keg>\n    )\n    {\n    }\n\n    def "D" (\n        prepend references = </Set/A>\n    )\n    {\n    }\n\n    over "E" (\n        prepend references = [\n            @assets/barrel.usda@</Keg>,\n            @assets/barrel.usda@\n        ]\n    )\n    {\n    }\n}\n\n',
      'assets/barrel.usda': '#usda 1.0\n(\n    defaultPrim = "Barrel"\n)\n\ndef Xform "Barrel"\n{\n    def Cylinder "Body"\n    {\n        double height = 2\n        double radius = 1\n    }\n}\n\ndef Cylinder "Keg"\n{\n    double height = 1\n    double radius = 0.5\n}\n\n',
    },
  },
  {
    name: 'inherits : classe du plan, classe d\'un asset, classe de l\'asset reprise par le plan',
    files: {
      'shot.usda': '#usda 1.0\n\ndef Xform "Set"\n{\n    def Cone "Cone" (\n        prepend inherits = </_class_Prop>\n    )\n    {\n    }\n\n    def "Barrel1" (\n        prepend references = @assets/barrel.usda@\n    )\n    {\n    }\n\n    def "Barrel2" (\n        prepend inherits = </_class_Prop>\n        prepend references = @assets/barrel.usda@\n    )\n    {\n        over "Body"\n        {\n            double height = 6\n        }\n    }\n}\n\nclass "_class_Prop"\n{\n    double height = 5\n    color3f[] primvars:displayColor = [(1, 1, 0)]\n\n    over "Body"\n    {\n        double height = 7\n        color3f[] primvars:displayColor = [(1, 1, 0)]\n    }\n}\n\nclass "_class_Barrel"\n{\n    over "Body"\n    {\n        double radius = 3\n    }\n}\n\n',
      'assets/barrel.usda': '#usda 1.0\n(\n    defaultPrim = "Barrel"\n)\n\ndef Xform "Barrel" (\n    prepend inherits = </_class_Barrel>\n)\n{\n    def Cylinder "Body"\n    {\n        double height = 2\n        double radius = 1\n    }\n}\n\nclass "_class_Barrel"\n{\n    over "Body"\n    {\n        uniform token axis = "Y"\n        double height = 4\n        double radius = 2\n    }\n}\n\n',
    },
  },
  {
    name: 'specializes et payload : plus faibles qu\'une reference',
    files: {
      'shot.usda': '#usda 1.0\n\ndef Xform "Set"\n{\n    def "ByInherit" (\n        prepend inherits = </Base>\n        prepend references = @assets/metal.usda@\n    )\n    {\n    }\n\n    def "BySpecialize" (\n        prepend references = @assets/metal.usda@\n        prepend specializes = </Base>\n    )\n    {\n    }\n\n    def "Loaded" (\n        prepend payload = @assets/metal.usda@\n        prepend references = @assets/metal.usda@</Other>\n    )\n    {\n    }\n}\n\ndef Sphere "Base"\n{\n    double radius = 4\n    token visibility = "invisible"\n}\n\nover "BaseAsset"\n{\n    token purpose = "render"\n}\n\n',
      'assets/metal.usda': '#usda 1.0\n(\n    defaultPrim = "Metal"\n)\n\ndef Sphere "Metal" (\n    prepend specializes = </BaseAsset>\n)\n{\n    double radius = 2\n}\n\ndef Sphere "BaseAsset"\n{\n    token purpose = "proxy"\n    double radius = 9\n    token visibility = "invisible"\n}\n\ndef Cube "Other"\n{\n    double radius = 6\n    double size = 3\n}\n\n',
    },
  },
  {
    name: 'variants : choix de l\'asset, choix du plan, choix d\'un sublayer, opinion locale, variant absent, reference dans un variant',
    files: {
      'shot.usda': '#usda 1.0\n(\n    subLayers = [\n        @a.usda@\n    ]\n)\n\ndef Xform "Set"\n{\n    def "A" (\n        prepend references = @assets/tree.usda@\n    )\n    {\n    }\n\n    def "B" (\n        prepend references = @assets/tree.usda@\n        variants = {\n            string season = "autumn"\n            string size = "big"\n        }\n    )\n    {\n    }\n\n    def "C" (\n        prepend references = @assets/tree.usda@\n        variants = {\n            string season = "autumn"\n        }\n    )\n    {\n        over "Crown"\n        {\n            color3f[] primvars:displayColor = [(1, 0, 0)]\n            double radius = 5\n        }\n    }\n\n    def "D" (\n        prepend references = @assets/tree.usda@\n        variants = {\n            string season = "winter"\n        }\n    )\n    {\n    }\n\n    def Xform "E" (\n        variants = {\n            string model = "tree"\n        }\n        prepend variantSets = "model"\n    )\n    {\n        variantSet "model" = {\n            "none" {\n\n            }\n            "tree" (\n                prepend references = @assets/tree.usda@\n            ) {\n                string note = "tree"\n\n                def Cube "Base"\n                {\n                    double size = 1\n                }\n\n            }\n        }\n    }\n\n    def "F" (\n        prepend references = @assets/tree.usda@\n        variants = {\n            string season = "autumn"\n        }\n    )\n    {\n    }\n}\n\n',
      'a.usda': '#usda 1.0\n\nover "Set"\n{\n    over "F" (\n        variants = {\n            string season = "summer"\n            string size = "big"\n        }\n    )\n    {\n    }\n\n    over "A" (\n        variants = {\n            string season = "autumn"\n        }\n    )\n    {\n    }\n}\n\n',
      'assets/tree.usda': '#usda 1.0\n(\n    defaultPrim = "Tree"\n)\n\ndef Xform "Tree" (\n    variants = {\n        string season = "summer"\n    }\n    prepend variantSets = ["season", "size"]\n)\n{\n    def Cylinder "Trunk"\n    {\n        double height = 2\n    }\n\n    def Cone "Crown"\n    {\n        double radius = 1\n    }\n    variantSet "season" = {\n        "autumn" {\n            over "Crown"\n            {\n                color3f[] primvars:displayColor = [(1, 0.5, 0)]\n            }\n\n        }\n        "summer" {\n            over "Crown"\n            {\n                color3f[] primvars:displayColor = [(0, 0.5, 0)]\n                double radius = 3\n            }\n\n            def Sphere "Fruit"\n            {\n            }\n\n        }\n    }\n    variantSet "size" = {\n        "big" {\n            over "Trunk"\n            {\n                double height = 6\n                double radius = 0.5\n            }\n\n        }\n        "small" {\n\n        }\n    }\n}\n\ndef Cylinder "Keg"\n{\n    double height = 1\n}\n\n',
    },
  },
  {
    name: 'instances : prototype partagé, opinions locales ignorées, instanceable sans arc, arc d\'un ancêtre',
    files: {
      'shot.usda': '#usda 1.0\n\ndef Xform "Set"\n{\n    def "A" (\n        instanceable = true\n        prepend references = @assets/barrel.usda@\n    )\n    {\n        double3 xformOp:translate = (1, 0, 0)\n        uniform token[] xformOpOrder = ["xformOp:translate"]\n\n        over "Body"\n        {\n            double radius = 2\n        }\n\n        def Cube "Extra"\n        {\n        }\n    }\n\n    def "B" (\n        instanceable = true\n        prepend references = @assets/barrel.usda@\n    )\n    {\n    }\n\n    def "C" (\n        prepend references = @assets/barrel.usda@\n    )\n    {\n        over "Body" (\n            instanceable = true\n        )\n        {\n            double radius = 3\n        }\n    }\n\n    def Xform "D" (\n        instanceable = true\n    )\n    {\n        def Cube "Child"\n        {\n        }\n    }\n\n    def "E" (\n        instanceable = true\n        prepend references = @assets/barrel.usda@</Keg>\n    )\n    {\n    }\n\n    def "F" (\n        prepend inherits = </_class_Prop>\n        instanceable = true\n        prepend references = @assets/barrel.usda@\n    )\n    {\n    }\n\n    def "G" (\n        instanceable = false\n        prepend references = @assets/barrel.usda@\n    )\n    {\n        over "Body"\n        {\n            double radius = 4\n        }\n    }\n\n    def Sphere "H" (\n        prepend inherits = </_class_Prop>\n        instanceable = true\n    )\n    {\n    }\n}\n\nclass "_class_Prop"\n{\n    over "Body"\n    {\n        double height = 9\n    }\n}\n\nclass "_class_Barrel"\n{\n    over "Body"\n    {\n        double radius = 7\n    }\n}\n\n',
      'assets/barrel.usda': '#usda 1.0\n(\n    defaultPrim = "Barrel"\n)\n\ndef Xform "Barrel" (\n    prepend inherits = </_class_Barrel>\n)\n{\n    def Cylinder "Body"\n    {\n        double height = 2\n        double radius = 1\n    }\n}\n\nclass "_class_Barrel"\n{\n    over "Body"\n    {\n        uniform token axis = "Y"\n    }\n}\n\ndef Cylinder "Keg"\n{\n    double height = 1\n    double radius = 0.5\n}\n\n',
    },
  },
  {
    name: 'collections : expandPrims, explicitOnly, une inclusion sous une exclusion, includeRoot, une collection vide',
    files: {
      'shot.usda': '#usda 1.0\n\ndef Xform "Set" (\n    prepend apiSchemas = ["CollectionAPI:everything", "CollectionAPI:explicit", "CollectionAPI:nested", "CollectionAPI:root", "CollectionAPI:onlyExcludes", "CollectionAPI:empty"]\n)\n{\n    prepend rel collection:everything:includes = </Set>\n    uniform token collection:explicit:expansionRule = "explicitOnly"\n    rel collection:explicit:includes = [\n        </Set/Nope>,\n        </Set/A>,\n        </Set/A/Leaf>,\n    ]\n    rel collection:nested:excludes = </Set/A>\n    rel collection:nested:includes = [\n        </Set>,\n        </Set/A/Leaf>,\n    ]\n    prepend rel collection:onlyExcludes:excludes = </Set/B>\n    prepend rel collection:root:excludes = </Set/B>\n    uniform bool collection:root:includeRoot = 1\n\n    def Xform "A"\n    {\n        def Sphere "Leaf"\n        {\n        }\n\n        def Cube "Other"\n        {\n        }\n    }\n\n    def Xform "B"\n    {\n        def Sphere "Leaf"\n        {\n        }\n    }\n}\n\ndef Sphere "Outside"\n{\n}\n\nclass "_class_X"\n{\n}\n\n',
    },
  },
  {
    name: 'materials : binding d\'un parent et d\'un enfant, binding bloqué, cible absente ou qui n\'est pas un Material, valeur et connexion',
    files: {
      'shot.usda': '#usda 1.0\n\ndef Xform "Set"\n{\n    def Xform "Props" (\n        prepend apiSchemas = ["MaterialBindingAPI"]\n    )\n    {\n        rel material:binding = </Set/Looks/Wood>\n\n        def Sphere "Ball"\n        {\n        }\n\n        def Sphere "Crate" (\n            prepend apiSchemas = ["MaterialBindingAPI"]\n        )\n        {\n            rel material:binding = </Set/Looks/Red>\n        }\n\n        def Sphere "Free" (\n            prepend apiSchemas = ["MaterialBindingAPI"]\n        )\n        {\n            rel material:binding = None\n        }\n\n        def Sphere "Lost" (\n            prepend apiSchemas = ["MaterialBindingAPI"]\n        )\n        {\n            custom rel material:binding = </Set/Looks/Nope>\n        }\n\n        def Sphere "Wrong" (\n            prepend apiSchemas = ["MaterialBindingAPI"]\n        )\n        {\n            custom rel material:binding = </Set/Outside>\n        }\n    }\n\n    def Cube "Outside"\n    {\n    }\n\n    def Scope "Looks"\n    {\n        def Material "Wood"\n        {\n            token outputs:surface.connect = </Set/Looks/Wood/Surface.outputs:surface>\n\n            def Shader "Surface"\n            {\n                uniform token info:id = "UsdPreviewSurface"\n                float inputs:roughness = 0.5\n                float inputs:roughness.connect = </Set/Looks/Wood/Tex.outputs:r>\n                token outputs:surface\n            }\n\n            def Shader "Tex"\n            {\n                float outputs:r\n            }\n        }\n\n        def Material "Red"\n        {\n        }\n    }\n}\n\n',
    },
  },
  {
    name: 'lights : une lampe sans rien d\'écrit, includeRoot à faux avec includes, shadowLink, tout le stage exclu',
    files: {
      'shot.usda': '#usda 1.0\n\ndef Xform "World"\n{\n    def Sphere "A"\n    {\n    }\n\n    def Xform "B"\n    {\n        def Cube "Leaf"\n        {\n        }\n\n        def Cube "Other"\n        {\n        }\n    }\n\n    def "Lights"\n    {\n        def DistantLight "Sun"\n        {\n        }\n\n        def SphereLight "Lamp"\n        {\n            uniform bool collection:lightLink:includeRoot = 0\n            prepend rel collection:lightLink:includes = </World/A>\n            prepend rel collection:shadowLink:excludes = </World/B>\n            prepend rel collection:shadowLink:includes = </World/B/Leaf>\n        }\n\n        def SphereLight "Rim"\n        {\n            prepend rel collection:lightLink:excludes = </World>\n            float inputs:exposure = 2\n            float inputs:intensity = 3\n        }\n    }\n}\n\n',
    },
  },
  {
    name: 'render : deux RenderSettings, celui que le layer désigne, des cibles sans prim',
    files: {
      'shot.usda': '#usda 1.0\n(\n    renderSettingsPrimPath = "/Render/Half"\n)\n\ndef Camera "Cam"\n{\n}\n\ndef "Render"\n{\n    def RenderSettings "Half"\n    {\n        rel camera = </Cam>\n        rel products = [\n            </Render/Rgb>,\n            </Render/Missing>,\n        ]\n        uniform int2 resolution = (640, 360)\n    }\n\n    def RenderProduct "Rgb"\n    {\n        rel orderedVars = [\n            </Render/color>,\n            </Render/Nope>,\n        ]\n        token productName = "rgb.exr"\n    }\n\n    def RenderVar "color"\n    {\n        uniform token dataType = "float"\n        uniform string sourceName = "wetness"\n        uniform token sourceType = "primvar"\n    }\n\n    def RenderSettings "Full"\n    {\n    }\n}\n\n',
    },
  },
  {
    name: 'render : renderSettingsPrimPath nomme un prim qui n\'est pas un RenderSettings',
    files: {
      'shot.usda': '#usda 1.0\n(\n    renderSettingsPrimPath = "/Cam"\n)\n\ndef Camera "Cam"\n{\n}\n\ndef "Render"\n{\n    def RenderSettings "Half"\n    {\n        rel camera = </Cam>\n        rel products = [\n            </Render/Rgb>,\n            </Render/Missing>,\n        ]\n        uniform int2 resolution = (640, 360)\n    }\n\n    def RenderProduct "Rgb"\n    {\n        rel orderedVars = [\n            </Render/color>,\n            </Render/Nope>,\n        ]\n        token productName = "rgb.exr"\n    }\n\n    def RenderVar "color"\n    {\n        uniform token dataType = "float"\n        uniform string sourceName = "wetness"\n        uniform token sourceType = "primvar"\n    }\n\n    def RenderSettings "Full"\n    {\n    }\n}\n\n',
    },
  },
  {
    name: 'hydra : sortie surface par render context, sortie sans connexion, sortie vers un prim absent, material sans sortie',
    files: {
      'shot.usda': '#usda 1.0\n\ndef Scope "Looks"\n{\n    def Material "Both"\n    {\n        token outputs:glslfx:surface.connect = </Looks/Both/B.outputs:surface>\n        token outputs:surface.connect = </Looks/Both/A.outputs:surface>\n\n        def Shader "A"\n        {\n            token outputs:surface\n        }\n\n        def Shader "B"\n        {\n            token outputs:surface\n        }\n    }\n\n    def Material "Unplugged"\n    {\n        token outputs:glslfx:surface\n        token outputs:surface.connect = </Looks/Unplugged/A.outputs:surface>\n\n        def Shader "A"\n        {\n            token outputs:surface\n        }\n    }\n\n    def Material "Lost"\n    {\n        token outputs:glslfx:surface.connect = </Looks/Lost/Nope.outputs:surface>\n        token outputs:surface.connect = </Looks/Lost/A.outputs:surface>\n\n        def Shader "A"\n        {\n            token outputs:surface\n        }\n    }\n\n    def Material "OnlyStorm"\n    {\n        token outputs:glslfx:surface.connect = </Looks/OnlyStorm/B.outputs:surface>\n\n        def Shader "B"\n        {\n            token outputs:surface\n        }\n    }\n\n    def Material "Empty"\n    {\n    }\n}\n\n',
    },
  },
];
