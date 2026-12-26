import { describe, expect, test } from 'vitest';
import { Stage, parentPath } from '../src/engine/stage';
import { exportToString, parseUsda, UsdaError } from '../src/engine/usda';
import { clearAttribute, getAttribute, getAttributes, setAttribute } from '../src/engine/attributes';
import { drawables } from '../src/engine/imaging';
import { colorToHex, formatValue, hexToColor, parseValue } from '../src/engine/values';
import { API_SCHEMAS, SCHEMAS, appliedSchemaAttributes, applyAPI, attributeOwner, hasAPI, isA, isValidSchemaObject, schemaAncestors, schemaAttributes } from '../src/engine/schemas';
import { attributeDoc } from '../src/lessons/attributeDocs';
import { computeVisibility, getAttributeAtPath, getChild, getChildren, getParent, hiddenBy, primRange } from '../src/engine/hierarchy';
import { appendChild, appendProperty, getParentPath, hasPrefix, isPrimPath, isPropertyPath, isValidPath, pathElementCount, pathName } from '../src/engine/path';
import { BALL, CRATE, POLE, PROPS, SET, buildStage } from '../src/lessons/03-paths';
import { addXformOp, computeLocalToWorldTransform, extractTranslation, getLocalTransformation, getOrderedXformOps, getXformOpOrder, getXformOps, IDENTITY, opName, setXformOpOrder, transformPoint } from '../src/engine/xform';
import * as transforms from '../src/lessons/05-transforms';
import * as animation from '../src/lessons/06-animation';
import { playRange } from '../src/engine/time';
import * as sublayers from '../src/lessons/08-sublayers';
import { composeStage, editAttribute, getLayerStack } from '../src/engine/compose';
import { computeInstanceTransforms, computeMask, getInstanceCount, visibleCopies } from '../src/engine/pointInstancer';
import { getTargets } from '../src/engine/relationships';
import { emission, getLights, isLight, lightsOf, shade } from '../src/engine/lights';
import { computeSurfaceSource, surfaceOutputName } from '../src/engine/shade';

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
  const names = new Set([...Object.values(SCHEMAS), ...Object.values(API_SCHEMAS), schemaAttributes('Mesh'), schemaAttributes('PointInstancer'), schemaAttributes('Material'), schemaAttributes('Shader'), schemaAttributes('DistantLight'), schemaAttributes('SphereLight'), schemaAttributes('RenderSettings'), schemaAttributes('RenderProduct'), schemaAttributes('RenderVar')].flatMap((attributes) => attributes.map((a) => a.name)));
  for (const name of names) {
    // Les attributs des collections d'une lampe portent le nom de la collection : `attributeDoc` les retrouve.
    expect(attributeDoc(name)?.fr, name).toBeTruthy();
    expect(attributeDoc(name)?.en, name).toBeTruthy();
  }
  // Les attributs d'une collection, quel que soit son nom.
  for (const { name } of appliedSchemaAttributes('CollectionAPI:hero')) {
    expect(attributeDoc(name)?.fr, name).toBeTruthy();
    expect(attributeDoc(name)?.en, name).toBeTruthy();
  }
});

describe('paths', () => {
  test('lire et construire un path', () => {
    expect(pathName(BALL)).toBe('Ball');
    expect(getParentPath(BALL)).toBe(PROPS);
    expect(getParentPath(SET)).toBe('/');
    expect(pathElementCount(BALL)).toBe(3);
    const radius = appendProperty(appendChild(appendChild(SET, 'Props'), 'Ball'), 'radius');
    expect(radius).toBe('/Set/Props/Ball.radius');
    expect([isPrimPath(radius), isPropertyPath(radius), isPrimPath('/')]).toEqual([false, true, false]);
    expect(getParentPath(radius)).toBe(BALL);
    expect(hasPrefix('/Set/PropsB', PROPS)).toBe(false);
  });
  test('ce qui n\'est pas un path', () => {
    expect(isValidPath('/Set/My Ball')).toBe(false);
    expect(isValidPath('Set/Ball')).toBe(false);
    expect(isValidPath('/Set/Ball.primvars:displayColor')).toBe(true);
    expect(() => appendChild('/Set/Ball.radius', 'X')).toThrow();
    expect(() => appendChild(SET, 'My Ball')).toThrow();
    expect(() => appendProperty('/', 'radius')).toThrow();
  });
});

