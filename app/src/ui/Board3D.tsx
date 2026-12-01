// The 3D style: a toy tabletop drawn with three.js. It follows the same game state
// as the 2D map, uses the current map's layout and season colors, and opens the same clearing popup. Loaded only when picked.
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { E, MAP, type Faction, type MapDef } from '../game/engine';
import { MAP_H, MAP_W, MAP_X, MAP_Y, PALETTES, slotPos, tokenLayout } from '../game/board';
import { myActions, useGame } from '../game/store';
import { ClearingPopup } from './ClearingPopup';
import { INK_BOARD } from '../game/ink';

THREE.ColorManagement.enabled = false; // match the flat, saturated colors of the original 3D view

const V3 = (x: number, y: number, h = 0) => new THREE.Vector3((x - 500) * 0.01, h, (y - 390) * 0.01);
const CLOAK: Record<Faction, string> = { badger: '#6e7c8c', rabbit: '#d9772b', owl: '#7a58a8', otter: '#2f7fb5', fox: '#c0392b', hedgehog: '#8d6e3f', frog: '#3f9a4a', mole: '#c2507f' };
// Warrior pieces: one GLB per faction, built in Blender from art/recraft/pieces (silhouette extruded, face printed on
// the front). Loaded once and cloned per piece; the paint uses the faction color, the front cap keeps its face texture.
const PIECE_URLS = Object.fromEntries(Object.entries(import.meta.glob('../assets/pieces/*.glb', { eager: true, query: '?url', import: 'default' }))
  .map(([k, v]) => [k.split('/').pop()!.replace('.glb', ''), v as string])) as Record<Faction, string>;
// Scale matches a real board: a piece's body is about 1/40 of the board's width, like a wooden meeple on a printed map.
const PIECE_SCALE = .46;
// Width of each faction's piece on the board (measured from the model once loaded), used to space them apart.
const PIECE_W: Partial<Record<Faction, number>> = {};
let pieces: Promise<Record<Faction, THREE.Object3D>> | null = null;
const loadPieces = () => pieces ||= Promise.all((Object.keys(PIECE_URLS) as Faction[]).map(f => new GLTFLoader().loadAsync(PIECE_URLS[f]).then(gl => {
  gl.scene.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const old = m.material as THREE.MeshStandardMaterial;
    if (old.map) old.map.colorSpace = THREE.NoColorSpace; // the scene runs without color management, like the other textures
    m.material = old.map ? new THREE.MeshLambertMaterial({ map: old.map }) : new THREE.MeshLambertMaterial({ color: E.FACTIONS[f].color });
    m.castShadow = true; m.receiveShadow = true;
  });
  PIECE_W[f] = new THREE.Box3().setFromObject(gl.scene).getSize(new THREE.Vector3()).x * PIECE_SCALE;
  return [f, gl.scene] as const;
}))).then(Object.fromEntries) as Promise<Record<Faction, THREE.Object3D>>;

interface Scene3D {
  board: THREE.Group; rings: THREE.Mesh[]; ringOn: { on: boolean; dest: boolean; sel: boolean }[];
  pieces: Map<string, { obj: THREE.Object3D; t0: number; size: number; dying?: boolean }>;
  make: { critter(f: Faction): THREE.Group; building(f: Faction): THREE.Group; flag(f: Faction): THREE.Group; count(n: number): THREE.Group };
  project(r: number): DOMRect;
}

