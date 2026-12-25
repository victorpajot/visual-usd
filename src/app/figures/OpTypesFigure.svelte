<script lang="ts">
  /**
   * Tous les types de xformOps, par famille : le nom de l'attribut est `xformOp:` suivi du type d'op.
   * La liste vient du mini moteur (`OP_FAMILIES`), que la CI compare à `UsdGeom.XformOp`.
   */
  import { OP_FAMILIES, XFORM_OPS, type OpFamily } from '../../engine/xform';
  import type { Locale } from '../../lessons/types';

  let { locale }: { locale: Locale } = $props();

  /** Les types d'une famille, regroupés par type de valeur, dans l'ordre de la table du moteur. */
  const rows = (family: OpFamily) => {
    const groups: { typeName: string; names: string[] }[] = [];
    for (const [name, typeName] of Object.entries(OP_FAMILIES[family])) {
      const last = groups.at(-1);
      if (last?.typeName === typeName) last.names.push(name);
      else groups.push({ typeName, names: [name] });
    }
    return groups;
  };
  const families = (Object.keys(OP_FAMILIES) as OpFamily[]).map((family) => ({ family, rows: rows(family) }));

  const L = {
    fr: {
      title: 'Les types de xformOps',
      name: "Le nom de l'attribut : `xformOp:`, puis le type.",
      used: 'dans cette leçon',
      families: { translation: 'Translation', rotation: 'Rotation', scale: 'Échelle', matrix: 'Matrice' },
      values: {
        'translation:double3': 'x, y, z',
        'translation:double': 'un axe seul',
        'rotation:float': 'un axe seul, un angle en degrés',
        'rotation:float3': "trois angles ; le nom donne l'ordre des axes",
        'rotation:quatf': 'un quaternion',
        'scale:float3': 'x, y, z',
        'scale:float': 'un axe seul',
        'matrix:matrix4d': 'une matrice entière : translation, rotation et échelle réunies',
      } as Record<string, string>,
    },
    en: {
      title: 'The types of xformOps',
      name: 'The name of the attribute: `xformOp:`, then the type.',
      used: 'in this lesson',
      families: { translation: 'Translation', rotation: 'Rotation', scale: 'Scale', matrix: 'Matrix' },
      values: {
        'translation:double3': 'x, y, z',
        'translation:double': 'a single axis',
        'rotation:float': 'a single axis, an angle in degrees',
        'rotation:float3': 'three angles; the name gives the order of the axes',
        'rotation:quatf': 'a quaternion',
        'scale:float3': 'x, y, z',
        'scale:float': 'a single axis',
        'matrix:matrix4d': 'a whole matrix: translation, rotation and scale together',
      } as Record<string, string>,
    },
  };
  const l = $derived(L[locale]);
</script>

<div class="types">
  <div class="title">
    <span>{l.title}</span>
    <span class="legend"><span class="chip used">xformOp:…</span> {l.used}</span>
  </div>
  {#each families as f (f.family)}
    <section>
      <h5>{l.families[f.family]}</h5>
      {#each f.rows as row (row.typeName)}
        <div class="row">
          <span class="chips">{#each row.names as name (name)}<span class={['chip', { used: name in XFORM_OPS }]}>{name}</span>{/each}</span>
          <span class="what"><span class="vtype">{row.typeName}</span> {l.values[`${f.family}:${row.typeName}`]}</span>
        </div>
      {/each}
    </section>
  {/each}
</div>

<style>
  .types { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 8px 12px; min-width: 0; font-size: 0.88rem; }
  .title { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; padding-bottom: 8px; border-bottom: 1px solid var(--trait); font-weight: 700; }
  .legend { display: inline-flex; align-items: center; gap: 6px; color: var(--text-dim); font-weight: 500; font-size: 0.8rem; }
  section { display: grid; grid-template-columns: 5.6rem minmax(0, 1fr); gap: 6px 10px; padding: 8px 0; border-top: 1px solid var(--trait); }
  section:first-of-type { border-top: 0; }
  h5 { grid-row: span 3; margin: 0; padding-top: 3px; color: var(--text-dim); font: 700 0.76rem var(--font-display); letter-spacing: 0.06em; text-transform: uppercase; }
  .row { grid-column: 2; display: flex; flex-direction: column; gap: 3px; min-width: 0; }
  .chips { display: flex; flex-wrap: wrap; gap: 4px; }
  .chip { padding: 1px 7px; border: 1px dashed color-mix(in srgb, var(--orange) 45%, transparent); border-radius: 6px; color: var(--orange); font: 600 0.82rem var(--font-mono); }
  .chip.used { border-style: solid; border-color: var(--orange); background: color-mix(in srgb, var(--orange) 14%, transparent); }
  .what { color: var(--sourd); font-size: 0.82rem; }
  .vtype { color: var(--lime); font: 600 0.8rem var(--font-mono); }
</style>