describe('hiérarchie', () => {
  test('parent, enfants, sous-arbre', () => {
    const stage = buildStage();
    const ball = stage.getPrimAtPath(BALL)!;
    const props = getParent(stage, ball)!;
    expect(props.path).toBe(PROPS);
    expect(getChildren(props).map((p) => p.name)).toEqual(['Ball', 'Crate']);
    expect(getChild(props, 'Crate')?.path).toBe(CRATE);
    expect(getChild(props, 'Pole')).toBeUndefined();
    expect(getParent(stage, stage.getPrimAtPath(SET)!)).toBeUndefined();
    expect(primRange(props).map((p) => p.path)).toEqual([PROPS, BALL, CRATE]);
    expect(getAttributeAtPath(stage, `${BALL}.radius`)?.value).toBe(1);
    expect(getAttributeAtPath(stage, `${BALL}.absent`)).toBeUndefined();
    expect(getAttributeAtPath(stage, BALL)).toBeUndefined();
  });
  test('un groupe invisible cache ses descendants, pas les autres prims', () => {
    const stage = buildStage(PROPS);
    const ball = stage.getPrimAtPath(BALL)!;
    expect(getAttribute(ball, 'visibility')?.value).toBe('inherited');
    expect(computeVisibility(stage, ball)).toBe('invisible');
    expect(hiddenBy(stage, ball)?.path).toBe(PROPS);
    expect(computeVisibility(stage, stage.getPrimAtPath(POLE)!)).toBe('inherited');
    expect(computeVisibility(stage, stage.getPrimAtPath(SET)!)).toBe('inherited');
    expect(drawables(stage).map((d) => d.path)).toEqual([POLE]);
    expect(drawables(buildStage(PROPS, 'inherited')).map((d) => d.path)).toEqual([BALL, CRATE, POLE]);
  });
});

