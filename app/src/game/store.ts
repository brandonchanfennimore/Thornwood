// One store for the whole game: the engine state, who you are, what's selected on the map, the move feed,
// and, when playing online, the Firestore room the state lives in.
import { create } from 'zustand';
import { AI, E, R, seatRange, selectMap, type Action, type Battle, type Faction, type Level, type MapKey, type State } from './engine';
import { AI_NAMES, describe } from './text';
import { tokenLayout } from './board';
import type { Room, Seat } from '../net/rooms';
// Firebase is only downloaded once someone plays online.
const net = () => import('../net/rooms');

export interface FeedItem { id: number; f: Faction | null; text: string }
// Critters in the air during a move: where each one starts and lands, plus the token keys to hide until they land.
export interface Flight { id: number; f: Faction; ms: number; paths: { sx: number; sy: number; dx: number; dy: number }[]; leaving: Set<string>; landing: Set<string> }
export const FLIGHT_MS = 850, FLIGHT_STAGGER = 70;
// In 3D, battle dice tumble for this long before the battle popup shows.
export const DICE_MS = 2000;
function makeFlight(prev: State, next: State, f: Faction, from: number, to: number, n: number, ms: number): Flight {
  const a = tokenLayout(prev, from).filter(t => t.f === f), b = tokenLayout(next, to).filter(t => t.f === f);
  const before = new Set(tokenLayout(prev, to).filter(t => t.f === f).map(t => t.key));
  const after = new Set(tokenLayout(next, from).map(t => t.key));
  const land = b.filter(t => !before.has(t.key)).slice(-n), lift = a.filter(t => !after.has(t.key)).slice(-n);
  const k = Math.max(1, Math.min(n, Math.max(land.length, lift.length)));
  const pick = <T,>(arr: T[], i: number, fb: T) => arr[i] ?? arr[arr.length - 1] ?? fb;
  const src = { x: R[from].x, y: R[from].y, key: '' }, dst = { x: R[to].x, y: R[to].y, key: '' };
  const paths = Array.from({ length: k }, (_, i) => { const s0 = pick(lift, i, src), d0 = pick(land, i, dst); return { sx: s0.x, sy: s0.y, dx: d0.x, dy: d0.y }; });
  return { id: nextId++, f, ms, paths, leaving: new Set(lift.map(t => t.key)), landing: new Set(land.map(t => t.key)) };
}
type Last = Room['last'];
const NOTABLE = /gain \d+ victory points?|breed|gather|take wing|collect \d+|toll|ambush|win|run out|prowl|forage|spawn|surface/i;
let nextId = 1;
let unsub: (() => void) | null = null;
let phaseTimer: ReturnType<typeof setTimeout> | undefined;
export type Speed = 'slow' | 'normal' | 'fast';
// 3D warriors: the carved wooden pieces, the same pieces faceted (low-poly), or low-poly animal figurines
export type PieceStyle = 'wood' | 'lowwood' | 'animals';
const PIECE_STYLES: PieceStyle[] = ['wood', 'lowwood', 'animals'];
export interface CelOpts { line: 'black' | 'white'; width: number; bands: number } // width: outline thickness in screen pixels
const CEL0: CelOpts = { line: 'black', width: 3, bands: 3 };
export type TurnPhase = 'dawn' | 'day' | 'dusk';
export type Look = 'art' | 'simple' | '3d';
// The page chrome uses the storybook look for both Artistic and 3D; Simple has its own flat look with dark mode.
const applyLook = (l: Look) => { document.documentElement.dataset.style = l === 'simple' ? 'simple' : 'art'; };
const SPEED: Record<Speed, number> = { slow: 1.7, normal: 1, fast: 0.5 };
// The guide opens by itself the first time someone starts a game in this browser.
const firstGame = () => { if (ls.get('tw-guide-seen')) return false; ls.set('tw-guide-seen', '1'); return true; };

