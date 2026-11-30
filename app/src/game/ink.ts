// Ink-and-marker art (drawn with Recraft) for the Artistic and 3D looks: item icons and the painted map boards.
// Simple keeps the flat vector art in sprites.svg.
import type { MapKey } from './engine';
import silhouettes from '../assets/pieces/silhouettes.svg?raw';

type Glob = Record<string, string>;
const byName = (g: Glob) => Object.fromEntries(Object.entries(g).map(([k, v]) => [k.split('/').pop()!.replace('.webp', ''), v]));
const icons = byName(import.meta.glob('../assets/ink/icons/*.webp', { eager: true, query: '?url', import: 'default' }));
// One painted board per map (art/recraft/map2/paint_maps.py), shared by the Artistic map and the 3D table.
export const INK_BOARD = byName(import.meta.glob('../assets/ink/board/*.webp', { eager: true, query: '?url', import: 'default' })) as Record<MapKey, string>;

// #ui-rough wobbles the edges of the parchment and wood UI (ui-art.css).
// Critters (a-*) are the faction silhouettes from art/recraft/pieces (silhouettes.py writes assets/pieces/silhouettes.svg).
// Same ids and viewBoxes as sprites.svg. App puts this sheet first, so `<use href="#r-coin">` finds the ink one.
const VB: Record<string, string> = { b: '-14 -14 28 28', t: '-12 -12 24 24', c: '-30 -30 60 60', p: '0 0 32 32', r: '-12 -12 24 24' };
export const INK_SPRITES = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><filter id="ui-rough" x="-4%" y="-8%" width="108%" height="116%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>${Object.entries(icons).map(([id, url]) => {
  const [x, y, w, h] = VB[id[0]].split(' ');
  return `<symbol id="${id}" viewBox="${VB[id[0]]}"><image href="${url}" x="${x}" y="${y}" width="${w}" height="${h}"/></symbol>`;
}).join('')}${silhouettes.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</defs></svg>`;