describe('transformations', () => {
  const near = (found: number[], expected: number[]) => found.forEach((x, k) => expect(x).toBeCloseTo(expected[k], 9));
  test('un op se déclare, s\'inscrit dans xformOpOrder, puis reçoit sa valeur', () => {
    const stage = Stage.createInMemory();
    const ball = stage.definePrim('/Ball', 'Sphere');
    expect(getLocalTransformation(ball)).toEqual(IDENTITY);
    addXformOp(ball, 'translate');
    expect(exportToString(stage)).toContain('    double3 xformOp:translate\n    uniform token[] xformOpOrder = ["xformOp:translate"]\n');
    expect(getLocalTransformation(ball)).toEqual(IDENTITY);
    setAttribute(ball, opName('translate'), [0, 2, 0]);
    expect(extractTranslation(getLocalTransformation(ball))).toEqual([0, 2, 0]);
    expect(() => addXformOp(ball, 'translate')).toThrow(/already exists in xformOpOrder/);
    expect(drawables(stage)[0].matrix.slice(12, 15)).toEqual([0, 2, 0]);
  });
  test('l\'ordre de la liste change le résultat, un op hors de la liste est ignoré', () => {
    const stage = transforms.buildStage(2);
    const pole = stage.getPrimAtPath(transforms.POLE)!;
    expect(getOrderedXformOps(pole).map((op) => op.name)).toEqual(['xformOp:translate', 'xformOp:rotateXYZ', 'xformOp:scale']);
    // Translate, rotate, scale : l'origine reste où la translation l'a mise, un point sur l'axe X local est doublé puis tourné.
    near(transformPoint(getLocalTransformation(pole), [1, 0, 0]), [4, 2, 0]);
    setXformOpOrder(pole, [opName('translate'), opName('rotateXYZ')]);
    near(transformPoint(getLocalTransformation(pole), [1, 0, 0]), [4, 1, 0]);
    expect(getXformOps(pole).map((op) => [op.type, op.ordered])).toEqual([['translate', true], ['rotateXYZ', true], ['scale', false]]);
    expect(getAttribute(pole, 'xformOp:scale')?.value).toEqual([2, 1, 2]);
    setXformOpOrder(pole, [opName('rotateXYZ'), opName('translate')]);
    near(extractTranslation(getLocalTransformation(pole)), [0, 4, 0]);
    setXformOpOrder(pole, []);
    expect(getXformOpOrder(pole)).toEqual([]);
    expect(getLocalTransformation(pole)).toEqual(IDENTITY);
  });
  test('les autres types d\'ops se lisent dans un fichier : un axe seul, un quaternion, une matrice', () => {
    const stage = parseUsda(`#usda 1.0
def Cube "Crate"
{
    quatf xformOp:orient = (0.5, 0.5, 0.5, 0.5)
    float xformOp:rotateZ = 90
    matrix4d xformOp:transform = ( (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 1, 0), (0, 0, 5, 1) )
    double xformOp:translateX = 2
    uniform token[] xformOpOrder = ["xformOp:translateX", "xformOp:rotateZ", "xformOp:transform", "xformOp:orient"]
}
`);
    const crate = stage.getPrimAtPath('/Crate')!;
    expect(getOrderedXformOps(crate).map((op) => op.text)).toEqual(['2.0', '90.0', '( (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 1, 0), (0, 0, 5, 1) )', '(0.5, 0.5, 0.5, 0.5)']);
    near(extractTranslation(getLocalTransformation(crate)), [2, 0, 5]);
    // Le quaternion (0.5, 0.5, 0.5, 0.5) envoie X sur Y, puis rotateZ tourne Y vers -X.
    near(transformPoint(getLocalTransformation(crate), [1, 0, 0]), [1, 0, 5]);
    expect(exportToString(stage)).toContain('matrix4d xformOp:transform = ( (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 1, 0), (0, 0, 5, 1) )');
    // Un op suffixé n'est pas lu par le mini moteur : il reste écrit, sans effet.
    expect(getXformOps(parseUsda('#usda 1.0\ndef Cube "Crate"\n{\n    double3 xformOp:translate:pivot = (1, 0, 0)\n}\n').getPrimAtPath('/Crate')!)).toEqual([]);
  });
  test('la matrice monde cumule les ancêtres ; le fichier relu donne les mêmes matrices', () => {
    const stage = transforms.buildStage();
    const world = (path: string) => extractTranslation(computeLocalToWorldTransform(stage, stage.getPrimAtPath(path)!));
    expect(world(transforms.BALL)).toEqual([-2, 2, 0]);
    expect(world(transforms.CRATE)).toEqual([-2, 0, 0]);
    expect(world(transforms.POLE)).toEqual([4, 0, 0]);
    const again = parseUsda(exportToString(stage));
    expect(exportToString(again)).toBe(exportToString(stage));
    expect(drawables(again).map((d) => d.matrix)).toEqual(drawables(stage).map((d) => d.matrix));
  });
});