function build(cv: HTMLCanvasElement, m: MapDef, onPick: (r: number) => void, onDrag: () => boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  (renderer as unknown as { useLegacyLights: boolean }).useLegacyLights = true;
  const pal = PALETTES[m.key], scene = new THREE.Scene();
  scene.background = new THREE.Color('#5b4330');
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  const view = { x: 0, z: 0.3, zoom: 0.9 }; // pulled back a little so the board clears the stats bar and the hand
  const placeCamera = () => { camera.position.set(view.x, 9.7 / view.zoom, 8.0 / view.zoom + view.z); camera.lookAt(view.x, 0, 0.5 + view.z); };
  placeCamera();
  scene.add(new THREE.HemisphereLight('#fff4e0', '#7a6d5c', 0.58));
  const sun = new THREE.DirectionalLight('#fff0d8', 0.62); sun.position.set(-5, 10, 6); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 30 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008;
  scene.add(sun);
  const mats: Record<string, THREE.Material> = {};
  const M = (c: string, toon?: boolean) => mats[c + toon] ||= toon ? new THREE.MeshToonMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c });
  const mesh = (geo: THREE.BufferGeometry, color: string, pos?: THREE.Vector3 | null, o: { toon?: boolean; scale?: number[]; rot?: number[]; cast?: boolean } = {}) => {
    const x = new THREE.Mesh(geo, M(color, o.toon)); if (pos) x.position.copy(pos);
    if (o.scale) x.scale.set(o.scale[0], o.scale[1], o.scale[2]); if (o.rot) x.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    x.castShadow = o.cast !== false; x.receiveShadow = true; return x;
  };
  const R = m.regions, board = new THREE.Group(); scene.add(board);
  // The board: the season's painted map (the same picture as the Artistic look) on a thin board lying on a wooden
  // table. Only buildings, pieces and ruler flags stand up from it.
  const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), M('#5b4330')); table.rotation.x = -Math.PI / 2; table.position.y = -0.06; table.receiveShadow = true; board.add(table);
  board.add(mesh(new THREE.BoxGeometry(MAP_W * .01 + .06, 0.06, MAP_H * .01 + .06), '#3b2a1c', V3(MAP_X + MAP_W / 2, MAP_Y + MAP_H / 2, -0.03)));
  const paint = new THREE.TextureLoader().load(INK_BOARD[m.key]); paint.anisotropy = 8;
  const top = new THREE.Mesh(new THREE.PlaneGeometry(MAP_W * .01, MAP_H * .01), new THREE.MeshLambertMaterial({ map: paint }));
  top.rotation.x = -Math.PI / 2; top.position.copy(V3(MAP_X + MAP_W / 2, MAP_Y + MAP_H / 2, 0.001)); top.receiveShadow = true; board.add(top);
  // clearings: invisible discs to click, and a ring that lights up when you can act there
  const tops: THREE.Mesh[] = [], rings: THREE.Mesh[] = [], hit = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  R.forEach((c, i) => {
    const t = new THREE.Mesh(new THREE.CircleGeometry(0.72, 32), hit); t.rotation.x = -Math.PI / 2; t.position.copy(V3(c.x, c.y, 0.003)); t.userData.r = i; tops.push(t); board.add(t);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.025, 8, 64), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(V3(c.x, c.y, 0.01)); ring.visible = false; board.add(ring); rings.push(ring);
  });
  // name plates and special-clearing marks are printed flat on the board
  const label = (txt: string, w: number, h: number, font: string, color = '#2a1a12', bg: string | null = null) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!;
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#3b2418'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); }
    g.font = font; g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
  };
  const decal = (w: number, h: number, map: THREE.Texture, at: THREE.Vector3) => {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map, transparent: true }));
    d.rotation.x = -Math.PI / 2; d.position.copy(at); d.receiveShadow = true; board.add(d);
  };
  R.forEach(c => decal(c.name.length * 0.075 + 0.16, 0.22, label(c.name, 640, 110, '800 64px Grandstander, sans-serif', '#2a1a12', pal.plate), V3(c.x, c.y + 86, 0.004)));
  const markTex = (col: string) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.strokeStyle = '#3b2418'; g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(32, 32, 15, 0, 7); g.fill(); return new THREE.CanvasTexture(c); };
  const marks: [number, string][] = [...(m.blossoms || []).map(r => [r, '#f29bb8'] as [number, string]), ...(m.fair !== undefined ? [[m.fair, '#e2522c'] as [number, string]] : []), ...(m.dens || []).map(r => [r, '#8a6a43'] as [number, string])];
  for (const [r, col] of marks) decal(0.3, 0.3, markTex(col), V3(R[r].x - 56, R[r].y - 52, 0.005));
  // critters (wooden pieces) and buildings (storybook toys, toon shaded). Front faces the camera (+z).
  const sph = new THREE.SphereGeometry(1, 20, 14), cone = new THREE.ConeGeometry(1, 1, 16), cyl = new THREE.CylinderGeometry(1, 1, 1, 20), box = new THREE.BoxGeometry(1, 1, 1);
  const P3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const part = (g: THREE.Group, geo: THREE.BufferGeometry, color: string, pos: THREE.Vector3, scale: number[], rot?: number[]) => g.add(mesh(geo, color, pos, { toon: true, scale, rot }));
  const make: Scene3D['make'] = {
    critter(f) {
      // wooden warrior piece (GLB); it pops in as soon as the models finish loading
      const g = new THREE.Group();
      loadPieces().then(p => { const c = p[f].clone(); c.scale.setScalar(PIECE_SCALE); g.add(c); });
      return g;
    },
    building(f) {
      const g = new THREE.Group();
      const flag = (x: number, z: number, h: number) => { part(g, cyl, '#5a3e28', P3(x, h / 2, z), [.008, h, .008]); part(g, box, CLOAK[f], P3(x + .05, h - .04, z), [.1, .07, .008]); };
      if (f === 'badger') { part(g, sph, '#8a6a43', P3(0, 0, 0), [.15, .12, .14]); part(g, cyl, '#1e140e', P3(0, .04, .13), [.05, .06, .05], [Math.PI / 2, 0, 0]); flag(.1, -.06, .36); }
      if (f === 'owl') {
        part(g, cyl, '#a6794a', P3(0, .06, 0), [.11, .12, .11]); g.add(mesh(new THREE.TorusGeometry(.1, .04, 10, 32), '#785430', P3(0, .14, 0), { toon: true, rot: [Math.PI / 2, 0, 0] }));
        for (const x of [-.03, .035]) part(g, sph, '#f1dcc0', P3(x, .14, 0), [.03, .038, .03]);
        flag(.12, -.05, .4);
      }
      if (f === 'otter') { part(g, box, '#a6794a', P3(0, .075, 0), [.22, .15, .2]); part(g, cone, CLOAK[f], P3(0, .2, 0), [.18, .12, .18], [0, Math.PI / 4, 0]); part(g, box, '#1e140e', P3(0, .05, .1), [.06, .1, .01]); flag(.13, -.05, .42); }
      if (f === 'hedgehog') { part(g, cyl, '#8a6440', P3(0, .08, 0), [.09, .26, .09], [Math.PI / 2, 0, 0]); part(g, cyl, '#1e140e', P3(0, .08, .131), [.06, .01, .06], [Math.PI / 2, 0, 0]); part(g, sph, '#c4582a', P3(-.04, .17, -.05), [.05, .03, .05]); flag(.12, -.08, .38); }
      if (f === 'frog') { part(g, cyl, '#5f9fb0', P3(0, .01, 0), [.16, .02, .16]); part(g, cyl, '#5aa84a', P3(0, .03, 0), [.13, .02, .13]); part(g, cone, '#f2a9c4', P3(.03, .07, .02), [.035, .06, .035]); flag(.12, -.06, .36); }
      if (f === 'mole') { part(g, sph, '#7a5a3a', P3(0, 0, 0), [.13, .1, .12]); part(g, cyl, '#1e140e', P3(0, .05, .11), [.045, .01, .045], [1.2, 0, 0]); for (const x of [-.09, .08]) part(g, sph, '#9a948a', P3(x, .02, .07), [.03, .025, .03]); flag(.1, -.06, .36); }
      return g;
    },
    flag(f) { const g = new THREE.Group(); part(g, cyl, '#3a2f1c', P3(0, .2, 0), [.012, .4, .012]); part(g, box, E.FACTIONS[f].color, P3(.1, .34, 0), [.2, .12, .01]); return g; },
    count(n) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: label('×' + n, 128, 64, '800 44px Grandstander, sans-serif', '#2a1a12', '#fff6e3') })); s.scale.set(.26, .13, 1); const g = new THREE.Group(); g.add(s); return g; }, // grouped: the pop-in animation sets the group's scale, not the sprite's aspect
  };
  // input: drag to pan, wheel to zoom, click a clearing
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const pick = (e: MouseEvent) => { const b = cv.getBoundingClientRect(); ptr.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(ptr, camera); const h = ray.intersectObjects(tops)[0]; return h ? (h.object.userData.r as number) : null; };
  const onClick = (e: MouseEvent) => { if (onDrag()) return; const r = pick(e); if (r !== null) onPick(r); };
  const onMove = (e: MouseEvent) => { const r = pick(e); cv.style.cursor = r !== null && rings[r].visible ? 'pointer' : 'grab'; };
  const onWheel = (e: WheelEvent) => { e.preventDefault(); view.zoom = Math.min(2.6, Math.max(0.75, view.zoom * Math.exp(-e.deltaY * 0.0015))); placeCamera(); };
  cv.addEventListener('click', onClick); cv.addEventListener('pointermove', onMove); cv.addEventListener('wheel', onWheel, { passive: false });
  const resize = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w && h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } };
  const ro = new ResizeObserver(resize); ro.observe(cv); resize();
  const s: Scene3D = {
    board, rings, ringOn: R.map(() => ({ on: false, dest: false, sel: false })), pieces: new Map(), make,
    project(r) { const v = V3(R[r].x, R[r].y, .1).project(camera), b = cv.getBoundingClientRect(), x = b.left + (v.x + 1) / 2 * b.width, y = b.top + (1 - v.y) / 2 * b.height, k = 70 * view.zoom; return new DOMRect(x - k, y - k * .7, k * 2, k * 1.4); },
  };
  let raf = 0;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    for (const [k, p] of s.pieces) {
      const t = Math.min(1, (now - p.t0) / 450), sc = p.dying ? 1 - t : t < 1 ? 1 + Math.sin(t * Math.PI) * .25 * (1 - t) - (1 - t) * (1 - t) : 1;
      p.obj.scale.setScalar(Math.max(0.001, sc * p.size));
      if (p.dying && t >= 1) { board.remove(p.obj); s.pieces.delete(k); }
    }
    rings.forEach((g, i) => { const st = s.ringOn[i]; (g.material as THREE.MeshBasicMaterial).opacity = st.dest ? .55 + .45 * Math.sin(now / 160) : 1; });
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);
  const pan = (dx: number, dy: number) => { const k = 0.012 / view.zoom; view.x = Math.max(-5, Math.min(5, view.x - dx * k)); view.z = Math.max(-4, Math.min(4, view.z - dy * k)); placeCamera(); };
  const dispose = () => {
    cancelAnimationFrame(raf); ro.disconnect();
    cv.removeEventListener('click', onClick); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('wheel', onWheel);
    scene.traverse(x => { const mm = x as THREE.Mesh; mm.geometry?.dispose(); const mat = mm.material as THREE.Material & { map?: THREE.Texture }; mat?.map?.dispose(); mat?.dispose?.(); });
    renderer.dispose();
  };
  return { s, pan, dispose };
}

