import { describe, expect, test } from 'vitest';
import { Stage, parentPath } from '../src/engine/stage';
import { exportToString, parseUsda, UsdaError } from '../src/engine/usda';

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
