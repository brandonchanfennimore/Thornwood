// Pick a map: four seasonal maps for 2–4 players, five big ones for 5–8 (one per season plus the Great Wood), or Random. Each card shows the season's colors and the map's special rule.
import { E, seatRange, type MapKey } from '../game/engine';
import { boardBg } from '../game/board';
import type { MapChoice } from '../game/store';

const SEASON: Record<MapKey, string> = { autumn: 'Autumn', spring: 'Spring', summer: 'Summer', winter: 'Winter', bigautumn: 'Autumn · 5–8', bigspring: 'Spring · 5–8', bigsummer: 'Summer · 5–8', bigwinter: 'Winter · 5–8', great: 'All seasons · 5–8' };
// the Great Wood's swatch shows its four corner seasons (a conic gradient runs top-right, bottom-right, bottom-left, top-left)
const swatch = (k: MapKey) => { const c = E.MAPS[k].corners; return c ? `conic-gradient(${[c[1], c[2], c[3], c[0]].map((s, i) => `${boardBg(s)} ${i * 90}deg ${(i + 1) * 90}deg`).join(', ')})` : boardBg(k); };
// players: show only the maps made for that many (solo setup); the online lobby leaves it out and shows every map.
export function MapPicker({ value, onChange, disabled, players }: { value: MapChoice; onChange(k: MapChoice): void; disabled?: boolean; players?: number }) {
  const keys = E.MAP_KEYS.filter(k => { if (!players) return true; const [lo, hi] = seatRange(k); return players >= lo && players <= hi; });
  const card = (k: MapChoice, swatch: React.ReactNode, name: string, text: string) => (
    <button key={k} role="radio" aria-checked={value === k} disabled={disabled && value !== k} className={`map-card${value === k ? ' on' : ''}`} onClick={() => onChange(k)}>
      {swatch}<b>{name}</b><small>{text}</small>
    </button>
  );
  return (
    <div className="map-grid with-random" role="radiogroup" aria-label="Map" style={{ '--cols': keys.length + 1 } as React.CSSProperties}>
      {card('random', <span className="map-swatch random" style={{ background: `linear-gradient(90deg, ${keys.map((k, i, a) => `${boardBg(k)} ${i * 100 / a.length}% ${(i + 1) * 100 / a.length}%`).join(', ')})` }}><span className="map-season">?</span></span>, 'Random map', 'A map that fits your player count, picked when the game starts.')}
      {keys.map(k => card(k, <span className="map-swatch" style={{ background: swatch(k) }}><span className="map-season">{SEASON[k]}</span></span>, E.MAPS[k].name, E.MAPS[k].ruleText))}
    </div>
  );
}