test("les schémas forment un arbre : lignée, IsA, et l'étage qui apporte chaque attribut", () => {
  const stage = Stage.createInMemory();
  const ball = stage.definePrim('/Set/Ball', 'Sphere');
  const lights = stage.definePrim('/Set/Lights', 'Scope');
  const group = stage.definePrim('/Set', 'Xform');
  expect(schemaAncestors('Sphere')).toEqual(['Sphere', 'Gprim', 'Boundable', 'Xformable', 'Imageable', 'Typed']);
  expect(schemaAncestors('Scope')).toEqual(['Scope', 'Imageable', 'Typed']);
  expect(schemaAncestors('Inconnu')).toEqual([]);
  expect([isA(ball, 'Sphere'), isA(ball, 'Gprim'), isA(ball, 'Xformable'), isA(ball, 'Cube')]).toEqual([true, true, true, false]);
  expect([isA(lights, 'Imageable'), isA(lights, 'Xformable'), isA(group, 'Xformable'), isA(group, 'Boundable')]).toEqual([true, false, true, false]);
  // Un prim sans type n'est d'aucune classe, pas même Typed.
  expect(isA(stage.definePrim('/Untyped'), 'Typed')).toBe(false);
  expect(['visibility', 'xformOpOrder', 'extent', 'primvars:displayColor', 'radius'].map((name) => attributeOwner(ball, name))).toEqual(['Imageable', 'Xformable', 'Boundable', 'Gprim', 'Sphere']);
  expect(getAttributes(lights).map((a) => a.name)).toEqual(['purpose', 'visibility']);
  // Un type des leçons à venir : sa lignée est connue, ses propres attributs pas encore.
  expect(schemaAncestors('DistantLight')).toEqual(['DistantLight', 'NonboundableLightBase', 'Xformable', 'Imageable', 'Typed']);
});

test("un API schema s'inscrit sur le prim, lui apporte ses attributs, et se relit dans le fichier", () => {
  const stage = Stage.createInMemory();
  const ball = stage.definePrim('/Ball', 'Sphere');
  expect([hasAPI(ball, 'VisibilityAPI'), isValidSchemaObject(ball, 'VisibilityAPI'), getAttribute(ball, 'guideVisibility')]).toEqual([false, false, undefined]);
  applyAPI(ball, 'VisibilityAPI');
  applyAPI(ball, 'VisibilityAPI');
  expect(ball.apiSchemas).toEqual(['VisibilityAPI']);
  expect([hasAPI(ball, 'VisibilityAPI'), isValidSchemaObject(ball, 'VisibilityAPI'), isValidSchemaObject(ball, 'Sphere'), isValidSchemaObject(ball, 'Cube')]).toEqual([true, true, true, false]);
  expect(getAttribute(ball, 'guideVisibility')).toMatchObject({ value: 'invisible', source: 'fallback', typeName: 'token' });
  expect(attributeOwner(ball, 'proxyVisibility')).toBe('VisibilityAPI');
  const text = exportToString(stage);
  expect(text).toBe('#usda 1.0\n\ndef Sphere "Ball" (\n    prepend apiSchemas = ["VisibilityAPI"]\n)\n{\n}\n\n');
  expect(exportToString(parseUsda(text))).toBe(text);
  // Sans `prepend`, ou avec `delete` : la liste se lit aussi.
  expect(parseUsda('#usda 1.0\ndef Sphere "Ball" (\n    apiSchemas = ["VisibilityAPI", "MotionAPI"]\n    kind = "component"\n)\n{\n}\n').getPrimAtPath('/Ball')!.apiSchemas).toEqual(['VisibilityAPI', 'MotionAPI']);
  expect(parseUsda('#usda 1.0\ndef Sphere "Ball" (\n    delete apiSchemas = ["VisibilityAPI"]\n)\n{\n}\n').getPrimAtPath('/Ball')!.apiSchemas).toEqual([]);
});

