import { describe, expect, test } from 'vitest';
import { Stage, parentPath } from '../src/engine/stage';
import { exportToString, parseUsda, UsdaError } from '../src/engine/usda';
import { clearAttribute, getAttribute, getAttributes, setAttribute } from '../src/engine/attributes';
import { drawables } from '../src/engine/imaging';
import { colorToHex, formatValue, hexToColor, parseValue } from '../src/engine/values';
import { SCHEMAS } from '../src/engine/schemas';
import { ATTRIBUTE_DOCS } from '../src/lessons/attributeDocs';

describe('stage', () => {
  test('definePrim crée les parents manquants, sans type', () => {
    const stage = Stage.createInMemory();
    stage.definePrim('/Decor/Balle', 'Sphere');
    expect(stage.traverse().map((p) => [p.path, p.typeName])).toEqual([
      ['/Decor', ''],
      ['/Decor/Balle', 'Sphere'],
    ]);
    expect(stage.getPrimAtPath('/Decor/Balle')?.name).toBe('Balle');
    expect(stage.getPrimAtPath('/Absent')).toBeUndefined();
  });
  test('chemins', () => {
    expect(parentPath('/Decor/Balle')).toBe('/Decor');
    expect(parentPath('/Decor')).toBe('/');
    expect(() => Stage.createInMemory().definePrim('/1Balle')).toThrow();
    expect(() => Stage.createInMemory().definePrim('Balle')).toThrow();
  });
});

describe('usda', () => {
  const text = `#usda 1.0
(
    upAxis = "Y"
)

def Xform "Decor" (
    kind = "group"
)
{
    double3 xformOp:translate = (0, 1, 0)
    uniform token[] xformOpOrder = ["xformOp:translate"]

    def Sphere "Balle"
    {
        double radius = 2
    }

    over "Caisse"
    {
    }
}
`;
  test('lecture : prims, attributs, métadonnées ignorées', () => {
    const stage = parseUsda(text);
    const decor = stage.getPrimAtPath('/Decor')!;
    expect(decor.typeName).toBe('Xform');
    expect(decor.attributes).toEqual([
      { typeName: 'double3', name: 'xformOp:translate', value: '(0, 1, 0)', qualifiers: [] },
      { typeName: 'token[]', name: 'xformOpOrder', value: '["xformOp:translate"]', qualifiers: ['uniform'] },
    ]);
    expect(stage.getPrimAtPath('/Decor/Balle')!.attributes[0].value).toBe('2');
    // Un `over` n'est pas un prim défini : Traverse() ne le rend pas.
    expect(stage.traverse().map((p) => p.path)).toEqual(['/Decor', '/Decor/Balle']);
  });
  test('écriture puis lecture : le même stage', () => {
    const stage = parseUsda(text);
    expect(exportToString(parseUsda(exportToString(stage)))).toBe(exportToString(stage));
  });
  test('erreurs, avec leur ligne', () => {
    const line = (source: string) => {
      try {
        parseUsda(source);
      } catch (e) {
        return (e as UsdaError).line;
      }
      return 0;
    };
    expect(line('def Xform "Decor" {}')).toBe(1);
    expect(line('#usda 1.0\n\ndef Xform "Decor"\n{\n')).toBe(4);
    expect(line('#usda 1.0\ndef Xform "1Decor"\n{\n}\n')).toBe(2);
    expect(line('#usda 1.0\ndef Xform "A"\n{\n}\ndef Cube "A"\n{\n}\n')).toBe(5);
    expect(line('#usda 1.0\nbonjour\n')).toBe(2);
    expect(line('#usda 1.0\n}\n')).toBe(2);
  });
});

describe('default prim', () => {
  test('écrit dans les métadonnées du layer, relu à la lecture', () => {
    const stage = Stage.createInMemory();
    const set = stage.definePrim('/Set', 'Xform');
    const ball = stage.definePrim('/Set/Ball', 'Sphere');
    expect(stage.getDefaultPrim()).toBeUndefined();
    expect(() => stage.setDefaultPrim(ball)).toThrow();
    stage.setDefaultPrim(set);
    const text = exportToString(stage);
    expect(text).toBe('#usda 1.0\n(\n    defaultPrim = "Set"\n)\n\ndef Xform "Set"\n{\n    def Sphere "Ball"\n    {\n    }\n}\n\n');
    expect(parseUsda(text).getDefaultPrim()?.path).toBe('/Set');
    // Un nom qui ne correspond à aucun prim : le fichier reste lisible, sans default prim.
    expect(parseUsda('#usda 1.0\n(\n    defaultPrim = "Absent"\n)\n').getDefaultPrim()).toBeUndefined();
  });
});

