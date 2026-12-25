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
];