describe('valeurs animées', () => {
  const stage = animation.buildStage();
  const ball = stage.getPrimAtPath(animation.BALL)!;
  const read = (time?: number, interpolation?: 'linear' | 'held') => getAttribute(ball, animation.TRANSLATE, time, interpolation)!;

  test('Get(time) interpole entre deux time samples et tient la valeur autour', () => {
    expect(read(2).value).toEqual([0, 3, 0]);
    expect(read(5.5).value).toEqual([0, 3.5, 0]);
    expect(read(0).value).toEqual([0, 2, 0]);
    expect(read(8).value).toEqual([0, 2, 0]);
    expect(read(3.9, 'held').value).toEqual([0, 2, 0]);
    expect(read(4, 'held').value).toEqual([0, 5, 0]);
    expect(read(2).source).toBe('samples');
  });
  test('Get() sans time code rend la valeur par défaut, time samples ou non', () => {
    expect(read().value).toEqual([0, 2, 0]);
    expect(read().source).toBe('authored');
    expect(read().timeSamples.map(([time]) => time)).toEqual([1, 4, 7]);
    // Un attribut sans time sample rend sa valeur par défaut à tous les time codes.
    expect(getAttribute(stage.getPrimAtPath(animation.CRATE)!, 'size', 4)!.value).toBe(2);
  });
  test('un token est tenu, et des time samples sans valeur par défaut laissent Get() au fallback', () => {
    const other = animation.buildStage();
    const prim = other.getPrimAtPath(animation.BALL)!;
    setAttribute(prim, 'visibility', 'invisible', 1);
    setAttribute(prim, 'visibility', 'inherited', 4);
    expect(getAttribute(prim, 'visibility', 2)!.value).toBe('invisible');
    expect(getAttribute(prim, 'visibility')!.value).toBe('inherited');
    expect(getAttribute(prim, 'visibility')!.authored).toBe(true);
    setAttribute(prim, 'radius', 1, 1);
    setAttribute(prim, 'radius', 2, 3);
    expect(getAttribute(prim, 'radius', 2)!.value).toBe(1.5);
    expect(exportToString(other)).toContain('            double radius.timeSamples = {\n                1: 1,\n                3: 2,\n            }\n');
    // Clear() retire la valeur par défaut et les time samples.
    clearAttribute(prim, animation.TRANSLATE);
    expect(getAttribute(prim, animation.TRANSLATE, 4)!.value).toBeNull();
  });
  test('le fichier se relit à l\'identique, plage du plan et time samples compris', () => {
    const text = exportToString(stage);
    expect(text).toContain('(\n    endTimeCode = 7\n    startTimeCode = 1\n)\n');
    expect(exportToString(parseUsda(text))).toBe(text);
    const parsed = parseUsda(text);
    expect([parsed.getStartTimeCode(), parsed.getEndTimeCode(), parsed.getTimeCodesPerSecond(), parsed.hasAuthoredTimeCodeRange()]).toEqual([1, 7, 24, true]);
    expect(playRange(parsed)).toEqual([1, 7]);
    // Sans plage écrite, le curseur se cale sur les time samples.
    expect(playRange(animation.buildStage(1))).toEqual([1, 7]);
    expect(playRange(animation.buildStage(0))).toBeUndefined();
  });
  test('une erreur dans les time samples est signalée avec sa ligne', () => {
    const bad = '#usda 1.0\n\ndef Sphere "Ball"\n{\n    double radius.timeSamples = {\n        1: "gros",\n    }\n}\n';
    expect(() => parseUsda(bad)).toThrow(UsdaError);
    try {
      parseUsda(bad);
    } catch (e) {
      expect((e as UsdaError).line).toBe(6);
    }
    expect(() => parseUsda('#usda 1.0\n\ndef Sphere "Ball"\n{\n    double radius.timeSamples = {\n        un: 1,\n    }\n}\n')).toThrow(UsdaError);
  });
  test('la vue 3D suit le time code', () => {
    const at = (time?: number) => extractTranslation(drawables(stage, time).find((d) => d.path === animation.BALL)!.matrix);
    expect(at()).toEqual([-2, 2, 0]);
    expect(at(4)).toEqual([-2, 5, 0]);
    expect(extractTranslation(computeLocalToWorldTransform(stage, ball, 2))).toEqual([-2, 3, 0]);
  });
});

