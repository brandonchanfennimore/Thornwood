// Low-poly warriors for the 3D look: each faction's animal built from a few faceted shapes (flat shading, no textures),
// standing on a small hex plinth. Settings switch between these and the carved wooden pieces.
import * as THREE from 'three';
import { E, type Faction } from '../game/engine';

const G = {
  ico: new THREE.IcosahedronGeometry(1, 0), dodec: new THREE.DodecahedronGeometry(1, 0), oct: new THREE.OctahedronGeometry(1, 0),
  cone4: new THREE.ConeGeometry(1, 1, 4), cone5: new THREE.ConeGeometry(1, 1, 5), hex: new THREE.CylinderGeometry(1, 1, 1, 6),
};
type Geo = keyof typeof G;
const mats = new Map<string, THREE.Material>();
const mat = (c: string) => { let m = mats.get(c); if (!m) mats.set(c, m = new THREE.MeshLambertMaterial({ color: c, flatShading: true })); return m; };
const shade = (hex: string, k: number) => { const c = new THREE.Color(hex); return '#' + (k < 0 ? c.multiplyScalar(1 + k) : c.lerp(new THREE.Color('#fff4e0'), k)).getHexString(); };
const INK = '#1e140e', CREAM = '#f1dcc0', WHITE = '#fff6e3', BASE_H = .024, SIZE = 1.25; // SIZE: about as big as the wooden pieces

// [shape, color, position, scale, rotation]; positions are above the plinth, +z faces the camera
type Part = [Geo, string, number[], number[], number[]?];
const eyes = (y: number, z: number, x = .03): Part[] => [-x, x].map(ex => ['oct', INK, [ex, y, z], [.011, .011, .011]] as Part);
// a cone pointing along (0, cos a, sin a): a = 0 up, π/2 toward the camera, negative angles lean back
const cone = (geo: Geo, c: string, pos: number[], r: number, len: number, a: number): Part => [geo, c, pos, [r, len, r], [a, 0, 0]];
const pair = (fn: (s: number) => Part[]) => [-1, 1].flatMap(fn);

