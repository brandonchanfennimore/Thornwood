// The How to Play guide as a physical book. It falls onto the table, the cover swings open, and every page bends
// as it turns: the turning leaf is cut into thin vertical strips, each hinged on the one before it, so the sheet
// curls like paper. Drag a page (or click it) to turn it; arrow keys and the buttons below work too.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, animate, motion } from 'motion/react';
import './book.css';

export const PAGE_W = 440, PAGE_H = 600;
const STRIPS = 22, SW = PAGE_W / STRIPS;

export interface Leaf { front: ReactNode; back: ReactNode; rigid?: boolean }
interface Turn { k: number; p: number; dir: 1 | -1 }

// How far (0–180°) each strip of a turning leaf has rotated. The free edge leads the spine, which bends the sheet.
function angles(p: number, dir: 1 | -1, rigid?: boolean) {
  const bend = rigid ? 0 : 0.42 * Math.sin(Math.PI * p);
  return Array.from({ length: STRIPS }, (_, i) => 180 * Math.min(1, Math.max(0, p + dir * bend * ((i + 1) / STRIPS) ** 1.3)));
}

function TurningLeaf({ leaf, t }: { leaf: Leaf; t: Turn }) {
  const a = angles(t.p, t.dir, leaf.rigid);
  // Nest the strips so each one hangs off the previous strip's far edge.
  let node: ReactNode = null;
  for (let i = STRIPS - 1; i >= 0; i--) {
    const turn = a[i] - (i ? a[i - 1] : 0), lit = Math.sin((a[i] * Math.PI) / 180);
    node = (
      <div className="bk-strip" style={{ transform: `translateX(${i ? SW : 0}px) rotateY(${-turn}deg)` }}>
        <div className="bk-face">
          <div className="bk-slice" style={{ left: -i * SW }}>{leaf.front}</div>
          <div className="bk-shade" style={{ opacity: 0.5 * lit ** 1.6 }} />
        </div>
        <div className="bk-face bk-rear">
          <div className="bk-slice" style={{ left: -(STRIPS - 1 - i) * SW }}>{leaf.back}</div>
          <div className="bk-shade" style={{ opacity: 0.35 * lit ** 1.6 }} />
        </div>
        {node}
      </div>
    );
  }
  return <div className="bk-turning">{node}</div>;
}

// Page content that shrinks itself (down to 70%) until it fits the page, so nothing is ever cut off.
export function Fit({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = box.current!, inner = el.firstElementChild as HTMLElement;
    const fit = () => { let z = 1; inner.style.zoom = '1'; while (el.scrollHeight > el.clientHeight + 1 && z > 0.7) { z -= 0.03; inner.style.zoom = String(z); } };
    fit(); document.fonts.ready.then(fit);
    for (const img of inner.querySelectorAll('img')) if (!img.complete) img.addEventListener('load', fit, { once: true });
  });
  return <div className="bk-flow" ref={box}><div className="bk-flow-in">{children}</div></div>;
}

// The slam: a fast fall that hits the table at HIT seconds, a small bounce, a screen shake and a puff of dust.
const SLAM = { duration: 0.8, times: [0, 0.5, 0.7, 1], ease: ['easeIn', 'easeOut', 'easeIn'] as ('easeIn' | 'easeOut')[] };
const HIT = SLAM.duration * SLAM.times[1];
const SHAKE = [0.5, 0.56, 0.63, 0.7, 0.78, 0.88, 1];
const DUST = [{ x: 0, dx: -200 }, { x: 12, dx: -130 }, { x: 30, dx: -60 }, { x: 50, dx: 0 }, { x: 70, dx: 60 }, { x: 88, dx: 130 }, { x: 100, dx: 200 }];
// Fit the book (plus its ribbons) on screen. Single-page mode shows only the right-hand page.
const fitScale = (single: boolean) => Math.min((innerWidth * 0.94) / (single ? PAGE_W + 110 : PAGE_W * 2 + 110), (innerHeight * 0.72) / PAGE_H, 1.4);
const RIBBONS = ['#9b2f2f', '#2f6a8f', '#b7862b', '#4f7a3a', '#6d4a8c', '#a5552a', '#2f7a6e', '#7a3550'];
export interface Mark { label: string; at: number }