const ls = { get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const newGid = () => Math.random().toString(36).slice(2, 10);
export type MapChoice = MapKey | 'random';
const pickOne = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
// Random picks among the maps made for this many players.
const resolveMap = (m: MapChoice | undefined, n: number): MapKey => (m === 'random' ? pickOne(E.MAP_KEYS.filter(k => { const [lo, hi] = seatRange(k); return n >= lo && n <= hi; })) : m || 'autumn');
// Seats set to Random get a faction nobody else picked, decided when the game starts.
function resolveSeats(seats: Seat[]): Seat[] {
  const taken = new Set(seats.filter(s => !s.random).map(s => s.faction));
  const pool = E.FACTION_KEYS.filter(f => !taken.has(f)).sort(() => Math.random() - 0.5);
  return seats.map(s => { if (!s.random) return s; const { random: _r, ...rest } = s; return { ...rest, faction: pool.pop()! }; });
}
const toPlayers = (seats: Seat[]) => seats.map(s => ({ faction: s.faction, name: s.type === 'ai' ? AI_NAMES[s.faction] : s.name || 'Wanderer', ai: s.type === 'ai' }));

interface GameStore {
  mode: 'solo' | 'online' | null;
  game: State | null; me: Faction | null; level: Level;
  room: Room | null; uid: string | null; name: string; netError: string; busy: boolean;
  selected: number | null; moveCount: number;
  feed: FeedItem[]; banner: FeedItem | null; battle: Battle | null; flight: Flight | null;
  land(id: number): void;
  guideOpen: boolean;
  setGuide(open: boolean): void;
  mapPick: MapChoice;
  pickMap(k: MapChoice): void;
  start(f: Faction | 'random', players: number, level: Level): void;
  speed: Speed;
  look: Look;
  setLook(l: Look): void;
  setSpeed(s: Speed): void;
  cel: boolean; setCel(on: boolean): void; // 3D: cel-shaded pieces, buildings and flags (toon ramp + ink outline)
  celOpts: CelOpts; setCelOpts(o: Partial<CelOpts>): void;
  ps2: boolean; setPs2(on: boolean): void; // retro filter over the whole game: low resolution, 16-bit colour
  light: boolean; setLight(on: boolean): void; // 3D lighting follows dawn, day and dusk
  pieceStyle: PieceStyle; setPieceStyle(p: PieceStyle): void;
  cardSize: 'compact' | 'big'; setCardSize(c: 'compact' | 'big'): void; // hand card size (Artistic and 3D)
  turnPhase: TurnPhase; phaseF: Faction | null;
  quit(): void;
  act(a: Action): void;
  aiStep(): void;
  select(r: number | null): void;
  setMoveCount(n: number): void;
  setName(n: string): void;
  create(): Promise<void>;
  join(code: string): Promise<void>;
  editRoom(fn: (r: Room) => void): void;
  startOnline(): void;
}

export const useGame = create<GameStore>((set, get) => {
  // Scale a playback delay by the solo speed setting. Online games always play at normal speed, so everyone stays in step.
  const pace = (ms: number) => (get().mode === 'solo' ? ms * SPEED[get().speed] : ms);
  // Show the turn phases in order: the old player's Dusk, the new player's Dawn, then Day. AI players wait for Day.
  function phases(st: State, from: 'dusk' | 'dawn', prevF?: Faction) {
    clearTimeout(phaseTimer);
    const cur = st.players[st.current].faction;
    if (st.phase === 'over') return set({ turnPhase: 'dusk', phaseF: prevF || cur });
    if (st.phase === 'discard') return set({ turnPhase: 'dusk', phaseF: cur });
    const dawn = () => { set({ turnPhase: 'dawn', phaseF: cur }); phaseTimer = setTimeout(() => set({ turnPhase: 'day' }), pace(1100)); };
    if (from === 'dusk') { set({ turnPhase: 'dusk', phaseF: prevF || cur }); phaseTimer = setTimeout(dawn, pace(1000)); } else dawn();
  }
  // Turn a state change into the banner line, feed entries and battle overlay. Runs for solo moves and for every room update.
  function ingest(prev: State | null, next: State, last: Last) {
    if (!prev || next.seq === prev.seq) return set({ game: next });
    const n = (next.logN || 0) - (prev.logN || 0);
    const lines = n > 0 ? next.log.slice(-Math.min(n, next.log.length)) : [];
    const head: FeedItem | null = last && last.seq === next.seq ? { id: nextId++, f: last.f, text: describe(prev, last.f, last.a) } : null;
    const extra = lines.filter(l => NOTABLE.test(l)).map(l => ({ id: nextId++, f: E.FACTION_KEYS.find(k => l.startsWith(E.FACTIONS[k].short)) || null, text: l }));
    const battle = last?.a.type === 'fight' && next.lastBattle?.seq === next.seq ? next.lastBattle : null;
    const a = last?.seq === next.seq ? last.a : null;
    const flight = a?.type === 'move' && last ? makeFlight(prev, next, last.f, a.from!, a.to!, a.count || 1, pace(FLIGHT_MS)) : null;
    const turned = next.current !== prev.current || next.round !== prev.round || (next.phase === 'over' && prev.phase !== 'over');
    if (turned || next.phase === 'discard') phases(next, 'dusk', prev.players[prev.current].faction);
    else if (prev.phase === 'discard') set({ turnPhase: 'day' });
    set({ game: next, banner: head || get().banner, feed: [...extra.reverse(), ...(head ? [head] : []), ...get().feed].slice(0, 30), battle, flight });
  }
  // Apply one action for faction f. Solo: show it now. Online: write it, and the room snapshot shows it to everyone.
  function step(f: Faction, a: Action): boolean {
    const { game: prev, mode, room } = get(); if (!prev) return false;
    const next = structuredClone(prev);
    try { E.apply(next, f, a); } catch (e) { console.error(e); return false; }
    const { label: _l, max: _m, ...clean } = a;
    const last = { seq: next.seq, f, a: clean };
    if (mode === 'online' && room) {
      if (get().busy) return false;
      set({ busy: true });
      net().then(n => n.saveRoom({ ...room, state: next, last })).catch(e => set({ netError: e.message })).finally(() => set({ busy: false }));
    } else ingest(prev, next, last);
    return true;
  }
  function onRoom(r: Room | null) {
    if (!r) return set({ netError: 'That game no longer exists.' });
    const { uid, room: old, game } = get();
    const seat = r.seats.find(s => s.uid === uid && s.type === 'human');
    const fresh = !old || r.gid !== old.gid || !r.state;
    set({ room: r, me: seat?.faction || null, level: r.level || 'medium', netError: '' });
    if (!r.state || r.status !== 'playing') return set({ game: null, feed: [], banner: null, battle: null, selected: null });
    if (fresh || !game) { set({ game: r.state, feed: [], banner: null, battle: null, selected: null, guideOpen: firstGame() || get().guideOpen }); phases(r.state, 'dawn'); }
    else ingest(game, r.state, r.last);
  }
  async function open(code: string) {
    unsub?.();
    const { connect, watchRoom } = await net();
    const { uid } = await connect();
    set({ mode: 'online', uid, room: null, game: null });
    try { history.replaceState(null, '', '#' + code); } catch { /* sandboxed */ }
    unsub = await watchRoom(code, onRoom, e => set({ netError: e.message }));
  }
  return {
    speed: (['slow', 'normal', 'fast'] as string[]).includes(ls.get('tw-speed2') || '') ? ls.get('tw-speed2') as Speed : 'normal',
    setSpeed(sp) { set({ speed: sp }); ls.set('tw-speed2', sp); },
    cel: ls.get('tw-cel') === '1', setCel(on) { set({ cel: on }); ls.set('tw-cel', on ? '1' : '0'); },
    celOpts: (() => { try { return { ...CEL0, ...JSON.parse(ls.get('tw-cel-opts') || '{}') }; } catch { return CEL0; } })(),
    setCelOpts(o) { const celOpts = { ...get().celOpts, ...o }; set({ celOpts }); ls.set('tw-cel-opts', JSON.stringify(celOpts)); },
    ps2: (document.documentElement.dataset.ps2 = ls.get('tw-ps2') === '1' ? '1' : '') === '1',
    setPs2(on) { set({ ps2: on }); ls.set('tw-ps2', on ? '1' : '0'); document.documentElement.dataset.ps2 = on ? '1' : ''; },
    light: ls.get('tw-light') !== '0', setLight(on) { set({ light: on }); ls.set('tw-light', on ? '1' : '0'); },
    pieceStyle: (PIECE_STYLES as string[]).includes(ls.get('tw-pieces') || '') ? ls.get('tw-pieces') as PieceStyle : 'wood',
    setPieceStyle(p) { set({ pieceStyle: p }); ls.set('tw-pieces', p); },
    cardSize: ls.get('tw-cards') === 'big' ? 'big' : 'compact', setCardSize(c) { set({ cardSize: c }); ls.set('tw-cards', c); },
    turnPhase: 'day', phaseF: null,
    look: (['art', 'simple', '3d'] as string[]).includes(ls.get('tw-style') || '') ? ls.get('tw-style') as Look : 'art',
    setLook(l) { set({ look: l }); ls.set('tw-style', l); applyLook(l); },
    mode: null, game: null, me: null, level: 'medium', room: null, uid: null, name: ls.get('tw-name') || '', netError: '', busy: false,
    selected: null, moveCount: 1, feed: [], banner: null, battle: null, flight: null,
    land(id) { if (get().flight?.id === id) set({ flight: null }); },
    guideOpen: false,
    setGuide(open) { set({ guideOpen: open }); },
    mapPick: ([...E.MAP_KEYS, 'random'] as string[]).includes(ls.get('tw-map') || '') ? ls.get('tw-map') as MapChoice : 'autumn',
    pickMap(k) { set({ mapPick: k }); ls.set('tw-map', k); },
    start(pick, players, level) {
      const f = pick === 'random' ? pickOne(E.FACTION_KEYS) : pick;
      const others = E.FACTION_KEYS.filter(x => x !== f).sort(() => Math.random() - 0.5).slice(0, players - 1);
      const seats = [f, ...others].sort((a, b) => E.FACTION_KEYS.indexOf(a) - E.FACTION_KEYS.indexOf(b))
        .map(x => ({ faction: x, name: x === f ? 'You' : AI_NAMES[x], ai: x !== f }));
      const game = E.newGame(seats, resolveMap(get().mapPick, seats.length));
      set({ mode: 'solo', game, me: f, level, selected: null, feed: [], banner: null, battle: null, guideOpen: firstGame() });
      phases(game, 'dawn');
    },
    quit() {
      clearTimeout(phaseTimer);
      unsub?.(); unsub = null;
      try { history.replaceState(null, '', location.pathname); } catch { /* sandboxed */ }
      set({ mode: null, room: null, game: null, me: null, selected: null, feed: [], banner: null, battle: null, netError: '' });
    },
    act(a) {
      const { me, moveCount } = get(); if (!me) return;
      if (step(me, a.type === 'move' ? { ...a, count: Math.min(moveCount, a.max || 1) } : a)) set({ selected: null });
    },
    aiStep() {
      const { game, level } = get(); if (!game || game.phase === 'over') return;
      const f = game.players[game.current].faction;
      const a = AI.chooseAction(game, f, level);
      if (!a || !step(f, a)) step(f, { type: 'end' });
    },
    select(r) {
      const { game, me } = get();
      const max = r !== null && game && me ? E.critters(game, r, me) : 1;
      set({ selected: r, moveCount: Math.max(1, max) });
    },
    setMoveCount(n) { set({ moveCount: n }); },
    setName(n) { set({ name: n }); ls.set('tw-name', n); },
    async create() {
      set({ netError: '', busy: true });
      try { await open(await (await net()).createRoom(get().name.trim() || 'Wanderer')); } catch (e) { set({ netError: (e as Error).message }); } finally { set({ busy: false }); }
    },
    async join(code) {
      code = code.trim().toUpperCase();
      if (!/^[A-Z]{4}$/.test(code)) return set({ netError: 'Room codes are 4 letters.' });
      set({ netError: '', busy: true });
      try { await (await net()).joinRoom(code, get().name.trim() || 'Wanderer', E.FACTION_KEYS); await open(code); } catch (e) { set({ netError: (e as Error).message }); } finally { set({ busy: false }); }
    },
    editRoom(fn) {
      const r = get().room; if (!r) return;
      const copy = structuredClone(r); fn(copy);
      net().then(n => n.saveRoom(copy)).catch(e => set({ netError: e.message }));
    },
    startOnline() {
      const r = get().room; if (!r) return;
      if (r.seats.some(s => s.type === 'open')) return set({ netError: 'Some seats are still open. Wait for friends, switch them to AI, or remove them.' });
      get().editRoom(g => { g.seats = resolveSeats(g.seats); Object.assign(g, { status: 'playing', gid: newGid(), state: E.newGame(toPlayers(g.seats), resolveMap(g.map, g.seats.length)), last: null }); });
    },
  };
});

// Derived helpers used by several components.
export const isMyTurn = (g: State | null, me: Faction | null) => !!g && !!me && g.phase !== 'over' && g.players[g.current].faction === me;
export const myActions = (g: State | null, me: Faction | null) => (isMyTurn(g, me) ? E.listActions(g!, me!) : []);
// Keep the on-screen map in step with the game being shown, or with the map picked on the start screen or in the lobby.
const syncMap = (s: GameStore) => { const m = s.game?.map || (s.mode === 'online' ? s.room?.map : s.mapPick); selectMap(m === 'random' ? undefined : m); };
syncMap(useGame.getState());
applyLook(useGame.getState().look);
useGame.subscribe(syncMap);
export const isHost = (s: { room: Room | null; uid: string | null }) => !!s.room && s.room.hostId === s.uid;
// Dev only: lets the browser console inspect and poke the game store. Stripped from production builds.
if (import.meta.env.DEV) (window as unknown as { __tw: typeof useGame }).__tw = useGame;