describe('la composition des layers (leçon 8)', () => {
  const scene = () => sublayers.buildScene();
  test('le layer stack : le root layer, puis ses sublayers dans l\'ordre de la liste', () => {
    expect(getLayerStack(scene()).map((l) => l.name)).toEqual(['shot.usda', 'lighting.usda', 'anim.usda']);
    expect(getLayerStack(sublayers.buildScene(sublayers.ANIM)).map((l) => l.name)).toEqual(['shot.usda', 'anim.usda', 'lighting.usda']);
  });
  test('l\'opinion du layer le plus fort gagne, les autres restent dans la pile', () => {
    const stage = composeStage(scene());
    const pole = stage.getPrimAtPath(sublayers.POLE)!;
    expect(getAttribute(pole, 'visibility')).toMatchObject({ value: 'inherited', layer: 'lighting.usda', stack: ['lighting.usda', 'anim.usda'] });
    expect(getAttribute(composeStage(sublayers.buildScene(sublayers.ANIM)).getPrimAtPath(sublayers.POLE)!, 'visibility')!.value).toBe('invisible');
    expect(getAttribute(stage.getPrimAtPath(sublayers.BALL)!, 'xformOp:translate')).toMatchObject({ value: [0, 2, 0], layer: 'shot.usda' });
    expect(pole.typeName).toBe('Cylinder');
    expect(pole.specifier).toBe('def');
  });
  test('la liste des sublayers s\'écrit et se relit', () => {
    const text = exportToString(composeStage(scene()));
    expect(text).toContain('    subLayers = [\n        @lighting.usda@,\n        @anim.usda@\n    ]\n');
    expect(parseUsda(text).subLayers).toEqual(['lighting.usda', 'anim.usda']);
    expect(exportToString(parseUsda(text))).toBe(text);
    expect(parseUsda('#usda 1.0\n(\n    subLayers = [\n        @a.usda@ (offset = 10),\n        @b.usda@\n    ]\n)\n').subLayers).toEqual(['a.usda', 'b.usda']);
    expect(() => parseUsda('#usda 1.0\n(\n    subLayers = ["a.usda"]\n)\n')).toThrow(UsdaError);
  });
  test('une écriture sur le stage va dans le root layer, sur un over créé au besoin', () => {
    const s = scene();
    editAttribute(s, composeStage(s).getPrimAtPath(sublayers.POLE)!, 'visibility', 'invisible');
    expect(exportToString(s.files['lighting.usda'])).toBe(exportToString(sublayers.lightingLayer()));
    expect(getAttribute(composeStage(s).getPrimAtPath(sublayers.POLE)!, 'visibility')).toMatchObject({ value: 'invisible', layer: 'shot.usda' });
    editAttribute(s, composeStage(s).getPrimAtPath(sublayers.POLE)!, 'visibility', null);
    expect(getAttribute(composeStage(s).getPrimAtPath(sublayers.POLE)!, 'visibility')).toMatchObject({ value: 'inherited', layer: 'lighting.usda' });
  });
});

