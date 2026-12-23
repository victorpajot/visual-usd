<script lang="ts">
  /**
   * Une capture d'écran d'un logiciel (usdview), faite sur le fichier de la leçon (tools/captures).
   * L'image est enregistrée à deux pixels par point : elle s'affiche à sa taille d'origine au plus, et un
   * appui l'ouvre en grand, où elle défile si l'écran est trop étroit.
   */
  import type { Capture, Locale } from '../lessons/types';
  import { plainText } from './proseText';
  import Prose from './Prose.svelte';

  let { capture, locale }: { capture: Capture; locale: Locale } = $props();
  let dialog: HTMLDialogElement;
  const caption = $derived(capture.caption[locale]);
</script>

<figure class="capture">
  <button class="thumb" onclick={() => dialog.showModal()} aria-haspopup="dialog">
    <img src={capture.src} width={capture.width / 2} height={capture.height / 2} alt={plainText(caption)} loading="lazy" decoding="async" />
  </button>
  <figcaption><Prose text={caption} inline /></figcaption>
</figure>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -- Échap ferme déjà la fenêtre ; le clic est un raccourci. -->
<dialog bind:this={dialog} onclick={() => dialog.close()}>
  <img src={capture.src} width={capture.width * 0.75} height={capture.height * 0.75} alt={plainText(caption)} />
</dialog>

<style>
  .capture { margin: 12px 0 0; display: flex; flex-direction: column; gap: 6px; max-width: 480px; }
  .thumb { display: block; padding: 0; background: none; border: 1px solid var(--border); border-radius: var(--radius); overflow: hidden; cursor: zoom-in; align-self: flex-start; max-width: 100%; }
  .thumb img { display: block; max-width: 100%; height: auto; }
  figcaption { color: var(--text-dim); font-size: 0.85rem; line-height: 1.45; }
  dialog { padding: 0; border: 1px solid var(--border); border-radius: var(--radius); background: var(--bg); max-width: 96vw; max-height: 90vh; overflow: auto; cursor: zoom-out; }
  dialog::backdrop { background: rgb(0 0 0 / 0.7); }
  dialog img { display: block; }
</style>
