// Pick one of the four seasonal maps, the big Great Wood, or Random. Each card shows the season's colors and the map's special rule.
import { E, type MapKey } from '../game/engine';
import { boardBg } from '../game/board';
import type { MapChoice } from '../game/store';

const SEASON: Record<MapKey, string> = { autumn: 'Autumn', spring: 'Spring', summer: 'Summer', winter: 'Winter', great: '5–8 players' };
export function MapPicker({ value, onChange, disabled }: { value: MapChoice; onChange(k: MapChoice): void; disabled?: boolean }) {
  const card = (k: MapChoice, swatch: React.ReactNode, name: string, text: string) => (
    <button key={k} role="radio" aria-checked={value === k} disabled={disabled && value !== k} className={`map-card${value === k ? ' on' : ''}`} onClick={() => onChange(k)}>
      {swatch}<b>{name}</b><small>{text}</small>
    </button>
  );
  return (
    <div className="map-grid with-random" role="radiogroup" aria-label="Map">
      {card('random', <span className="map-swatch random" style={{ background: `linear-gradient(90deg, ${E.MAP_KEYS.map((k, i, a) => `${boardBg(k)} ${i * 100 / a.length}% ${(i + 1) * 100 / a.length}%`).join(', ')})` }}><span className="map-season">?</span></span>, 'Random map', 'A map that fits your player count, picked when the game starts.')}
      {E.MAP_KEYS.map(k => card(k, <span className="map-swatch" style={{ background: boardBg(k) }}><span className="map-season">{SEASON[k]}</span></span>, E.MAPS[k].name, E.MAPS[k].ruleText))}
    </div>
  );
}
