// Your cards, held in a fan along the bottom edge. Tap a card to raise it and see what you can do with it.
// Artistic and 3D draw each card as a hand-drawn face (CardFace) at a fixed 250x350 and scale it to the chosen size;
// Simple keeps the plain flat card.
import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { E, R, type Action, type Card } from '../game/engine';
import { isMyTurn, myActions, useGame } from '../game/store';
import { CARD_FLAVOR, CARD_KIND, CARD_TEXT } from '../game/text';

const BG: Record<Card['terrain'], string> = { meadow: 'linear-gradient(160deg,#f3df8e,#d9b94e)', marsh: 'linear-gradient(160deg,#b4e0d0,#6fae9c)', grove: 'linear-gradient(160deg,#c3e0a0,#77a957)', moon: 'linear-gradient(160deg,#b9b4ec,#6c66b8)' };
const btnText = (a: Action) => a.type === 'discard' ? 'Discard' : a.type === 'quarry' ? 'Quarry: +1 stone' : a.type === 'trade' ? 'Sell: +1 coin' : a.target || (a.region === undefined && a.label?.includes(': ')) ? cap(a.label!.split(': ')[1]) : a.region !== undefined ? `Play in ${R[a.region].name}` : 'Play';
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const terrainName = (t: Card['terrain']) => t === 'moon' ? 'wild' : t;