export function Book({ open, leaves, marks = [], single = false, onClose }: { open: boolean; leaves: Leaf[]; marks?: Mark[]; single?: boolean; onClose(): void }) {
  const [at, setAt] = useState(0); // leaves turned so far
  const [turn, setTurn] = useState<Turn | null>(null);
  const [scale, setScale] = useState(() => fitScale(single));
  const anim = useRef<ReturnType<typeof animate> | null>(null), busy = useRef(false);
  const n = leaves.length;

  useEffect(() => { const r = () => setScale(fitScale(single)); r(); addEventListener('resize', r); return () => removeEventListener('resize', r); }, [single]);
  useEffect(() => { if (open) { setAt(0); setTurn(null); } }, [open]);

  // Run a turn to finished (1) or back (0), then settle the stacks.
  const finish = (t: Turn, to: number) => {
    anim.current?.stop();
    busy.current = true;
    anim.current = animate(t.p, to, {
      duration: 0.85 * Math.abs(to - t.p) + 0.15, ease: [0.45, 0.05, 0.25, 1],
      onUpdate: p => setTurn({ ...t, p }),
      onComplete: () => { busy.current = false; setTurn(null); setAt(to === 1 ? t.k + 1 : t.k); },
    });
  };
  const flip = (dir: 1 | -1) => {
    if (busy.current) return;
    if (dir === 1 && at < n) finish({ k: at, p: 0, dir: 1 }, 1);
    if (dir === -1 && at > 0) finish({ k: at - 1, p: 1, dir: -1 }, 0);
  };
  // Ribbon jump: skip straight to the leaf before the target and turn just that one.
  const jump = (to: number) => {
    if (busy.current || to === at) return;
    if (to > at) { setAt(to - 1); finish({ k: to - 1, p: 0, dir: 1 }, 1); }
    else { setAt(to + 1); finish({ k: to, p: 1, dir: -1 }, 0); }
  };

  // Drag a page: progress follows the pointer across the spread; let go past halfway (or flick) and it turns.
  const grab = (dir: 1 | -1) => (e: React.PointerEvent) => {
    if (busy.current || (dir === 1 ? at >= n : at <= 0)) return;
    const k = dir === 1 ? at : at - 1, x0 = e.clientX, span = PAGE_W * (single ? 1.4 : 2) * scale;
    let last = { x: x0, t: performance.now() }, v = 0, moved = false, t: Turn = { k, p: dir === 1 ? 0 : 1, dir };
    const move = (m: PointerEvent) => {
      const dx = m.clientX - x0;
      if (Math.abs(dx) > 5) moved = true;
      if (!moved) return;
      const now = performance.now();
      v = (m.clientX - last.x) / Math.max(1, now - last.t); last = { x: m.clientX, t: now };
      t = { k, dir, p: Math.min(1, Math.max(0, dir === 1 ? -dx / span : 1 - dx / span)) };
      setTurn(t);
    };
    const up = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up);
      if (!moved) return finish(t, dir === 1 ? 1 : 0);
      const fling = -v * dir; // px/ms in the turning direction
      const done = fling > 0.4 || (fling > -0.4 && (dir === 1 ? t.p > 0.45 : t.p < 0.55));
      finish(t, dir === 1 ? (done ? 1 : 0) : (done ? 0 : 1));
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  };

  const live = useRef({ flip, at, turn, open });
  live.current = { flip, at, turn, open };
  const landed = () => setTimeout(() => { const l = live.current; if (l.open && l.at === 0 && !l.turn) l.flip(1); }, 150);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === 'ArrowRight') flip(1); if (e.key === 'ArrowLeft') flip(-1); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  // What lies flat on each side right now (under the turning leaf, if any).
  const k = turn ? turn.k : null;
  const left = k !== null ? k - 1 : at - 1, right = k !== null ? k + 1 : at;
  // A closed book sits centred on its cover; an open one is centred on the spine.
  const openFront = turn?.k === 0 ? turn.p : at === 0 ? 0 : 1, openBack = turn?.k === n - 1 ? 1 - turn.p : at === n ? 0 : 1;
  const shift = single ? -PAGE_W / 2 : (PAGE_W / 2) * ((1 - openBack) - (1 - openFront));
  const here = marks.filter(m => m.at <= at).pop();
  const cast = turn ? 0.55 * Math.sin(Math.PI * turn.p) : 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="bk-back" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { delay: 0.25 } }} onClick={onClose}>
          <motion.div className="bk-stage" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="How to play"
            animate={{ x: [0, 0, -14, 11, -7, 4, -2, 0], y: [0, 0, 9, -6, 4, -2, 1, 0] }} transition={{ duration: SLAM.duration, times: [0, ...SHAKE] }}>
            <div className="bk-fit" style={{ width: PAGE_W * 2 * scale, height: PAGE_H * scale, margin: single ? `0 ${-PAGE_W / 2 * scale}px` : undefined }}><div className="bk-scale" style={{ transform: `scale(${scale})` }}>
              <motion.div className="bk-book" style={{ width: PAGE_W * 2, height: PAGE_H }}
                initial={{ y: -1300, rotateX: 72, rotateZ: -14, scale: 1.4 }}
                animate={{ y: [-1300, 0, -16, 0], rotateX: [72, 16, 19.5, 16], rotateZ: [-14, -1.2, -1.2, -1.2], scale: [1.4, 1, 1.012, 1], transition: SLAM }}
                exit={{ y: 1000, rotateX: 40, rotateZ: 10, transition: { duration: 0.45, ease: 'easeIn' } }}
                onAnimationComplete={landed}>
                <div className="bk-dust">{DUST.map((d, i) => (
                  <motion.span key={i} style={{ left: `${d.x}%` }} initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 0, 0.9, 0], scale: [0.3, 0.3, 1.2, 2.2], x: [0, 0, d.dx * 0.5, d.dx], y: [0, 0, -14, -34] }}
                    transition={{ duration: SLAM.duration + 0.5, times: [0, (HIT + 0.07) / (SLAM.duration + 0.5), (HIT + 0.2) / (SLAM.duration + 0.5), 1], ease: 'easeOut' }} />
                ))}</div>
                <div className="bk-spread" style={{ transform: `translateX(${shift}px)` }}>
                  <div className="bk-drop" style={{ left: openFront < 1 || single ? PAGE_W : 0, right: openBack < 1 ? PAGE_W : 0 }} />
                  {left >= 0 && !single && <div className="bk-page bk-left" style={{ '--stack': Math.min(6, left + 1) } as React.CSSProperties} onPointerDown={grab(-1)}>
                    {leaves[left].back}<div className="bk-cast" style={{ opacity: cast }} />
                  </div>}
                  {right < n && <div className="bk-page bk-right" style={{ '--stack': Math.min(6, n - right) } as React.CSSProperties} onPointerDown={grab(1)}>
                    {leaves[right].front}<div className="bk-cast" style={{ opacity: cast }} />
                  </div>}
                  {turn && <TurningLeaf leaf={leaves[turn.k]} t={turn} />}
                  {at > 0 && at < n && marks.map((m, i) => (
                    <button key={m.label} className={`bk-rib${m === here ? ' on' : ''}`} style={{ top: 36 + i * 64, '--rc': RIBBONS[i % RIBBONS.length] } as React.CSSProperties}
                      onClick={() => jump(m.at)} aria-label={`Jump to ${m.label}`}>{m.label}</button>
                  ))}
                </div>
              </motion.div>
            </div></div>
            <div className="bk-nav">
              <button disabled={at === 0 || !!turn} onClick={() => flip(-1)} aria-label="Previous page">◀</button>
              <span>{at === 0 ? 'Cover' : at === n ? 'The end' : single ? `Page ${at}` : at === 1 ? 'Page 1' : `Pages ${at * 2 - 2}–${at * 2 - 1}`}</span>
              <button disabled={at === n || !!turn} onClick={() => flip(1)} aria-label="Next page">▶</button>
              <button className="ghost" onClick={onClose}>Close</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
