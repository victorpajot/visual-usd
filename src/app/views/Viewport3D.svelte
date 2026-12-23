<script lang="ts">
  /**
   * Aperçu 3D du stage (Three.js, chargé à la demande) : chaque prim géométrique est dessiné avec les
   * valeurs par défaut de son type, telles que les donne le schéma USD (Sphere : rayon 1 ; Cube : côté 2 ;
   * Cone et Cylinder : hauteur 2, rayon 1, axe Z). Un Xform ne se voit pas : il n'a pas de géométrie.
   * Ce n'est pas un rendu Hydra : seulement de quoi situer les prims.
   */
  import { onMount } from 'svelte';
  import type { Prim } from '../../engine/stage';

  let { prims, selected, hint }: { prims: Prim[]; selected?: string; hint: string } = $props();
  let host: HTMLDivElement;
  let api = $state<{ update: (prims: Prim[], selected?: string) => void } | null>(null);

  onMount(() => {
    let dispose = () => {};
    let gone = false;
    (async () => {
      const THREE = await import('three');
      const { OrbitControls } = await import('three/examples/jsm/controls/OrbitControls.js');
      if (gone) return;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      host.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.set(4.2, 3.2, 5.6);
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enablePan = false;
      controls.minDistance = 3;
      controls.maxDistance = 20;
      scene.add(new THREE.HemisphereLight(0xffffff, 0x30365c, 2.2));
      const key = new THREE.DirectionalLight(0xffffff, 1.6);
      key.position.set(3, 6, 4);
      scene.add(key);
      // Le sol du repère (y = 0, USD est Y vers le haut par défaut) et les trois axes à l'origine.
      const grid = new THREE.GridHelper(8, 8, 0x2c3358, 0x1d2340);
      scene.add(grid, new THREE.AxesHelper(1.6));
      const group = new THREE.Group();
      scene.add(group);

      const geometryOf = (typeName: string) => {
        if (typeName === 'Sphere') return new THREE.SphereGeometry(1, 32, 16);
        if (typeName === 'Cube') return new THREE.BoxGeometry(2, 2, 2);
        // Three.js dresse cônes et cylindres le long de Y ; USD les dresse le long de Z par défaut.
        if (typeName === 'Cone') return new THREE.ConeGeometry(1, 2, 32).rotateX(Math.PI / 2);
        if (typeName === 'Cylinder') return new THREE.CylinderGeometry(1, 1, 2, 32).rotateX(Math.PI / 2);
        return null;
      };

      const render = () => renderer.render(scene, camera);
      const update = (list: Prim[], sel?: string) => {
        for (const o of [...group.children]) {
          group.remove(o);
          o.traverse((c) => {
            const m = c as { geometry?: { dispose(): void }; material?: { dispose(): void } };
            m.geometry?.dispose();
            m.material?.dispose();
          });
        }
        for (const prim of list) {
          const geometry = geometryOf(prim.typeName);
          if (!geometry) continue;
          const on = prim.path === sel;
          const color = on ? 0xf2c94c : 0xa9acc8;
          const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, transparent: true, opacity: on ? 0.55 : 0.22, roughness: 0.6, depthWrite: false }));
          mesh.renderOrder = on ? 1 : 0;
          const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 30), new THREE.LineBasicMaterial({ color, transparent: true, opacity: on ? 1 : 0.7 }));
          mesh.add(edges);
          group.add(mesh);
        }
        render();
      };
      const resize = () => {
        const w = host.clientWidth;
        const h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        render();
      };
      const observer = new ResizeObserver(resize);
      observer.observe(host);
      controls.addEventListener('change', render);
      resize();
      api = { update };
      dispose = () => {
        observer.disconnect();
        controls.dispose();
        update([]);
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();
    return () => {
      gone = true;
      dispose();
    };
  });

  $effect(() => api?.update(prims, selected));
</script>

<div class="viewport" bind:this={host}><span class="hint">{hint}</span></div>

<style>
  .viewport { position: relative; width: 100%; height: 100%; min-height: 260px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--encre-2); overflow: hidden; }
  .viewport :global(canvas) { display: block; width: 100%; height: 100%; touch-action: none; cursor: grab; }
  .hint { position: absolute; left: 10px; bottom: 8px; color: var(--pale); font-size: 0.75rem; pointer-events: none; }
</style>
