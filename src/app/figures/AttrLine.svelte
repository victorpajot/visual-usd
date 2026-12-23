<script lang="ts">
  /**
   * La ligne qu'un attribut occupe dans le fichier .usda, découpée en ses trois morceaux :
   * le type de valeur (lime), le nom de l'attribut (orange), la valeur (rose).
   */
  import type { Locale } from '../../lessons/types';
  import { uiText } from '../i18n.svelte';

  let { typeName, name, value, swatch, locale }: { typeName: string; name: string; /** Le texte de la valeur, tel que le fichier l'écrit. */ value: string; /** Une couleur CSS à montrer à côté de la valeur. */ swatch?: string; locale: Locale } = $props();
</script>

<div class="line">
  <span class="part vtype"><b>{typeName}</b><small>{uiText(locale, 'legendType')}</small></span>
  <span class="part aname"><b>{name}</b><small>{uiText(locale, 'legendName')}</small></span>
  <span class="eq">=</span>
  <span class="part val"><b>{#if swatch}<span class="swatch" style:background={swatch}></span>{/if}{value}</b><small>{uiText(locale, 'legendValue')}</small></span>
</div>

<style>
  .line { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 8px; padding: 10px 12px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); }
  .part { display: inline-flex; flex-direction: column; gap: 3px; padding: 4px 8px; border: 1px solid currentColor; border-radius: 6px; min-width: 0; }
  .part b { font: 600 0.95rem var(--font-mono); overflow-wrap: anywhere; }
  .part small { font: 600 0.68rem var(--font); opacity: 0.85; }
  .eq { align-self: flex-start; padding-top: 5px; font: 600 0.95rem var(--font-mono); color: var(--text-dim); }
  .vtype { color: var(--lime); }
  .aname { color: var(--orange); }
  .val { color: var(--rose); }
  .swatch { display: inline-block; width: 0.8em; height: 0.8em; margin-right: 6px; border-radius: 3px; border: 1px solid var(--trait); vertical-align: -1px; }
</style>