export default function Board3D() {
  const game = useGame(s => s.game), me = useGame(s => s.me), sel = useGame(s => s.selected), select = useGame(s => s.select), act = useGame(s => s.act);
  const mapKey = useGame(s => s.game?.map || (s.mode === 'online' ? s.room?.map : s.mapPick) || 'autumn');
  const cv = useRef<HTMLCanvasElement>(null), api = useRef<ReturnType<typeof build> | null>(null), drag = useRef({ moved: false, x: 0, y: 0, down: false });
  const [ready, setReady] = useState(0);
  const acts = useMemo(() => myActions(game, me), [game, me]);
  const dests = sel !== null ? acts.filter(a => a.type === 'move' && a.from === sel) : [];
  const click = useRef<(r: number) => void>(() => {});
  click.current = r => { const d = dests.find(a => a.to === r); if (d) act(d); else select(sel === r ? null : r); };

  // build the scene for this map; rebuild when the map changes
  useEffect(() => {
    const m = mapKey === 'random' ? E.MAPS.autumn : E.MAPS[mapKey] || MAP;
    api.current = build(cv.current!, m, r => click.current(r), () => drag.current.moved);
    setReady(x => x + 1);
    loadPieces().then(() => setReady(x => x + 1));
    return () => { api.current?.dispose(); api.current = null; };
  }, [mapKey]);

  // mirror the game state: rings, pieces, flags
  useEffect(() => {
    const s = api.current?.s; if (!s) return;
    const actR = new Set<number>(); acts.forEach(a => { if (a.region !== undefined && a.type !== 'card') actR.add(a.region); if (a.from !== undefined) actR.add(a.from); });
    const destR = new Set(dests.map(a => a.to!));
    s.rings.forEach((g, i) => {
      const st = { on: actR.has(i) || destR.has(i) || sel === i, dest: destR.has(i), sel: sel === i };
      s.ringOn[i] = st; g.visible = st.on; (g.material as THREE.MeshBasicMaterial).color.set(st.sel ? '#ffffff' : '#ffe27a'); g.scale.setScalar(st.dest ? 1.03 : 1);
    });
    const want = new Map<string, { make: () => THREE.Object3D; pos: THREE.Vector3; size: number }>(), now = performance.now();
    if (game) MAP.regions.forEach((c, r) => {
      game.regions[r].b.forEach((b, k) => { const p = slotPos(r, k); want.set(`b-${r}-${k}-${b}`, { make: () => s.make.building(b), pos: V3(p.x, p.y, 0), size: 1.2 }); });
      // Pieces are solid: lay them out in rows by their real widths so none overlaps another or the buildings above.
      const spots = new Map<string, THREE.Vector3>(), toks = tokenLayout(game, r), MAXW = 1.3, GAP = .03, ROW = .2;
      const rows: { key: string; w: number }[][] = [[]]; let rw = 0;
      for (const t of toks) {
        const w = PIECE_W[t.f] ?? .3;
        if (rw + w > MAXW && rows[rows.length - 1].length) { rows.push([]); rw = 0; }
        rows[rows.length - 1].push({ key: t.key, w }); rw += w + GAP;
      }
      const ctr = V3(c.x, c.y);
      rows.forEach((row, i) => {
        let x = ctr.x - (row.reduce((a, q) => a + q.w, 0) + GAP * (row.length - 1)) / 2;
        for (const q of row) { spots.set(q.key, new THREE.Vector3(x + q.w / 2, 0, ctr.z - .1 + i * ROW)); x += q.w + GAP; }
      });
      for (const t of toks) {
        const at = spots.get(t.key)!;
        want.set(t.key, { make: () => s.make.critter(t.f), pos: at, size: 1 });
        if (t.extra) want.set(`n-${t.key}-${t.extra}`, { make: () => s.make.count(t.extra), pos: at.clone().add(new THREE.Vector3(0, .5, 0)), size: 1 });
      }
      const rl = E.ruler(game, r); if (rl) want.set(`f-${r}-${rl}`, { make: () => s.make.flag(rl), pos: V3(c.x + 56, c.y - 62, 0), size: 1 });
    });
    for (const [k, p] of s.pieces) if (!want.has(k) && !p.dying) { p.dying = true; p.t0 = now; }
    for (const [k, w] of want) {
      const p = s.pieces.get(k);
      if (p && !p.dying) { p.obj.position.copy(w.pos); continue; }
      if (p) s.board.remove(p.obj);
      const obj = w.make(); obj.position.copy(w.pos); obj.rotation.y = k.startsWith('b-') ? (k.length * 7 % 5 - 2) * .06 : 0; obj.scale.setScalar(.001); // pieces stay square so their spacing holds
      s.board.add(obj); s.pieces.set(k, { obj, t0: now, size: w.size });
    }
  });

  // the popup follows a clearing on screen through a virtual anchor
  const anchor = useMemo(() => (sel === null ? null : { getBoundingClientRect: () => api.current?.s.project(sel) ?? new DOMRect() }), [sel, ready]);
  return (
    <div className="board board3d"
      onPointerDown={e => { drag.current = { moved: false, x: e.clientX, y: e.clientY, down: true }; }}
      onPointerMove={e => { const d = drag.current; if (!d.down) return; if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return; d.moved = true; api.current?.pan(e.clientX - d.x, e.clientY - d.y); d.x = e.clientX; d.y = e.clientY; }}
      onPointerUp={() => { drag.current.down = false; }} onPointerCancel={() => { drag.current.down = false; }}>
      <canvas ref={cv} className="map" aria-label="Forest map in 3D" />
      {game && sel !== null && anchor && <ClearingPopup r={sel} anchor={anchor} key={sel} />}
    </div>
  );
}
