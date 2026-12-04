// The 3D style: a toy tabletop drawn with three.js. It follows the same game state
// as the 2D map, uses the current map's layout and season colors, and opens the same clearing popup. Loaded only when picked.
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as CANNON from 'cannon-es';
import { E, MAP, type Battle, type Faction, type MapDef } from '../game/engine';
import { MAP_H, MAP_W, MAP_X, MAP_Y, PALETTES, tokenLayout } from '../game/board';
import { DICE_MS, myActions, useGame, type CelOpts, type PieceStyle, type TurnPhase } from '../game/store';
import { ClearingPopup } from './ClearingPopup';
import { INK_BOARD } from '../game/ink';
import planksUrl from '../assets/ink/table/planks.webp';
import { lowPolyPiece, lowPolyWidth } from './lowPoly';

THREE.ColorManagement.enabled = false; // match the flat, saturated colors of the original 3D view

const V3 = (x: number, y: number, h = 0) => new THREE.Vector3((x - 500) * 0.01, h, (y - 390) * 0.01);
const CLOAK: Record<Faction, string> = { badger: '#6e7c8c', rabbit: '#d9772b', owl: '#7a58a8', otter: '#2f7fb5', fox: '#c0392b', hedgehog: '#8d6e3f', frog: '#3f9a4a', mole: '#c2507f' };
// Warrior pieces: one GLB per faction, built in Blender from art/recraft/pieces (silhouette extruded, face printed on
// the front). Loaded once and cloned per piece; the paint uses the faction color, the front cap keeps its face texture.
// pieces-low/ holds the same pieces faceted (build_pieces.py with LOW=1): simplified outline, one-step chamfer, flat shading.
const byFaction = (g: Record<string, unknown>) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k.split('/').pop()!.replace('.glb', ''), v as string])) as Record<Faction, string>;
const PIECE_URLS = {
  wood: byFaction(import.meta.glob('../assets/pieces/*.glb', { eager: true, query: '?url', import: 'default' })),
  lowwood: byFaction(import.meta.glob('../assets/pieces-low/*.glb', { eager: true, query: '?url', import: 'default' })),
};
type GlbSet = keyof typeof PIECE_URLS;
// Scale matches a real board: a piece's body is about 1/40 of the board's width, like a wooden meeple on a printed map.
const PIECE_SCALE = .46;
// Width of each faction's piece on the board (measured from the model once loaded), used to space them apart.
const PIECE_W: Record<GlbSet, Partial<Record<Faction, number>>> = { wood: {}, lowwood: {} };
// Cel shading (a Settings toggle): pieces, buildings and flags swap to a hard 3-step toon ramp and get an ink outline.
const ramp = (n: number) => {
  const t = new THREE.DataTexture(Uint8Array.from({ length: n }, (_, i) => Math.round(255 * (.28 + .72 * i / (n - 1)))), n, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t;
};
let RAMP = ramp(3), LINE_PX = 3;
const TOON = new WeakMap<THREE.Material, THREE.MeshToonMaterial>(), TOONS = new Set<THREE.MeshToonMaterial>();
// The outline is an inverted hull: a back-face copy pushed out along smoothed normals by a fixed screen width,
// so hard-edged (faceted) shapes get an unbroken line too.
const HULL_MAT = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { w: { value: new THREE.Vector2() }, color: { value: new THREE.Color() } },
  vertexShader: `uniform vec2 w; void main() { vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec2 d = (projectionMatrix * vec4(normalize(normalMatrix * normal), 0.0)).xy; p.xy += (length(d) > 0.0 ? normalize(d) : d) * w * p.w; p.z += .0015 * p.w; gl_Position = p; }`,
  fragmentShader: 'uniform vec3 color; void main() { gl_FragColor = vec4(color, 1.0); }',
});
/** Apply the Settings' cel options: outline colour and width (screen px), number of shading tones. */
function setCelOpts(o: CelOpts) {
  HULL_MAT.uniforms.color.value.set(o.line === 'white' ? '#fff8ec' : '#1a100a'); LINE_PX = o.width; HULL_MAT.visible = o.width > 0;
  if (RAMP.image.width !== o.bands) { RAMP.dispose(); RAMP = ramp(o.bands); TOONS.forEach(m => { m.gradientMap = RAMP; }); }
}
const HULL_GEO = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
const hullGeo = (g: THREE.BufferGeometry) => {
  let h = HULL_GEO.get(g);
  if (!h) { h = new THREE.BufferGeometry(); h.setIndex(g.index); h.setAttribute('position', g.getAttribute('position')); h = mergeVertices(h); h.computeVertexNormals(); HULL_GEO.set(g, h); }
  return h;
};
function celify(o: THREE.Object3D, on: boolean) {
  const meshes: THREE.Mesh[] = []; o.traverse(x => { if ((x as THREE.Mesh).isMesh && !x.userData.hull) meshes.push(x as THREE.Mesh); });
  for (const m of meshes) {
    const base: THREE.Material = m.userData.base ||= m.material as THREE.Material;
    let t = TOON.get(base);
    if (on && !t) { const b = base as THREE.MeshLambertMaterial; TOON.set(base, t = new THREE.MeshToonMaterial({ color: b.color, map: b.map, gradientMap: RAMP })); TOONS.add(t); }
    m.material = on ? t! : base;
    let hull = m.children.find(c => c.userData.hull);
    if (on && !hull && !(base as THREE.MeshLambertMaterial).map) { // printed faces are flat decals, no outline
      hull = new THREE.Mesh(hullGeo(m.geometry), HULL_MAT); hull.userData.hull = true; m.add(hull); }
    if (hull) hull.visible = on;
  }
}
const pieces: Partial<Record<GlbSet, Promise<Record<Faction, THREE.Object3D>>>> = {};
const loadPieces = (set: GlbSet) => pieces[set] ||= Promise.all((Object.keys(PIECE_URLS[set]) as Faction[]).map(f => new GLTFLoader().loadAsync(PIECE_URLS[set][f]).then(gl => {
  gl.scene.traverse(o => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    const old = m.material as THREE.MeshStandardMaterial;
    if (old.map) old.map.colorSpace = THREE.NoColorSpace; // the scene runs without color management, like the other textures
    m.material = old.map ? new THREE.MeshLambertMaterial({ map: old.map }) : new THREE.MeshLambertMaterial({ color: E.FACTIONS[f].color });
    m.castShadow = true; m.receiveShadow = true;
  });
  PIECE_W[set][f] = new THREE.Box3().setFromObject(gl.scene).getSize(new THREE.Vector3()).x * PIECE_SCALE;
  return [f, gl.scene] as const;
}))).then(Object.fromEntries) as Promise<Record<Faction, THREE.Object3D>>;