describe('PointInstancer', () => {
  const forest = (extra: string) => `#usda 1.0

def PointInstancer "Forest"
{
${extra}
    point3f[] positions = [(0, 0, 0), (2, 0, 0), (4, 0, 0), (6, 0, 0)]
    int[] protoIndices = [0, 0, 1, 0]
    rel prototypes = [
        </Forest/Pine>,
        </Forest/Oak>,
    ]

    def Cone "Pine"
    {
    }

    def Sphere "Oak"
    {
    }
}
`;
  const open = (extra = '') => parseUsda(forest(extra)).getPrimAtPath('/Forest')!;

  // Valeurs relevées sous pxr (usd-core 26.11) sur la même scène.
  test('une copie par valeur de protoIndices, une cible par prototype', () => {
    const prim = open();
    expect(getInstanceCount(prim)).toBe(4);
    expect(getTargets(prim, 'prototypes')).toEqual(['/Forest/Pine', '/Forest/Oak']);
    expect(computeInstanceTransforms(prim).map((matrix) => matrix.slice(12, 15))).toEqual([[0, 0, 0], [2, 0, 0], [4, 0, 0], [6, 0, 0]]);
  });

  test('le fichier relu redonne la relationship', () => {
    const stage = parseUsda(forest(''));
    expect(exportToString(parseUsda(exportToString(stage)))).toBe(exportToString(stage));
    expect(exportToString(stage)).toContain('rel prototypes = [\n        </Forest/Pine>,\n        </Forest/Oak>,\n    ]');
  });

  test('invisibleIds nomme des ids ; sans copie cachée le masque est vide', () => {
    expect(computeMask(open())).toEqual([]);
    expect(computeMask(open('    int64[] invisibleIds = [2]'))).toEqual([true, true, false, true]);
    expect(computeMask(open('    int64[] ids = [10, 11, 12, 13]\n    int64[] invisibleIds = [2]'))).toEqual([]);
    expect(computeMask(open('    int64[] ids = [10, 11, 12, 13]\n    int64[] invisibleIds = [2, 12]'))).toEqual([true, true, false, true]);
    expect(visibleCopies(open())).toEqual([true, true, true, true]);
  });

  test('positions trop court : aucune matrice ; scales de la mauvaise taille : ignoré', () => {
    const short = parseUsda(forest('').replace('[0, 0, 1, 0]', '[0, 0, 1, 0, 1]')).getPrimAtPath('/Forest')!;
    expect(getInstanceCount(short)).toBe(5);
    expect(computeInstanceTransforms(short)).toEqual([]);
    const scaled = open('    float3[] scales = [(2, 2, 2)]');
    expect(computeInstanceTransforms(scaled).map((matrix) => matrix[0])).toEqual([1, 1, 1, 1]);
  });
});

describe('render contexts', () => {
  const material = (outputs: string) =>
    parseUsda(`#usda 1.0\n\ndef Cube "Crate" (\n    prepend apiSchemas = ["MaterialBindingAPI"]\n)\n{\n    rel material:binding = </Wood>\n}\n\ndef Material "Wood"\n{\n${outputs}\n\n    def Shader "Surface"\n    {\n        uniform token info:id = "UsdPreviewSurface"\n        color3f inputs:diffuseColor = (1, 0, 0)\n        token outputs:surface\n    }\n\n    def Shader "Viewport"\n    {\n        uniform token info:id = "UsdPreviewSurface"\n        color3f inputs:diffuseColor = (0, 1, 0)\n        token outputs:surface\n    }\n}\n`);
  const UNIVERSAL = '    token outputs:surface.connect = </Wood/Surface.outputs:surface>';
  const STORM = '    token outputs:glslfx:surface.connect = </Wood/Viewport.outputs:surface>';
  const source = (stage: Stage, context?: string) => computeSurfaceSource(stage, stage.getPrimAtPath('/Wood')!, context)?.shader.name;

  test('un render context lit la sortie à son nom, sinon la sortie universelle', () => {
    const stage = material(`${STORM}\n${UNIVERSAL}`);
    expect(surfaceOutputName('glslfx')).toBe('outputs:glslfx:surface');
    expect(surfaceOutputName()).toBe('outputs:surface');
    expect([source(stage), source(stage, 'glslfx'), source(stage, 'ri')]).toEqual(['Surface', 'Viewport', 'Surface']);
  });

  test('sans sortie universelle, un render context sans sortie à son nom ne lit rien', () => {
    const stage = material(STORM);
    expect([source(stage), source(stage, 'glslfx'), source(stage, 'ri')]).toEqual([undefined, 'Viewport', undefined]);
  });

  test('la vue 3D prend la couleur du shader que son render context lit', () => {
    const stage = material(`${STORM}\n${UNIVERSAL}`);
    const color = (context?: string) => drawables(stage, undefined, undefined, undefined, context)[0].color;
    expect(color()).toEqual([1, 0, 0]);
    expect(color('glslfx')).toEqual([0, 1, 0]);
    expect(color('ri')).toEqual([1, 0, 0]);
  });

  test('la sortie d\'un render context a son explication', () => {
    expect(attributeDoc('outputs:glslfx:surface')).toBeDefined();
    expect(attributeDoc('outputs:glslfx:nope')).toBeUndefined();
  });
});

