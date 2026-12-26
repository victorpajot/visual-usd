import { describe, expect, it } from 'vitest';
import { codeBreaks } from '../src/app/figures/codeBreaks';

/** Les points de coupure, rendus visibles : ¦ là où la ligne peut se couper, ⁀ là où elle ne le peut pas. */
const shown = (code: string) => codeBreaks(code).replaceAll('\u200b', '¦').replaceAll('\u2060', '⁀');

describe('codeBreaks', () => {
  it('coupe avant le point d\'une méthode et après la parenthèse d\'un appel', () => {
    expect(shown('color = ball.GetAttribute({{orange:"primvars:displayColor"}})')).toBe('color = ball¦.GetAttribute(¦{{orange:"primvars:displayColor"}})');
  });
  it('ne coupe pas un appel sans argument, ni un nom de module ou de token', () => {
    expect(shown('size.Get() → 2.0')).toBe('size¦.Get() → 2.0');
    expect(shown('model_api.SetKind(Kind.Tokens.component)')).toBe('model_api¦.SetKind(¦Kind.Tokens.component)');
  });
  it('laisse un tuple et un path entiers', () => {
    expect(shown('translation.Set({{rose:(0, 2, 0)}})')).toBe('translation¦.Set(¦{{rose:(0, 2, 0)}})');
    expect(shown('→ {{vert:/Set/Looks/Wood/Surface.outputs:surface}}')).toBe('→ {{vert:/Set/Looks/Wood/Surface.outputs:surface}}');
  });
  it('ne coupe pas avant un crochet d\'indice', () => {
    expect(shown('material.ComputeSurfaceSource()[0].GetPath()')).toBe('material¦.ComputeSurfaceSource()⁀[0]¦.GetPath()');
  });
  it('garde un point de coupure déjà écrit, sans le doubler', () => {
    expect(shown('ball\u200b.GetAttribute(\u200b"size")')).toBe('ball¦.GetAttribute(¦"size")');
  });
});
