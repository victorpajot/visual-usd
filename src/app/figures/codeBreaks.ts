/**
 * Les points de coupure d'une instruction Python affichée dans un cas pratique. Sur un écran étroit, une
 * instruction trop longue se coupe comme on la couperait à la main : après la parenthèse d'un appel, ou
 * avant le point d'une méthode. Jamais au milieu d'un nom, ni avant un crochet d'indice.
 */
const BREAK = '\u200b';
const NO_BREAK = '\u2060';

export function codeBreaks(code: string): string {
  return (
    code
      // Avant le point d'un appel de méthode : `stage` / `.GetPrimAtPath(`.
      .replace(/([A-Za-z0-9_)\]])\.(?=[A-Za-z_][A-Za-z0-9_]*\()/g, `$1${BREAK}.`)
      // Après la parenthèse ouvrante d'un appel qui a des arguments : `GetAttribute(` / `"size")`.
      .replace(/([A-Za-z0-9_\]])\((?![)\u200b])/g, `$1(${BREAK}`)
      // Pas de coupure avant un crochet d'indice : `ComputeSurfaceSource()[0]`, `"C<RD>[<L.>O]"`.
      .replace(/([A-Za-z0-9_)>])\[/g, `$1${NO_BREAK}[`)
      .replaceAll(BREAK + BREAK, BREAK)
  );
}
