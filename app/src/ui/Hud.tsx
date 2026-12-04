// Player stats floating along the top of the map.
import { E, MAP, type Player, type State } from '../game/engine';
import { useGame, type PieceStyle } from '../game/store';
import { Emblem } from './Emblem';
import { ResIcon } from './Res';
import { Speed } from './Overlays';
import { LookSwitch } from './LookSwitch';
import { Logo } from './Logo';

function resources(st: State, p: Player): React.ReactNode[] {
  const B = (n: string) => <><svg width={13} height={13} aria-hidden="true"><use href={`#b-${p.faction}`} width="100%" height="100%" /></svg>{n}</>;
  const f = p.faction, nb = E.buildingsOnMap(st, f), mx = E.FACTIONS[f].maxB;
  switch (f) {
    case 'badger': return [<><ResIcon id="stone" size={14} />{p.stone}</>, B(`${nb}/${mx}`)];
    case 'otter': return [<><ResIcon id="coin" size={14} />{p.coins}</>, B(`${nb}/${mx}`)];
    case 'rabbit': case 'fox': return [`rules ${E.ruledCount(st, f)}`];
    case 'frog': return [B(`${nb}/${mx}`), `chain ${E.chorus(st, f)}`];
    case 'owl': return [B(`${nb}/${mx}`)];
    case 'hedgehog': return [B(`${nb}/${mx}`)];
    case 'mole': return [B(`${nb}/${mx}`)];
  }
}

export function Hud() {
  const game = useGame(s => s.game)!, quit = useGame(s => s.quit), setGuide = useGame(s => s.setGuide), mode = useGame(s => s.mode);
  const look = useGame(s => s.look), look3d = look === '3d', cardSize = useGame(s => s.cardSize), setCardSize = useGame(s => s.setCardSize), light = useGame(s => s.light), setLight = useGame(s => s.setLight), pieceStyle = useGame(s => s.pieceStyle), setPieceStyle = useGame(s => s.setPieceStyle), cel = useGame(s => s.cel), setCel = useGame(s => s.setCel), co = useGame(s => s.celOpts), setCo = useGame(s => s.setCelOpts), ps2 = useGame(s => s.ps2), setPs2 = useGame(s => s.setPs2);
  return (
    <div className="hud">
      <button className="brand" onClick={() => { if (confirm('Leave this game?')) quit(); }} title="Leave game"><Logo /></button>
      <div className={`chips${game.players.length > 5 ? ' many' : ''}`}>
        {game.players.map((p, i) => {
          const tot = E.FACTIONS[p.faction].critters, cur = i === game.current && game.phase !== 'over';
          return (
            <div key={p.faction} className={`chip${cur ? ' cur' : ''}`} title={`${p.name}: ${E.FACTIONS[p.faction].name}`} style={{ '--pc': E.FACTIONS[p.faction].color } as React.CSSProperties}>
              <Emblem f={p.faction} size={38} />
              <div className="chip-main">
                <div className="chip-name">{p.name}</div>
                <div className="chip-stats">
                  <span>{tot - E.supply(game, p.faction)}/{tot} warriors</span>
                  {resources(game, p).map((r, k) => <span key={k}>{r}</span>)}
                  <span>{p.hand.length} cards</span>
                </div>
              </div>
              <div className="chip-vp">{p.renown}<small>/{E.WIN}</small></div>
              <i className="chip-bar" style={{ width: `${Math.min(100, (p.renown / E.WIN) * 100)}%` }} />
            </div>
          );
        })}
      </div>
      <div className="hud-r">
        <div className="season" title={`${MAP.name}: ${MAP.ruleText}`}>Round {game.round}<small>{E.season(game)} season</small><small className="map-name">{MAP.name}</small></div>
        <button className="help" aria-label="Settings" title="Settings" popoverTarget="settings">⚙</button>
        <div id="settings" popover="auto" className="popup settings">
          {mode === 'solo' && <><h3>AI speed</h3><Speed /></>}
          <h3>Style</h3><LookSwitch />
          {look !== 'simple' && <><h3>Card size</h3><div className="seg" role="radiogroup" aria-label="Card size">
            {(['compact', 'big'] as const).map(x => <button key={x} role="radio" aria-checked={cardSize === x} className={cardSize === x ? 'on' : ''} onClick={() => setCardSize(x)}>{x === 'big' ? 'Big' : 'Compact'}</button>)}
          </div></>}
          <label className="check"><input type="checkbox" checked={ps2} onChange={e => setPs2(e.target.checked)} /> Retro filter (old console look)</label>
          {look3d && <details className="sub">
            <summary>Cel shading{cel ? '' : ' (off)'}</summary>
            <label className="check"><input type="checkbox" checked={cel} onChange={e => setCel(e.target.checked)} /> On for pieces, buildings and flags</label>
            <label className="row">Outline <select className="look" value={co.line} disabled={!cel} onChange={e => setCo({ line: e.target.value as 'black' | 'white' })}>
              <option value="black">Black</option><option value="white">White</option>
            </select></label>
            <label className="row">Thickness <select className="look" value={co.width} disabled={!cel} onChange={e => setCo({ width: +e.target.value })}>
              <option value={0}>None</option><option value={1.5}>Thin</option><option value={3}>Medium</option><option value={5}>Thick</option><option value={8}>Heavy</option>
            </select></label>
            <label className="row">Shading <select className="look" value={co.bands} disabled={!cel} onChange={e => setCo({ bands: +e.target.value })}>
              <option value={2}>2 tones</option><option value={3}>3 tones</option><option value={4}>4 tones</option><option value={6}>Soft (6 tones)</option>
            </select></label>
          </details>}
          {look3d && <label className="check"><input type="checkbox" checked={light} onChange={e => setLight(e.target.checked)} /> Realistic lighting (dawn, day, dusk)</label>}
          {look3d && <label className="check">Warriors <select className="look" value={pieceStyle} onChange={e => setPieceStyle(e.target.value as PieceStyle)}>
            <option value="wood">Wooden</option><option value="lowwood">Wooden, low-poly</option><option value="animals">Low-poly animals</option>
          </select></label>}
        </div>
        <button className="help" aria-label="How to play" title="How to play" onClick={() => setGuide(true)}>?</button>
      </div>
    </div>
  );
}
