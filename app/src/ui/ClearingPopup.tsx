// Floating text beside the selected clearing: what is here on the left, what you can do on the right. No panel, so
// the clearings around it stay visible. Both halves follow the clearing while the map pans or zooms.
import { useLayoutEffect, type ReactNode } from 'react';
import { autoUpdate, offset, shift, useFloating, FloatingPortal, type VirtualElement } from '@floating-ui/react';
import { motion } from 'motion/react';
import { E, MAP, R, type Action } from '../game/engine';
import { myActions, useGame } from '../game/store';
import { BUILD_NAME, short } from '../game/text';
import { Emblem } from './Emblem';

function Side({ anchor, side, children }: { anchor: Element | VirtualElement | null; side: 'left' | 'right'; children: ReactNode }) {
  const { refs, floatingStyles } = useFloating({
    placement: side, middleware: [offset(10), shift({ padding: 12 })],
    whileElementsMounted: (ref, fl, upd) => autoUpdate(ref, fl, upd, { animationFrame: true }),
  });
  // The anchor is the clearing's circle on the 2D map, or a point projected from the 3D table.
  useLayoutEffect(() => { refs.setPositionReference(anchor); }, [anchor, refs]);
  return (
    <div ref={refs.setFloating} style={{ ...floatingStyles, zIndex: 40, pointerEvents: 'none' }} onPointerDown={e => e.stopPropagation()}>
      <motion.div className={`cpop cpop-${side}`} initial={{ opacity: 0, x: side === 'left' ? 8 : -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.15 }}>{children}</motion.div>
    </div>
  );
}

export function ClearingPopup({ r, anchor }: { r: number; anchor: Element | VirtualElement | null }) {
  const game = useGame(s => s.game)!, me = useGame(s => s.me), act = useGame(s => s.act), select = useGame(s => s.select);
  const moveCount = useGame(s => s.moveCount), setMoveCount = useGame(s => s.setMoveCount);
  const c = R[r], rl = E.ruler(game, r);
  const here = game.players.filter(p => E.pieces(game, r, p.faction) > 0);
  const acts = myActions(game, me);
  const moves = acts.filter(a => a.type === 'move' && a.from === r);
  const local = acts.filter(a => a.region === r && a.type !== 'card');
  const max = moves[0]?.max || 0;

  const label = (a: Action): [string, string] => {
    switch (a.type) {
      case 'fight': {
        const mine = E.critters(game, r, me!), theirs = E.critters(game, r, a.target!);
        const dice = (f: string, n: number) => (f === 'owl' ? Math.min(4, n * 2) : Math.min(3, n));
        const td = theirs ? dice(a.target!, theirs) + (E.buildingsOf(game, r, a.target!) ? 1 : 0) : 0;
        return [`Attack the ${short(a.target!)}`, theirs ? `You roll ${dice(me!, mine)} dice, they roll ${td}` : 'No defenders: +1 hit for you'];
      }
      case 'build': return [BUILD_NAME[me!] || 'Build', a.label!.replace(/^.*\(/, '').replace(/\)$/, '')];
      case 'burst': return ['Burrow burst', `+3 rabbits · pay a ${c.terrain} card`];
      case 'hire': return ['Hire 2 otters', '2 coins'];
      case 'raid': return [`Raid the ${short(a.target!)}`, a.label!.replace(/^.*: /, '')];
      case 'flood': return ['Flood', 'Wet ground until your next turn'];
      case 'undermine': return [`Undermine the ${short(a.target!)}`, 'Both buildings collapse, +2 victory points'];
      case 'raise': return ['Raise 2 hedgehogs', '1 action'];
      default: return [a.label || a.type, ''];
    }
  };

  return (
    <FloatingPortal>
      <Side anchor={anchor} side="left">
        <div className="cpop-name"><svg width="20" height="20"><use href={`#t-${c.terrain}`} width="100%" height="100%" /></svg>{c.name}</div>
        <div className="cpop-sub">{c.terrain}{MAP.riverside[r] ? ' · on the river' : ''} · {rl ? `ruled by ${short(rl)}` : 'nobody rules'}</div>
        {here.length > 0 && (
          <div className="cpop-here">
            {here.map(p => (
              <span key={p.faction}><Emblem f={p.faction} size={20} />{E.critters(game, r, p.faction)}{E.buildingsOf(game, r, p.faction) ? ' + 🏠' : ''}</span>
            ))}
          </div>
        )}
        {MAP.blossoms?.includes(r) && <div className="cpop-rule">🌸 Blossom: in meadow season, whoever rules it gains 2 victory points at the end of their turn.</div>}
        {MAP.fair === r && <div className="cpop-rule">🎪 Summer Fair: whoever rules it draws 1 extra card at the end of their turn.</div>}
        {MAP.oak === r && <div className="cpop-rule">🌳 Elder Oak: whoever rules it gains 1 victory point at the end of their turn.</div>}
        {MAP.dens?.includes(r) && <div className="cpop-rule">❄️ Snug den: no battles can happen here.</div>}
      </Side>
      <Side anchor={anchor} side="right">
        {moves.length > 0 && (
          <div className="cpop-move">
            <div className="stepper">
              <b>Move</b>
              <button onClick={() => setMoveCount(Math.max(1, moveCount - 1))} aria-label="Fewer">−</button>
              <output>{Math.min(moveCount, max)}</output>
              <button onClick={() => setMoveCount(Math.min(max, moveCount + 1))} aria-label="More">+</button>
              <small>of {max}</small>
            </div>
            <small>then tap a glowing clearing</small>
          </div>
        )}
        {local.map((a, i) => {
          const [t, sub] = label(a);
          return <button key={i} className="act" onClick={() => act(a)}><b>{t}</b>{sub && <small>{sub}</small>}</button>;
        })}
        {!moves.length && !local.length && <small>{acts.length ? 'Nothing you can do here right now.' : 'Not your turn.'}</small>}
        <button className="link cpop-x" onClick={() => select(null)}>Close</button>
      </Side>
    </FloatingPortal>
  );
}
