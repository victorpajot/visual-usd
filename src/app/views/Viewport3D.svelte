<script lang="ts">
  /**
   * Aperçu 3D du stage (Three.js, chargé à la demande) : chaque prim géométrique visible est dessiné avec
   * les valeurs de ses attributs (src/engine/imaging.ts) : `radius`, `size`, `height`, `axis`,
   * `primvars:displayColor`, placé par sa matrice dans le monde. Un Xform ne se voit pas : il n'a pas de géométrie.
   * Ce n'est pas un rendu Hydra : seulement de quoi situer les prims.
   */
  import { onMount } from 'svelte';
  import type { Drawable } from '../../engine/imaging';

  let { drawables, selected, hint }: { drawables: Drawable[]; selected?: string; hint: string } = $props();
  let host: HTMLDivElement;
  let api = $state<{ update: (drawables: Drawable[], selected?: string) => void } | null>(null);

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
      controls.maxDistance = 40;
      scene.add(new THREE.HemisphereLight(0xffffff, 0x30365c, 2.2));
      const key = new THREE.DirectionalLight(0xffffff, 1.6);
      key.position.set(3, 6, 4);
      scene.add(key);
      // Le sol du repère (y = 0, USD est Y vers le haut par défaut) et les trois axes à l'origine.
      // Un carreau par unité. Le sol s'étend quand un prim est placé hors de lui.
      let ground = 8;
      let grid = new THREE.GridHelper(ground, ground, 0x2c3358, 0x1d2340);
      scene.add(grid, new THREE.AxesHelper(1.6));
      const group = new THREE.Group();
      scene.add(group);

      /** Un Mesh : chaque face découpée en triangles autour de son premier coin, avec la couleur de chaque coin. */
      const meshGeometry = (mesh: NonNullable<Drawable['mesh']>) => {
        const positions: number[] = [];
        const colors: number[] = [];
        mesh.faces.forEach((face, f) => {
          for (let k = 1; k + 1 < face.length; k++) {
            for (const corner of [0, k, k + 1]) {
              positions.push(...mesh.points[face[corner]]);
              colors.push(...(mesh.colors?.[f][corner] ?? [0.66, 0.67, 0.78]));
            }
          }
        });
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        g.computeVertexNormals();
        return g;
      };
      /** Le tour de chaque face d'un Mesh, en segments. */
      const meshEdges = (mesh: NonNullable<Drawable['mesh']>) => {
        const positions: number[] = [];
        for (const face of mesh.faces) face.forEach((point, k) => positions.push(...mesh.points[point], ...mesh.points[face[(k + 1) % face.length]]));
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        return g;
      };
      const geometryOf = (d: Drawable) => {
        if (d.shape === 'Mesh') return d.mesh ? meshGeometry(d.mesh) : null;
        if (d.shape === 'Sphere') return d.radius > 0 ? new THREE.SphereGeometry(d.radius, 32, 16) : null;
        if (d.shape === 'Cube') return d.size > 0 ? new THREE.BoxGeometry(d.size, d.size, d.size) : null;
        if (d.radius <= 0 || d.height <= 0) return null;
        const g = d.shape === 'Cone' ? new THREE.ConeGeometry(d.radius, d.height, 32) : new THREE.CylinderGeometry(d.radius, d.radius, d.height, 32);
        // Three.js dresse cônes et cylindres le long de Y ; l'attribut `axis` d'USD vaut Z par défaut.
        return d.axis === 'Z' ? g.rotateX(Math.PI / 2) : d.axis === 'X' ? g.rotateZ(-Math.PI / 2) : g;
      };
      /** La distance de l'origine au point le plus éloigné d'un prim, pour cadrer la caméra : sa position dans le monde, plus son rayon une fois mis à l'échelle. */
      const reach = (d: Drawable) => {
        const m = d.matrix;
        const local = d.shape === 'Mesh' ? Math.max(0, ...(d.mesh?.points ?? []).map((p) => Math.hypot(...p))) : d.shape === 'Sphere' ? d.radius : d.shape === 'Cube' ? (d.size * Math.sqrt(3)) / 2 : Math.hypot(d.radius, d.height / 2);
        const scale = Math.max(Math.hypot(m[0], m[1], m[2]), Math.hypot(m[4], m[5], m[6]), Math.hypot(m[8], m[9], m[10]));
        return Math.hypot(m[12], m[13], m[14]) + local * scale;
      };
      const HOME_DISTANCE = camera.position.length();
      let framed = 0;

      const render = () => renderer.render(scene, camera);
      /**
       * Le cadrage. À la première scène, la caméra se place avec de la marge : un prim qui grossit ensuite
       * grossit à l'image, au lieu d'être recadré à la même taille. Elle ne recule plus tard que si la
       * scène sort du cadre.
       */
      let placed = false;
      const frame = () => {
        if (!framed) return;
        const half = Math.atan(Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect));
        const fit = framed / Math.sin(half);
        if (!placed) camera.position.setLength(Math.max(HOME_DISTANCE, fit * 1.6));
        else if (fit * 1.05 > camera.position.length()) camera.position.setLength(fit * 1.15);
        placed = true;
        controls.update();
      };
      const update = (list: Drawable[], sel?: string) => {
        for (const o of [...group.children]) {
          group.remove(o);
          o.traverse((c) => {
            const m = c as { geometry?: { dispose(): void }; material?: { dispose(): void } };
            m.geometry?.dispose();
            m.material?.dispose();
          });
        }
        for (const d of list) {
          const geometry = geometryOf(d);
          if (!geometry) continue;
          // Les copies d'un PointInstancer sont rangées sous `path#rang` : choisir le PointInstancer les éclaire toutes.
          const on = d.path === sel || (!!sel && d.path.startsWith(`${sel}#`));
          // Sans `primvars:displayColor`, le prim est gris ; le prim choisi a ses arêtes en or.
          const fill = d.color ? new THREE.Color(...d.color) : new THREE.Color(on ? 0xf2c94c : 0xa9acc8);
          const line = on ? new THREE.Color(0xf2c94c) : fill;
          // Un Mesh porte une couleur par coin de face : le dégradé entre les coins est celui de l'interpolation.
          const material = d.mesh
            ? new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: d.color ? 0.6 : 0.22, roughness: 0.8, depthWrite: false })
            : new THREE.MeshStandardMaterial({ color: fill, transparent: true, opacity: d.color ? 0.45 : on ? 0.55 : 0.22, roughness: 0.6, depthWrite: false });
          const mesh = new THREE.Mesh(geometry, material);
          mesh.renderOrder = on ? 1 : 0;
          const edges = new THREE.LineSegments(d.mesh ? meshEdges(d.mesh) : new THREE.EdgesGeometry(geometry, 30), new THREE.LineBasicMaterial({ color: d.mesh && !on ? new THREE.Color(0xa9acc8) : line, transparent: true, opacity: on ? 1 : 0.7, depthTest: false }));
          // Les arêtes se voient à travers les surfaces : un prim placé dans un autre reste repérable.
          edges.renderOrder = 2;
          mesh.add(edges);
          // `Gf.Matrix4d` range ses lignes pour des vecteurs ligne, Three.js ses colonnes pour des vecteurs colonne :
          // les seize nombres sont dans le même ordre.
          mesh.matrixAutoUpdate = false;
          mesh.matrix.fromArray(d.matrix);
          group.add(mesh);
        }
        const far = Math.max(0, ...list.map((d) => Math.hypot(d.matrix[12], d.matrix[14])));
        if (2 * Math.ceil(far + 1) > ground) {
          scene.remove(grid);
          grid.dispose();
          ground = 2 * Math.ceil(far + 1);
          grid = new THREE.GridHelper(ground, ground, 0x2c3358, 0x1d2340);
          scene.add(grid);
        }
        // Quand la taille de la scène change, la caméra recule ou revient pour tout garder dans le cadre.
        const size = Math.max(0, ...list.map(reach));
        if (size !== framed) {
          framed = size;
          frame();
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
        frame();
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

  $effect(() => api?.update(drawables, selected));
</script>

<div class="viewport" bind:this={host}><span class="hint">{hint}</span></div>

<style>
  .viewport { position: relative; width: 100%; height: 100%; min-height: 260px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--encre-2); overflow: hidden; }
  .viewport :global(canvas) { display: block; width: 100%; height: 100%; touch-action: none; cursor: grab; }
  .hint { position: absolute; left: 10px; bottom: 8px; color: var(--pale); font-size: 0.75rem; pointer-events: none; }
</style>
