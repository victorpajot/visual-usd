/**
 * Les paths, comme `Sdf.Path` : l'adresse d'un prim (`/Set/Props/Ball`) ou d'un de ses attributs
 * (`/Set/Props/Ball.radius`). Un path reste ici une chaîne ; chaque fonction porte le nom de la méthode
 * de `Sdf.Path` qu'elle reproduit, en camelCase. La CI compare les deux (fixtures/lecons.json, `paths`).
 *
 * Seuls les paths absolus sont traités : les paths relatifs (`../Crate`) et les paths de variants
 * arrivent avec les leçons qui s'en servent.
 */
import { isValidName } from './stage';

/** Le path du root du stage, comme `Sdf.Path.absoluteRootPath`. */
export const ROOT_PATH = '/';

/** Un nom d'attribut valide : des identifiants séparés par `:` (`radius`, `primvars:displayColor`). */
export function isValidPropertyName(name: string): boolean {
  return name.split(':').every(isValidName);
}

/** Le path du prim et, s'il y en a un, le nom de l'attribut : `/Set/Ball.radius` → ['/Set/Ball', 'radius']. */
function split(path: string): [string, string | undefined] {
  const dot = path.indexOf('.');
  return dot < 0 ? [path, undefined] : [path.slice(0, dot), path.slice(dot + 1)];
}

/** Les noms de prims d'un path : `/Set/Props/Ball.radius` → ['Set', 'Props', 'Ball']. */
export function primNames(path: string): string[] {
  const [prim] = split(path);
  return prim === ROOT_PATH ? [] : prim.split('/').slice(1);
}

/** Comme `Sdf.Path.IsValidPathString(text)`, pour un path absolu de prim ou d'attribut. */
export function isValidPath(path: string): boolean {
  if (!path.startsWith('/')) return false;
  const [prim, property] = split(path);
  if (prim === ROOT_PATH) return property === undefined;
  if (!prim.split('/').slice(1).every(isValidName)) return false;
  return property === undefined || isValidPropertyName(property);
}

function check(path: string): void {
  if (!isValidPath(path)) throw new Error(`Path invalide : « ${path} »`);
}

/** Comme `path.IsPrimPath()` : le path désigne un prim (le root `/` n'en est pas un). */
export function isPrimPath(path: string): boolean {
  return isValidPath(path) && path !== ROOT_PATH && split(path)[1] === undefined;
}

/** Comme `path.IsPropertyPath()` : le path désigne un attribut. */
export function isPropertyPath(path: string): boolean {
  return isValidPath(path) && split(path)[1] !== undefined;
}

/** Comme `path.name` : le dernier nom du path, celui du prim ou celui de l'attribut. */
export function pathName(path: string): string {
  check(path);
  const [prim, property] = split(path);
  return property ?? (prim === ROOT_PATH ? ROOT_PATH : primNames(prim).at(-1)!);
}

/** Comme `path.GetPrimPath()` : le path du prim, sans le nom de l'attribut. Le root n'est pas un prim : chaîne vide, comme pxr. */
export function getPrimPath(path: string): string {
  check(path);
  return path === ROOT_PATH ? '' : split(path)[0];
}

/**
 * Comme `path.GetParentPath()` : le path d'un attribut rend celui de son prim, le path d'un prim celui de
 * son parent, et `/Set` rend `/`. Le root n'a pas de parent : chaîne vide, comme le path vide de pxr.
 */
export function getParentPath(path: string): string {
  check(path);
  const [prim, property] = split(path);
  if (property !== undefined) return prim;
  if (prim === ROOT_PATH) return '';
  const names = primNames(prim);
  return names.length === 1 ? ROOT_PATH : '/' + names.slice(0, -1).join('/');
}

/** Comme `path.pathElementCount` : le nombre de noms du path, celui de l'attribut compris. */
export function pathElementCount(path: string): number {
  check(path);
  return primNames(path).length + (split(path)[1] === undefined ? 0 : 1);
}

/** Comme `path.AppendChild(name)` : le path d'un enfant du prim. */
export function appendChild(path: string, name: string): string {
  check(path);
  if (split(path)[1] !== undefined) throw new Error(`Un attribut n'a pas d'enfant : ${path}`);
  if (!isValidName(name)) throw new Error(`Nom de prim invalide : « ${name} »`);
  return path === ROOT_PATH ? ROOT_PATH + name : `${path}/${name}`;
}

/** Comme `path.AppendProperty(name)` : le path d'un attribut du prim. */
export function appendProperty(path: string, name: string): string {
  if (!isPrimPath(path)) throw new Error(`Seul un prim porte des attributs : ${path}`);
  if (!isValidPropertyName(name)) throw new Error(`Nom d'attribut invalide : « ${name} »`);
  return `${path}.${name}`;
}

/** Comme `path.GetPrefixes()` : le path de chaque ancêtre, du plus haut au path lui-même. */
export function getPrefixes(path: string): string[] {
  check(path);
  const names = primNames(path);
  const out = names.map((_, k) => '/' + names.slice(0, k + 1).join('/'));
  return split(path)[1] === undefined ? out : [...out, path];
}

/** Comme `path.HasPrefix(prefix)` : `prefix` est le path lui-même ou celui d'un de ses ancêtres. */
export function hasPrefix(path: string, prefix: string): boolean {
  check(path);
  check(prefix);
  return prefix === ROOT_PATH || path === prefix || getPrefixes(path).includes(prefix);
}