describe('lampes', () => {
  const open = (fill: string) =>
    parseUsda(`#usda 1.0\n\ndef Xform "Set"\n{\n    def Cube "Crate"\n    {\n        color3f[] primvars:displayColor = [(1, 0.5, 0.25)]\n    }\n\n    def Sphere "Ball"\n    {\n        color3f[] primvars:displayColor = [(1, 1, 1)]\n    }\n\n    def DistantLight "Key"\n    {\n        float inputs:intensity = 1\n    }\n\n    def SphereLight "Fill"\n    {\n${fill}\n    }\n}\n`);

  test('une lampe porte LightAPI, ses réglages et ses deux collections', () => {
    const stage = open('');
    const fill = stage.getPrimAtPath('/Set/Fill')!;
    expect(getLights(stage).map((light) => light.name)).toEqual(['Key', 'Fill']);
    expect(isLight(stage.getPrimAtPath('/Set/Crate')!)).toBe(false);
    expect(getAttribute(fill, 'inputs:intensity')?.value).toBe(1);
    expect(getAttribute(fill, 'collection:lightLink:includeRoot')?.value).toBe(true);
    expect(attributeOwner(fill, 'inputs:intensity')).toBe('LightAPI');
    expect(attributeOwner(fill, 'collection:lightLink:includeRoot')).toBe('CollectionAPI:lightLink');
    expect(attributeOwner(fill, 'inputs:radius')).toBe('SphereLight');
    // Un float tient sur 32 bits : le fallback de 0.53 s'écrit 0.53, comme dans un .usda de pxr.
    const angle = getAttribute(open('').getPrimAtPath('/Set/Key')!, 'inputs:angle')!;
    expect(formatValue('float', angle.value!)).toBe('0.53');
  });

  test('intensity compte en proportion, exposure en stops', () => {
    const fill = open('        color3f inputs:color = (1, 0.5, 0.25)\n        float inputs:exposure = 1\n        float inputs:intensity = 4').getPrimAtPath('/Set/Fill')!;
    expect(emission(fill)).toEqual([8, 4, 2]);
    expect(emission(open('').getPrimAtPath('/Set/Fill')!)).toEqual([1, 1, 1]);
  });

  test('la vue 3D donne à chaque prim la somme des lampes qui l\'éclairent', () => {
    const stage = open('        prepend rel collection:lightLink:excludes = </Set/Ball>');
    expect(lightsOf(stage, '/Set/Crate').map((light) => light.name)).toEqual(['Key', 'Fill']);
    expect(lightsOf(stage, '/Set/Ball').map((light) => light.name)).toEqual(['Key']);
    const colors = Object.fromEntries(drawables(stage).map((d) => [d.path, d.color]));
    // Crate reçoit 2 : sa couleur × 2 / 3. Ball reçoit 1 : sa couleur × 1 / 2.
    expect(colors['/Set/Crate']!.map((c) => Math.round(c * 1000) / 1000)).toEqual([0.667, 0.333, 0.167]);
    expect(colors['/Set/Ball']).toEqual([0.5, 0.5, 0.5]);
    // Sans lampe, la vue montre les couleurs telles quelles.
    expect(shade([1, 0.5, 0.25], undefined)).toEqual([1, 0.5, 0.25]);
  });
});