function parts(f: Faction): Part[] {
  const c = E.FACTIONS[f].color, dk = shade(c, -.35), lt = shade(c, .45);
  switch (f) {
    case 'badger': return [
      ['ico', c, [0, .12, 0], [.1, .11, .09]], ['ico', c, [0, .27, .02], [.075, .065, .075]],
      ['oct', '#f4f1ea', [0, .3, .035], [.024, .05, .07]], ...pair(s => [['dodec', dk, [s * .05, .33, 0], [.022, .022, .018]]]),
      ['ico', INK, [0, .265, .095], [.016, .014, .014]], ...eyes(.285, .075)];
    case 'rabbit': return [
      ['ico', c, [0, .11, 0], [.095, .1, .085]], ['ico', CREAM, [0, .1, .042], [.06, .07, .05]], ['ico', c, [0, .24, .01], [.07, .065, .065]],
      ...pair(s => [['cone4', c, [s * .03, .36, -.01], [.022, .13, .018], [0, 0, -s * .15]]]),
      ['ico', CREAM, [0, .07, -.09], [.03, .03, .03]], ['ico', '#f29bb8', [0, .235, .072], [.012, .01, .01]], ...eyes(.255, .06)];
    case 'owl': return [
      ['ico', c, [0, .15, 0], [.1, .15, .09]], ['ico', lt, [0, .12, .04], [.07, .1, .055]],
      ...pair(s => [['ico', dk, [s * .085, .14, 0], [.03, .09, .06]], ['cone4', dk, [s * .045, .3, 0], [.02, .06, .02], [0, 0, -s * .3]],
        ['hex', WHITE, [s * .035, .22, .08], [.03, .01, .03], [Math.PI / 2, 0, 0]], ['hex', INK, [s * .035, .22, .087], [.013, .01, .013], [Math.PI / 2, 0, 0]]]),
      cone('cone4', '#e8963a', [0, .19, .09], .015, .035, Math.PI)];
    case 'otter': return [
      ['ico', c, [0, .13, 0], [.08, .13, .075]], ['ico', CREAM, [0, .13, .04], [.05, .1, .045]], ['ico', c, [0, .29, .01], [.065, .055, .06]],
      ['ico', CREAM, [0, .275, .055], [.035, .025, .025]], ...pair(s => [['dodec', dk, [s * .05, .32, 0], [.015, .015, .015]]]),
      cone('cone5', dk, [0, .05, -.1], .025, .14, -1.87), ['ico', INK, [0, .28, .08], [.012, .01, .01]], ...eyes(.3, .06, .028)];
    case 'fox': return [
      ['ico', c, [0, .11, 0], [.085, .1, .08]], ['ico', WHITE, [0, .12, .045], [.05, .06, .04]], ['ico', c, [0, .24, .01], [.07, .06, .065]],
      cone('cone4', WHITE, [0, .225, .08], .03, .06, Math.PI / 2), ['ico', INK, [0, .225, .113], [.012, .012, .012]],
      ...pair(s => [['cone4', dk, [s * .04, .31, 0], [.03, .07, .02], [0, 0, -s * .2]]]),
      cone('cone5', c, [0, .12, -.12], .045, .16, -1.05), ['ico', WHITE, [0, .16, -.19], [.025, .025, .025]], ...eyes(.255, .06)];
    case 'hedgehog': {
      const spikes: Part[] = [];
      for (let i = 0; i < 14; i++) { // spikes over the back half, pointing out from the body
        const t = i * 2.4, u = (.2 + (i % 5) / 5 * .75) * 1.6;
        const d = new THREE.Vector3(Math.cos(t) * Math.sin(u), Math.cos(u) * .9 + .1, -Math.abs(Math.sin(t)) * Math.sin(u) - .25).normalize();
        const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d));
        spikes.push(['cone4', dk, [d.x * .1, .11 + d.y * .09, -.01 + d.z * .1], [.022, .07, .022], [e.x, e.y, e.z]]);
      }
      return [['dodec', c, [0, .11, -.01], [.11, .095, .11]], ...spikes, ['ico', CREAM, [0, .1, .07], [.06, .055, .05]],
        cone('cone4', CREAM, [0, .095, .12], .02, .04, Math.PI / 2), ['ico', INK, [0, .095, .14], [.012, .012, .012]], ...eyes(.125, .105, .025)];
    }
    case 'frog': return [
      ['ico', c, [0, .07, 0], [.11, .07, .1]], ['ico', lt, [0, .06, .04], [.08, .04, .06]],
      ...pair(s => [['ico', c, [s * .045, .14, .03], [.035, .035, .035]], ['ico', WHITE, [s * .045, .155, .05], [.022, .022, .018]],
        ['oct', INK, [s * .045, .158, .066], [.011, .011, .008]], ['ico', dk, [s * .09, .04, -.03], [.04, .03, .06]]])];
    case 'mole': return [
      ['dodec', c, [0, .1, 0], [.1, .1, .095]], cone('cone5', lt, [0, .1, .1], .03, .07, Math.PI / 2), ['ico', '#f29bb8', [0, .1, .14], [.016, .016, .016]],
      ...pair(s => [['ico', CREAM, [s * .07, .05, .07], [.035, .015, .03]]]), ...eyes(.15, .08, .035)];
  }
}

const cache = new Map<Faction, { obj: THREE.Group; w: number }>();
function proto(f: Faction) {
  let p = cache.get(f);
  if (!p) {
    const obj = new THREE.Group(), body = new THREE.Group(); // the board animates obj's scale, so the size goes on body
    body.scale.setScalar(SIZE); obj.add(body);
    const add = ([g, col, pos, sc, rot]: Part, lift: number) => {
      const m = new THREE.Mesh(G[g], mat(col)); m.position.set(pos[0], pos[1] + lift, pos[2]); m.scale.set(sc[0], sc[1], sc[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      m.castShadow = m.receiveShadow = true; body.add(m);
    };
    add(['hex', shade(E.FACTIONS[f].color, -.5), [0, BASE_H / 2, 0], [.115, BASE_H, .115]], 0);
    for (const q of parts(f)) add(q, BASE_H);
    cache.set(f, p = { obj, w: new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3()).x });
  }
  return p;
}
/** A low-poly warrior for faction f (shares geometry and materials with every other one). */
export const lowPolyPiece = (f: Faction) => proto(f).obj.clone();
/** Its width on the board, for spacing pieces in a row. */
export const lowPolyWidth = (f: Faction) => proto(f).w;