export function Hand() {
  const game = useGame(s => s.game)!, me = useGame(s => s.me), act = useGame(s => s.act);
  const drawn = useGame(s => s.look !== 'simple'), big = useGame(s => s.cardSize === 'big');
  const [up, setUp] = useState<number | null>(null);
  const hand = game.players.find(p => p.faction === me)?.hand || [];
  const acts = myActions(game, me), mine = isMyTurn(game, me);
  const n = hand.length, spread = Math.min(5, 24 / Math.max(1, n));
  // Keep the fan between the feed (left) and the turn panel (right), about 330px each on wide screens.
  const cardW = drawn ? 250 * (big ? .76 : .56) : 132, room = innerWidth > 900 ? innerWidth - 660 : innerWidth - 20;
  const gap = Math.max(24, Math.min(drawn && big ? 130 : 96, (room - cardW) / Math.max(1, n - 1)));
  return (
    <div className={`hand${drawn ? ' drawn' : ''}${big ? ' big' : ''}`}>
      {drawn && <FaceDefs />}
      {game.phase === 'discard' && mine && <div className="hand-note">Too many cards: discard down to {E.handLimit(me!)}.</div>}
      <AnimatePresence>
        {hand.map((c, i) => {
          const ca = acts.filter(a => a.card === c.id), lifted = up === c.id, mid = (n - 1) / 2;
          return (
            <motion.div key={c.id} className={`card${drawn ? ' hd' : ''}${mine && !ca.length ? ' dim' : ''}${lifted ? ' up' : ''}`} tabIndex={0} style={{ '--bg': BG[c.terrain] } as React.CSSProperties}
              initial={{ y: 200, opacity: 0 }} exit={{ y: 200, opacity: 0 }}
              animate={{ rotate: lifted ? 0 : (i - mid) * spread, y: lifted ? -110 : Math.abs(i - mid) * 6, x: lifted ? 0 : (i - mid) * gap, opacity: 1, zIndex: lifted ? 50 : i }}
              whileHover={lifted ? undefined : { y: -36 }}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              onClick={() => setUp(lifted ? null : c.id)} onKeyDown={e => { if (e.key === 'Enter') setUp(lifted ? null : c.id); }}>
              {drawn ? <div className="cf-box"><CardFace c={c} /></div> : <>
                <div className="card-art">
                  <svg className="gem"><use href={`#t-${c.terrain}`} width="100%" height="100%" /></svg>
                  <svg className="cart"><use href={`#c-${c.type}`} width="100%" height="100%" /></svg>
                </div>
                <div className="card-name">{E.CARD_TYPES[c.type].name}</div>
                <div className="card-text"><b>{c.terrain === 'moon' ? 'Wild' : cap(c.terrain)}</b> · {CARD_TEXT[c.type]}</div>
              </>}
              {lifted && ca.length > 0 && (
                <div className="card-btns">
                  {ca.map((a, k) => <button key={k} className={a.type === 'card' || a.type === 'discard' ? 'primary' : ''} onClick={e => { e.stopPropagation(); setUp(null); act(a); }}>{btnText(a)}</button>)}
                </div>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

// Spufont is wide, so long names and rules shrink to fit their fixed boxes on the 250x350 face.
const nameSize = (t: string) => Math.min(27, 186 / (t.length * 0.72));
const ruleSize = (t: string) => Math.max(10.5, Math.min(15, 15 * Math.sqrt(80 / t.length)));

function CardFace({ c }: { c: Card }) {
  const name = E.CARD_TYPES[c.type].name, rule = CARD_TEXT[c.type], kind = CARD_KIND[c.type], ter = terrainName(c.terrain);
  return (
    <div className={`cface ${c.terrain}`}>
      <div className="cf-shadow" /><div className="cf-frame" />
      <div className="cf-art"><div className="cf-fill" /><svg className="cf-icon"><use href={`#c-${c.type}`} width="100%" height="100%" /></svg></div>
      <div className={`cf-kind ${kind}`}>{kind}</div>
      <div className="cf-seal">
        <svg viewBox="0 0 50 50"><circle cx="25" cy="25" r="22" fill="#f6e8c8" filter="url(#cf-crayon)" /><circle cx="25" cy="25" r="22" fill="none" stroke="#3b2418" strokeWidth="2.8" filter="url(#cf-rough2)" /><circle cx="25" cy="25" r="18" fill="none" stroke="rgba(59,36,24,.45)" strokeWidth="1.2" strokeDasharray="3 3" /></svg>
        <svg className="cf-gem"><use href={`#t-${c.terrain}`} width="100%" height="100%" /></svg>
      </div>
      <div className="cf-ribbon">
        <svg viewBox="0 0 246 46" preserveAspectRatio="none">
          <path d="M2 10 L26 10 L26 40 L2 40 L12 25 Z M244 10 L220 10 L220 40 L244 40 L234 25 Z" fill="#5a2e1a" stroke="#3b2418" strokeWidth="2.5" filter="url(#cf-rough2)" />
          <path d="M20 3 Q123 -3 226 3 L226 37 Q123 31 20 37 Z" fill="#8a4a2a" filter="url(#cf-crayon)" />
          <path d="M20 3 Q123 -3 226 3 L226 37 Q123 31 20 37 Z" fill="none" stroke="#3b2418" strokeWidth="2.8" strokeLinejoin="round" filter="url(#cf-rough2)" />
          <path d="M30 8 Q123 3 216 8 M30 32 Q123 27 216 32" fill="none" stroke="rgba(255,230,190,.35)" strokeWidth="1.2" strokeDasharray="5 4" />
        </svg>
        <span style={{ fontSize: nameSize(name) }}>{name}</span>
      </div>
      <div className="cf-terrain"><Sprig />{ter}<Sprig /></div>
      <div className="cf-rules" style={{ fontSize: ruleSize(rule) }}>{rule}</div>
      <div className="cf-foot">
        <svg className="cf-squig" viewBox="0 0 194 8" preserveAspectRatio="none"><path d="M2 4 q8 -5 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0" fill="none" stroke="rgba(59,36,24,.45)" strokeWidth="1.6" strokeLinecap="round" /></svg>
        <div className="cf-flavor">{CARD_FLAVOR[c.type]}</div>
      </div>
    </div>
  );
}

const Sprig = () => <svg viewBox="0 0 20 12"><path d="M1 6 Q10 1 19 6 M6 5 q1-4 4-4 M12 4 q2 4 5 3" fill="none" stroke="var(--t)" strokeWidth="1.8" strokeLinecap="round" /></svg>;

// Wobble (ink lines) and crayon (grainy fill) filters shared by every card face.
function FaceDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <filter id="cf-rough1"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves={2} seed={4} /><feDisplacementMap in="SourceGraphic" scale={4} /></filter>
      <filter id="cf-rough2"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves={2} seed={9} /><feDisplacementMap in="SourceGraphic" scale={5} /></filter>
      <filter id="cf-crayon"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves={1} seed={2} result="n" /><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.45" result="m" /><feComposite in="SourceGraphic" in2="m" operator="in" result="g" /><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves={2} seed={7} result="w" /><feDisplacementMap in="g" in2="w" scale={4} /></filter>
    </svg>
  );
}