interface Scene3D {
  board: THREE.Group; rings: THREE.Mesh[]; ringOn: { on: boolean; dest: boolean; sel: boolean }[];
  pieces: Map<string, { obj: THREE.Object3D; t0: number; size: number; dying?: boolean }>;
  make: { critter(f: Faction, style: PieceStyle): THREE.Group; building(f: Faction): THREE.Group; flag(f: Faction): THREE.Group; count(n: number): THREE.Group };
  project(r: number): DOMRect;
  setTime(t: TurnPhase): void;
  setFlood(r: number | null): void;
  setCel(on: boolean): void;
  setPs2(on: boolean): void;
  roll(b: Battle, k: number): void;
}

function build(cv: HTMLCanvasElement, m: MapDef, onPick: (r: number) => void, onDrag: () => boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  (renderer as unknown as { useLegacyLights: boolean }).useLegacyLights = true;
  const pal = PALETTES[m.key], scene = new THREE.Scene();
  scene.background = new THREE.Color('#241811');
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  // S: how much bigger this board is than the standard 1020-wide one (the Great Wood is ~1.5×). Table, camera and shadows scale by it.
  const S = MAP_W / 1020, SD = MAP_H / 790;
  const view = { x: 0, z: 0.3, zoom: 0.9 / S }; // pulled back a little so the board clears the stats bar and the hand
  const placeCamera = () => { camera.position.set(view.x, 9.7 / view.zoom, 8.0 / view.zoom + view.z); camera.lookAt(view.x, 0, 0.5 + view.z); };
  placeCamera();
  const hemi = new THREE.HemisphereLight('#fff4e0', '#7a6d5c', 0.58); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0d8', 0.62); sun.position.set(-5, 10, 6); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -7 * S, right: 7 * S, top: 6 * SD, bottom: -6 * SD, near: 1, far: 30 }); sun.shadow.mapSize.set(S > 1 ? 4096 : 2048, S > 1 ? 4096 : 2048); sun.shadow.bias = -0.0008;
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
  // Tavern table: painted planks on top, darker rim, four legs down to a dim floor.
  const planks = new THREE.TextureLoader().load(planksUrl); planks.wrapS = planks.wrapT = THREE.RepeatWrapping; planks.repeat.set(3.4 * S, 2.7 * SD); planks.anisotropy = 8;
  const rim = planks.clone(); rim.repeat.set(6, .15); rim.needsUpdate = true;
  const TW = 13.5 * S, TD = 10.8 * SD, TT = .35, side = new THREE.MeshLambertMaterial({ map: rim, color: '#9a8a7a' });
  const table = new THREE.Mesh(new THREE.BoxGeometry(TW, TT, TD), [side, side, new THREE.MeshLambertMaterial({ map: planks }), M('#2a1d14'), side, side]);
  table.position.copy(V3(500, 390, -0.06 - TT / 2)); table.receiveShadow = true; board.add(table);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) board.add(mesh(new THREE.BoxGeometry(.5, 5.1, .5), '#3b2a1c', V3(500 + sx * (TW / 2 - .5) * 100, 390 + sz * (TD / 2 - .5) * 100, -2.9)));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), M('#241811')); floor.rotation.x = -Math.PI / 2; floor.position.y = -5.45; floor.receiveShadow = true; board.add(floor);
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
  // frogs' Flood: a flat pool of water with ripples laid over one clearing
  const flood = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!;
    g.fillStyle = 'rgba(95,179,214,.55)'; g.beginPath(); g.ellipse(128, 128, 120, 112, 0, 0, 7); g.fill();
    g.strokeStyle = '#2f6f8f'; g.lineWidth = 6; g.setLineDash([18, 10]); g.stroke(); g.setLineDash([]);
    g.strokeStyle = 'rgba(232,247,255,.9)'; g.lineWidth = 5;
    for (const [x, y, r] of [[80, 98, 34], [166, 150, 40], [116, 186, 24]]) { g.beginPath(); g.ellipse(x, y, r, r * .45, 0, 0, 7); g.stroke(); }
    const t = new THREE.CanvasTexture(c);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    o.rotation.x = -Math.PI / 2; o.visible = false; board.add(o); return o;
  })();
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
  const marks: [number, string][] = [...(m.blossoms || []).map(r => [r, '#f29bb8'] as [number, string]), ...(m.fair !== undefined ? [[m.fair, '#e2522c'] as [number, string]] : []), ...(m.dens || []).map(r => [r, '#8a6a43'] as [number, string]), ...(m.oak !== undefined ? [[m.oak, '#5f8a3a'] as [number, string]] : [])];
  for (const [r, col] of marks) decal(0.3, 0.3, markTex(col), V3(R[r].x - 56, R[r].y - 52, 0.005));
  // critters (wooden pieces) and buildings (storybook toys, toon shaded). Front faces the camera (+z).
  const sph = new THREE.SphereGeometry(1, 20, 14), cone = new THREE.ConeGeometry(1, 1, 16), cyl = new THREE.CylinderGeometry(1, 1, 1, 20), box = new THREE.BoxGeometry(1, 1, 1);
  const P3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const part = (g: THREE.Group, geo: THREE.BufferGeometry, color: string, pos: THREE.Vector3, scale: number[], rot?: number[]) => g.add(mesh(geo, color, pos, { toon: true, scale, rot }));
  let cel = false;
  const make: Scene3D['make'] = {
    critter(f, style) {
      if (style === 'animals') return lowPolyPiece(f);
      // wooden warrior piece (GLB, smooth or faceted); it pops in as soon as the models finish loading
      const g = new THREE.Group();
      loadPieces(style).then(p => { const c = p[f].clone(); c.scale.setScalar(PIECE_SCALE); if (cel) celify(c, true); g.add(c); });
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
  const onWheel = (e: WheelEvent) => { e.preventDefault(); view.zoom = Math.min(2.6, Math.max(0.55 / S, view.zoom * Math.exp(-e.deltaY * 0.0015))); placeCamera(); };
  cv.addEventListener('click', onClick); cv.addEventListener('pointermove', onMove); cv.addEventListener('wheel', onWheel, { passive: false });
  const resize = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w && h) { renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); } };
  const ro = new ResizeObserver(resize); ro.observe(cv); resize();
  // Battle dice: rounded wooden cubes in each side's color with carved pips. They are thrown in beside the clearing,
  // bounce twice and tumble to land on the rolled face; hits get a red ring once they settle.
  const dieGeo = new RoundedBoxGeometry(.24, .24, .24, 3, .045), dieMats: Partial<Record<Faction, THREE.Material[]>> = {};
  const FACE = [3, 4, 1, 6, 2, 5]; // box face order +x -x +y -y +z -z; opposite faces sum to 7
  const PIPS: Record<number, number[][]> = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] };
  const dieFace = (col: string, v: number) => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!;
    g.fillStyle = col; g.fillRect(0, 0, 128, 128);
    g.globalAlpha = .12; g.strokeStyle = '#2a1a12'; g.lineWidth = 2; // wood grain
    for (let y = 6; y < 128; y += 9) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(40, y + 4, 88, y - 4, 128, y + (y % 3)); g.stroke(); }
    g.globalAlpha = 1;
    for (const [px, py] of PIPS[v]) {
      const x = 32 + px * 32, y = 32 + py * 32;
      g.fillStyle = '#fff6e3'; g.beginPath(); g.arc(x + 1.5, y + 2, 12, 0, 7); g.fill(); // carved lip catching light
      g.fillStyle = '#2a1a12'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill();
    }
    return new THREE.CanvasTexture(c);
  };
  const dieMat = (f: Faction) => dieMats[f] ||= FACE.map(v => new THREE.MeshLambertMaterial({ map: dieFace(E.FACTIONS[f].color, v) }));
  const hitMat = new THREE.MeshBasicMaterial({ color: '#d33a2c', transparent: true });
  // Each roll is a real rigid-body throw: simulated up front with cannon-es (dice bounce off the board and each other
  // until they come to rest), recorded, then played back. The visible die is turned inside its body by a cube symmetry
  // so the face that physically ends on top shows the rolled number; that turn changes nothing about the physics.
  const DIE = .24, G = 60, HZ = 120; // a die is ~1.6 cm in world units, so gravity is scaled to match
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const NORMALS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(v => new THREE.Vector3(...v)); // box face order
  type Die = { obj: THREE.Group; ring: THREE.Mesh | null; frames: Float32Array; n: number; t0: number; k: number; end: number };
  let dice: Die[] = [];
  const clearDice = () => { for (const d of dice) { board.remove(d.obj); if (d.ring) board.remove(d.ring); } dice = []; };
  const simulate = (throws: { pos: THREE.Vector3; vel: THREE.Vector3; ang: THREE.Vector3; quat: THREE.Quaternion }[]) => {
    const w = new CANNON.World({ gravity: new CANNON.Vec3(0, -G, 0), allowSleep: true });
    const dm = new CANNON.Material(), gm = new CANNON.Material();
    w.addContactMaterial(new CANNON.ContactMaterial(dm, gm, { friction: .5, restitution: .35 }));
    w.addContactMaterial(new CANNON.ContactMaterial(dm, dm, { friction: .15, restitution: .45 }));
    const ground = new CANNON.Body({ mass: 0, material: gm, shape: new CANNON.Plane() }); ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0); w.addBody(ground);
    const V = (v: THREE.Vector3) => new CANNON.Vec3(v.x, v.y, v.z);
    const bodies = throws.map(t => {
      const b = new CANNON.Body({ mass: 1, material: dm, shape: new CANNON.Box(new CANNON.Vec3(DIE / 2, DIE / 2, DIE / 2)), position: V(t.pos), velocity: V(t.vel), angularVelocity: V(t.ang),
        quaternion: new CANNON.Quaternion(t.quat.x, t.quat.y, t.quat.z, t.quat.w), linearDamping: .05, angularDamping: .08, sleepSpeedLimit: .12, sleepTimeLimit: .25 });
      w.addBody(b); return b;
    });
    const frames: number[][] = bodies.map(() => []);
    for (let i = 0; i < HZ * 4; i++) { // ponytail: capped at 4 s of throw; a die still moving then just stops there
      w.step(1 / HZ);
      bodies.forEach((b, j) => frames[j].push(b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w));
      if (bodies.every(b => b.sleepState === CANNON.Body.SLEEPING)) break;
    }
    return bodies.map((b, j) => ({ b, frames: new Float32Array(frames[j]) }));
  };
  const animDice = (now: number) => {
    for (const d of dice) {
      const i = Math.min(d.n - 1, Math.max(0, Math.floor((now - d.t0) / (1000 * d.k) * HZ))) * 7, f = d.frames;
      d.obj.position.set(f[i], f[i + 1], f[i + 2]); d.obj.quaternion.set(f[i + 3], f[i + 4], f[i + 5], f[i + 6]);
      if (d.ring) d.ring.visible = i === (d.n - 1) * 7;
      const fade = Math.min(1, Math.max(0, (d.end - now) / 300)); d.obj.scale.setScalar(Math.max(.001, fade)); d.ring?.scale.setScalar(Math.max(.001, fade));
    }
    if (dice.length && now > Math.max(...dice.map(d => d.end))) clearDice();
  };
  // Time of day: a low warm sun from the east at dawn, high white light by day, a low orange sun from the west under a
  // violet sky at dusk. The scene eases toward the current preset, so the shadows swing and lengthen as the turn turns.
  type Light = { sky: THREE.Color; ground: THREE.Color; hemi: number; sunC: THREE.Color; sunI: number; pos: THREE.Vector3; bg: THREE.Color };
  const L = (sky: string, ground: string, h: number, sunC: string, sunI: number, pos: number[], bg: string): Light =>
    ({ sky: new THREE.Color(sky), ground: new THREE.Color(ground), hemi: h, sunC: new THREE.Color(sunC), sunI, pos: new THREE.Vector3(...pos), bg: new THREE.Color(bg) });
  const LIGHTS: Record<TurnPhase, Light> = {
    dawn: L('#ffdcc8', '#7a6a86', .6, '#ffb784', .85, [-8, 6.5, 4], '#2b1d20'),
    day: L('#fff4e0', '#7a6d5c', .58, '#fff0d8', .62, [-5, 10, 6], '#241811'),
    dusk: L('#b4a2dc', '#5a4258', .55, '#ff8a4c', .8, [8, 6, 3], '#160e12'),
  };
  let light = LIGHTS.day, lastT = 0;
  const easeLight = (now: number) => {
    const a = 1 - Math.exp(-(now - (lastT || now)) / 350); lastT = now;
    hemi.color.lerp(light.sky, a); hemi.groundColor.lerp(light.ground, a); hemi.intensity += (light.hemi - hemi.intensity) * a;
    sun.color.lerp(light.sunC, a); sun.intensity += (light.sunI - sun.intensity) * a; sun.position.lerp(light.pos, a);
    (scene.background as THREE.Color).lerp(light.bg, a);
  };
  const s: Scene3D = {
    board, rings, ringOn: R.map(() => ({ on: false, dest: false, sel: false })), pieces: new Map(), make,
    project(r) { const v = V3(R[r].x, R[r].y, .1).project(camera), b = cv.getBoundingClientRect(), x = b.left + (v.x + 1) / 2 * b.width, y = b.top + (1 - v.y) / 2 * b.height, k = 70 * view.zoom; return new DOMRect(x - k, y - k * .7, k * 2, k * 1.4); },
    setTime(t) { light = LIGHTS[t]; },
    setPs2(on) { ps2 = on; },
    setCel(on) { cel = on; for (const [k, p] of s.pieces) if (!k.startsWith('n-')) celify(p.obj, on); },
    setFlood(r) { flood.visible = r !== null && r !== undefined; if (flood.visible) flood.position.copy(V3(R[r!].x, R[r!].y, 0.013)); },
    roll(b, k) {
      clearDice();
      const c = R[b.region], now = performance.now(), defNeed = b.def === 'badger' ? 3 : 4, end = now + (DICE_MS + 2400) * k;
      // each side throws its handful from the camera side toward a spot below the clearing (kept on the board)
      const sides = [[b.att, b.attRolls, 4, -1], [b.def, b.defRolls, defNeed, 1]] as const, ups: { f: Faction; v: number; need: number }[] = [], throws = [];
      for (const [f, rolls, need, dir] of sides) {
        const aim = V3(Math.min(MAP_X + MAP_W - 90, Math.max(MAP_X + 90, c.x + dir * 60)), Math.min(MAP_Y + MAP_H - 50, c.y + 120)), hand = aim.clone().add(new THREE.Vector3(rnd(-.4, .4), rnd(1, 1.5), rnd(.5, .8)));
        for (const [i, v] of rolls.entries()) {
          ups.push({ f, v, need });
          const pos = hand.clone().add(new THREE.Vector3((i - (rolls.length - 1) / 2) * .28 + rnd(-.04, .04), rnd(0, .15), rnd(-.06, .06)));
          const vel = aim.clone().sub(pos).setY(0).multiplyScalar(rnd(1.2, 1.8)).setY(rnd(-1, 2));
          throws.push({ pos, vel, ang: new THREE.Vector3(rnd(-18, 18), rnd(-18, 18), rnd(-18, 18)), quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, 7), rnd(0, 7), rnd(0, 7))) });
        }
      }
      simulate(throws).forEach(({ b: body, frames }, j) => {
        const { f, v, need } = ups[j], n = frames.length / 7, q = body.quaternion;
        // which of the body's own axes ends up pointing at the sky
        const upLocal = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w).invert());
        const top = NORMALS.reduce((a, nrm) => (nrm.dot(upLocal) > a.dot(upLocal) ? nrm : a));
        const mesh = new THREE.Mesh(dieGeo, dieMat(f)); mesh.castShadow = true; mesh.receiveShadow = true;
        mesh.quaternion.setFromUnitVectors(NORMALS[FACE.indexOf(v)], top);
        const obj = new THREE.Group(); obj.add(mesh); board.add(obj);
        let ring: THREE.Mesh | null = null;
        if (v >= need) { ring = new THREE.Mesh(new THREE.TorusGeometry(.19, .018, 8, 40), hitMat); ring.rotation.x = -Math.PI / 2; ring.position.set(body.position.x, .006, body.position.z); ring.visible = false; board.add(ring); }
        dice.push({ obj, ring, frames, n, t0: now, k, end });
      });
    },
  };
  let raf = 0;
  // Retro filter: draw the scene at half resolution into a target, then upscale it blocky with 16-bit colour and
  // ordered dithering, like an old console's framebuffer.
  let ps2 = false;
  const rt = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const postMat = new THREE.ShaderMaterial({
    uniforms: { t: { value: rt.texture }, res: { value: new THREE.Vector2(1, 1) } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D t; uniform vec2 res; varying vec2 vUv;
      const float B[16] = float[16](0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
      void main() { vec2 p = floor(vUv * res); vec3 c = texture2D(t, (p + .5) / res).rgb;
        float d = B[int(mod(p.x, 4.)) + int(mod(p.y, 4.)) * 4] / 16. - .47;
        gl_FragColor = vec4(floor(c * 31. + d + .5) / 31., 1.0); }`,
  });
  const postScene = new THREE.Scene(), postCam = new THREE.Camera(); postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat));
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    for (const [k, p] of s.pieces) {
      const t = Math.min(1, (now - p.t0) / 450), sc = p.dying ? 1 - t : t < 1 ? 1 + Math.sin(t * Math.PI) * .25 * (1 - t) - (1 - t) * (1 - t) : 1;
      p.obj.scale.setScalar(Math.max(0.001, sc * p.size));
      if (p.dying && t >= 1) { board.remove(p.obj); s.pieces.delete(k); }
    }
    animDice(now); easeLight(now);
    rings.forEach((g, i) => { const st = s.ringOn[i]; (g.material as THREE.MeshBasicMaterial).opacity = st.dest ? .55 + .45 * Math.sin(now / 160) : 1; });
    HULL_MAT.uniforms.w.value.set(LINE_PX * 2 / (cv.clientWidth || 1), LINE_PX * 2 / (cv.clientHeight || 1));
    if (ps2) {
      const w = Math.max(1, Math.round(cv.clientWidth / 2)), h = Math.max(1, Math.round(cv.clientHeight / 2));
      if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); postMat.uniforms.res.value.set(w, h); }
      renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(postScene, postCam);
    } else renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(loop);
  const pan = (dx: number, dy: number) => { const k = 0.012 / view.zoom; view.x = Math.max(-5 * S, Math.min(5 * S, view.x - dx * k)); view.z = Math.max(-4 * SD, Math.min(4 * SD, view.z - dy * k)); placeCamera(); };
  const dispose = () => {
    cancelAnimationFrame(raf); ro.disconnect();
    cv.removeEventListener('click', onClick); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('wheel', onWheel);
    scene.traverse(x => { const mm = x as THREE.Mesh; mm.geometry?.dispose(); for (const mat of ([] as (THREE.Material & { map?: THREE.Texture })[]).concat(mm.material as never ?? [])) { mat.map?.dispose(); mat.dispose?.(); } });
    rt.dispose(); postMat.dispose(); renderer.dispose();
  };
  return { s, pan, dispose };
}

export default function Board3D() {
  const game = useGame(s => s.game), me = useGame(s => s.me), sel = useGame(s => s.selected), select = useGame(s => s.select), act = useGame(s => s.act);
  const mapKey = useGame(s => s.game?.map || (s.mode === 'online' ? s.room?.map : s.mapPick) || 'autumn');
  const style = useGame(s => s.pieceStyle), tag = style === 'wood' ? '' : '-' + style; // piece keys carry the style, so switching it swaps every warrior with the usual pop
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
    return () => { api.current?.dispose(); api.current = null; };
  }, [mapKey]);
  // once a wooden set has loaded its widths are known, so lay the pieces out again
  useEffect(() => { if (style !== 'animals') loadPieces(style).then(() => setReady(x => x + 1)); }, [style]);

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
      // Buildings sit on an arc along the clearing's back-left edge, so the warriors (centred a little front-right) never hide them.
      game.regions[r].b.forEach((b, k) => {
        const a = (135 + (k - (c.slots - 1) / 2) * 36) * Math.PI / 180, RAD = .54;
        want.set(`b-${r}-${k}-${b}`, { make: () => s.make.building(b), pos: V3(c.x, c.y).add(new THREE.Vector3(Math.cos(a) * RAD, 0, -Math.sin(a) * RAD)), size: 1.2 });
      });
      // Pieces are solid: lay them out in rows by their real widths so none overlaps another or the buildings above.
      const spots = new Map<string, THREE.Vector3>(), toks = tokenLayout(game, r), MAXW = .95, GAP = .03, ROW = .2;
      const rows: { key: string; w: number }[][] = [[]]; let rw = 0;
      for (const t of toks) {
        const w = (style === 'animals' ? lowPolyWidth(t.f) : PIECE_W[style][t.f]) ?? .3;
        if (rw + w > MAXW && rows[rows.length - 1].length) { rows.push([]); rw = 0; }
        rows[rows.length - 1].push({ key: t.key + tag, w }); rw += w + GAP;
      }
      const ctr = V3(c.x + 14, c.y + 10);
      rows.forEach((row, i) => {
        let x = ctr.x - (row.reduce((a, q) => a + q.w, 0) + GAP * (row.length - 1)) / 2;
        for (const q of row) { spots.set(q.key, new THREE.Vector3(x + q.w / 2, 0, ctr.z - .1 + i * ROW)); x += q.w + GAP; }
      });
      for (const t of toks) {
        const key = t.key + tag, at = spots.get(key)!;
        want.set(key, { make: () => s.make.critter(t.f, style), pos: at, size: 1 });
        if (t.extra) want.set(`n-${t.key}-${t.extra}`, { make: () => s.make.count(t.extra), pos: at.clone().add(new THREE.Vector3(0, .5, 0)), size: 1 });
      }
      const rl = E.ruler(game, r); if (rl) want.set(`f-${r}-${rl}`, { make: () => s.make.flag(rl), pos: V3(c.x + 56, c.y - 62, 0), size: 1 });
    });
    for (const [k, p] of s.pieces) if (!want.has(k) && !p.dying) { p.dying = true; p.t0 = now; }
    for (const [k, w] of want) {
      const p = s.pieces.get(k);
      if (p && !p.dying) { p.obj.position.copy(w.pos); continue; }
      if (p) s.board.remove(p.obj);
      const obj = w.make(); if (cel && !k.startsWith('n-')) celify(obj, true); obj.position.copy(w.pos); obj.rotation.y = k.startsWith('b-') ? (k.length * 7 % 5 - 2) * .06 : 0; obj.scale.setScalar(.001); // pieces stay square so their spacing holds
      s.board.add(obj); s.pieces.set(k, { obj, t0: now, size: w.size });
    }
  });

  // lighting follows the current player's dawn, day and dusk (Settings can turn it off)
  const tp = useGame(s => s.turnPhase), lightOn = useGame(s => s.light);
  useEffect(() => { api.current?.s.setTime(lightOn ? tp : 'day'); }, [tp, lightOn, ready]);
  const flooded = game?.flooded ?? null;
  useEffect(() => { api.current?.s.setFlood(flooded); }, [flooded, ready]);
  const cel = useGame(s => s.cel), celOpts = useGame(s => s.celOpts), ps2 = useGame(s => s.ps2);
  useEffect(() => { api.current?.s.setCel(cel); }, [cel, ready]);
  useEffect(() => { setCelOpts(celOpts); }, [celOpts]);
  useEffect(() => { api.current?.s.setPs2(ps2); }, [ps2, ready]);

  // battle dice roll onto the board beside the clearing
  const battle = useGame(s => s.battle), k = useGame(s => (s.mode === 'solo' ? { slow: 1.7, normal: 1, fast: 0.5 }[s.speed] : 1));
  useEffect(() => { if (battle) api.current?.s.roll(battle, k); }, [battle]); // eslint-disable-line react-hooks/exhaustive-deps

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