describe('attributs', () => {
  test('fallback du schéma, puis valeur écrite', () => {
    const stage = Stage.createInMemory();
    const ball = stage.definePrim('/Set/Ball', 'Sphere');
    expect(getAttribute(ball, 'radius')).toMatchObject({ typeName: 'double', value: 1, authored: false, source: 'fallback' });
    expect(getAttribute(ball, 'primvars:displayColor')).toMatchObject({ typeName: 'color3f[]', value: null, source: 'none' });
    setAttribute(ball, 'radius', 2);
    setAttribute(ball, 'primvars:displayColor', [[1, 0, 0]]);
    expect(getAttribute(ball, 'radius')).toMatchObject({ value: 2, authored: true, source: 'authored', fallback: 1 });
    expect(exportToString(stage)).toContain('        color3f[] primvars:displayColor = [(1, 0, 0)]\n        double radius = 2\n');
    expect(getAttributes(ball).map((a) => a.name)).toEqual(['doubleSided', 'extent', 'orientation', 'primvars:displayColor', 'primvars:displayOpacity', 'purpose', 'radius', 'visibility', 'xformOpOrder']);
    expect(getAttribute(stage.getPrimAtPath('/Set')!, 'radius')).toBeUndefined();
  });
  test("Set refuse une valeur d'un autre type, avec le message de pxr", () => {
    const ball = Stage.createInMemory().definePrim('/Set/Ball', 'Sphere');
    expect(() => setAttribute(ball, 'radius', 'gros')).toThrow("Type mismatch for </Set/Ball.radius>: expected 'double', got 'string'");
    expect(ball.attributes).toEqual([]);
  });
  test('valeurs relues depuis le .usda', () => {
    const text = '#usda 1.0\n\ndef Sphere "Ball"\n{\n    uniform bool doubleSided = 1\n    color3f[] primvars:displayColor = [(0, 0.5, 1), (1, 1, 1)]\n    double radius = 0.5\n    token visibility = "invisible"\n}\n\n';
    const stage = parseUsda(text);
    const ball = stage.getPrimAtPath('/Ball')!;
    expect(getAttribute(ball, 'doubleSided')?.value).toBe(true);
    expect(getAttribute(ball, 'primvars:displayColor')?.value).toEqual([
      [0, 0.5, 1],
      [1, 1, 1],
    ]);
    expect(getAttribute(ball, 'radius')?.value).toBe(0.5);
    // Un prim invisible ne se dessine pas.
    expect(drawables(stage)).toEqual([]);
    expect(exportToString(stage)).toBe(text);
    expect(() => parseUsda('#usda 1.0\n\ndef Sphere "Ball"\n{\n    double radius = "gros"\n}\n')).toThrow(UsdaError);
    expect(formatValue('float3[]', parseValue('float3[]', '[(-1, -1, -1), (1, 1, 1)]'))).toBe('[(-1, -1, -1), (1, 1, 1)]');
  });
});

describe('modifier un attribut', () => {
  test('Clear retire la valeur et laisse la ligne, comme pxr', () => {
    const stage = Stage.createInMemory();
    const ball = stage.definePrim('/Ball', 'Sphere');
    setAttribute(ball, 'radius', 2.5);
    clearAttribute(ball, 'radius');
    expect(getAttribute(ball, 'radius')).toMatchObject({ value: 1, authored: false, source: 'fallback' });
    expect(exportToString(stage)).toBe('#usda 1.0\n\ndef Sphere "Ball"\n{\n    double radius\n}\n\n');
    expect(getAttribute(parseUsda(exportToString(stage)).getPrimAtPath('/Ball')!, 'radius')?.authored).toBe(false);
  });
  test('couleurs : linéaire vers écran et retour', () => {
    expect(colorToHex([1, 0, 0])).toBe('#ff0000');
    expect(hexToColor('#ff0000')).toEqual([1, 0, 0]);
    expect(hexToColor(colorToHex([0.22, 0.5, 1]))).toEqual([0.22, 0.5, 1]);
  });
});

test('chaque attribut des schémas a son explication, dans les deux langues', () => {
  const names = new Set(Object.values(SCHEMAS).flatMap((attributes) => attributes.map((a) => a.name)));
  for (const name of names) {
    expect(ATTRIBUTE_DOCS[name]?.fr, name).toBeTruthy();
    expect(ATTRIBUTE_DOCS[name]?.en, name).toBeTruthy();
  }
});
