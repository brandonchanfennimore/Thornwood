import { useEffect } from 'react';
import sprites from './assets/sprites.svg?raw';
import { INK_SPRITES } from './game/ink';
import { isHost, useGame } from './game/store';
import { Lobby } from './ui/Lobby';
import { Board } from './ui/Board';
import { Hand } from './ui/Hand';
import { Hud } from './ui/Hud';
import { BattleRoll, Banner, Feed, PhaseBar } from './ui/Overlays';
import { Setup } from './ui/Setup';
import { TurnPanel } from './ui/TurnPanel';
import { Guide } from './ui/Guide';

const POSTER = Array.from({ length: 32 }, (_, i) => (i / 31).toFixed(3)).join(' ');

export default function App() {
  const game = useGame(s => s.game), battle = useGame(s => s.battle), aiStep = useGame(s => s.aiStep);
  // AI acts in its Day, and also while it must discard down to its hand limit (shown as Dusk).
  const day = useGame(s => s.turnPhase === 'day' || s.game?.phase === 'discard'), speed = useGame(s => s.speed), guide = useGame(s => s.guideOpen), mode = useGame(s => s.mode), host = useGame(isHost), seated = useGame(s => !!s.me), netError = useGame(s => s.netError), simple = useGame(s => s.look === 'simple');
  // AI players take one action at a time, with a pause so you can follow along (longer after a battle).
  // Online, the host's browser plays the AI. If the host goes quiet, any seated player takes over after 15 seconds.
  useEffect(() => {
    if (!game || game.phase === 'over' || !game.players[game.current].ai) return;
    if (guide || !day || (mode === 'online' && !host && !seated)) return;
    const flying = !!useGame.getState().flight, k = mode === 'solo' ? { slow: 1.7, normal: 1, fast: 0.5 }[speed] : 1;
    const t = setTimeout(aiStep, mode === 'online' && !host ? 15000 : (battle ? 2400 : flying ? 1300 : 750) * k);
    return () => clearTimeout(t);
  }, [game, battle, aiStep, mode, host, seated, guide, day, speed]);
  return (
    <>
      {!simple && <div dangerouslySetInnerHTML={{ __html: INK_SPRITES }} />}
      <div dangerouslySetInnerHTML={{ __html: sprites }} />
      {/* Retro filter for the UI: sample one pixel per 2×2 block, grow it to fill the block, and cut colour to 5 bits per channel */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><filter id="ps2px" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feFlood x="0" y="0" width="1" height="1" /><feComposite width="2" height="2" /><feTile result="a" />
        <feComposite in="SourceGraphic" in2="a" operator="in" result="p" /><feOffset dx="1" result="px" />
        <feMerge result="row"><feMergeNode in="p" /><feMergeNode in="px" /></feMerge><feOffset dy="1" result="py" />
        <feMerge><feMergeNode in="row" /><feMergeNode in="py" /></feMerge>
        <feComponentTransfer>{(['R', 'G', 'B'] as const).map(c => { const F = `feFunc${c}` as const; return <F key={c} type="discrete" tableValues={POSTER} />; })}</feComponentTransfer>
      </filter></svg>
      <Board />
      {game ? <><Hud /><PhaseBar /><Banner /><Feed /><TurnPanel /><Hand /><BattleRoll /></> : mode === 'online' ? <Lobby /> : <Setup />}
      {game && netError && <div className="net-err" role="alert">{netError}</div>}
      <Guide />
    </>
  );
}
