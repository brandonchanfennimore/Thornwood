// How to play: the full rulebook, printed in the 3D book (Book.tsx). Screenshots in assets/guide are real captures of
// the game; re-shoot them when the board or HUD changes. Numbers come from the engine so the book can't drift from it.
import { useEffect, useState } from 'react';
import { E, type Faction } from '../game/engine';
import { PHASES } from '../game/phases';
import { useGame } from '../game/store';
import { BLURB, CARD_KIND, CARD_TEXT } from '../game/text';
import { Emblem } from './Emblem';
import { Book, Fit, type Leaf, type Mark } from './Book';

const SHOTS = import.meta.glob('../assets/guide/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const src = (n: string) => SHOTS[`../assets/guide/${n}.webp`];

const PH = { dawn: ['Dawn', 'happens by itself'], day: ['Day', 'your actions'], dusk: ['Dusk', 'scoring & cards'] } as const;
const Icon = ({ id, size = 30 }: { id: string; size?: number }) => <svg width={size} height={size} aria-hidden="true"><use href={`#${id}`} width="100%" height="100%" /></svg>;
const Tile = ({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) => (
  <div className="g-tile"><div className="g-ic">{icon}</div><b>{title}</b><small>{children}</small></div>
);
const Shot = ({ n, cap, w }: { n: string; cap?: React.ReactNode; w?: string }) => (
  <figure className="bk-fig" style={w ? { width: w } : undefined}><img src={src(n)} alt={typeof cap === 'string' ? cap : ''} draggable={false} />{cap && <figcaption>{cap}</figcaption>}</figure>
);
const Tip = ({ children }: { children: React.ReactNode }) => <div className="bk-tip"><b>Tip</b> {children}</div>;
const gems = (...t: string[]) => <span className="gems">{t.map((x, i) => <Icon key={i} id={`t-${x}`} size={20} />)}</span>;

function PhaseBlock({ f, ph }: { f: Faction; ph: keyof typeof PH }) {
  const P = PHASES[f];
  return (
    <div className={`g-ph g-${ph}`}>
      <div className="g-ph-h"><Icon id={`p-${ph}`} size={24} /><div><b>{PH[ph][0]}</b><small>{ph === 'day' ? P.dayNote : PH[ph][1]}</small></div></div>
      <ul>{P[ph].map(([, n, c, d]) => <li key={n}><b>{n}</b>{c && <span className="cost">{c}</span>}<small>{d}</small></li>)}</ul>
    </div>
  );
}
function CardRow({ t }: { t: keyof typeof CARD_TEXT }) {
  return <div className="bk-card"><Icon id={`c-${t}`} size={40} /><div><b>{E.CARD_TYPES[t].name}<span className={`bk-kind ${CARD_KIND[t]}`}>{CARD_KIND[t]}</span></b><small>{CARD_TEXT[t]}</small></div></div>;
}

const TIPS: Record<Faction, string> = {
  badger: 'Early setts are cheap. Dig two fast, then keep some stone back so your walls can block hits.',
  rabbit: 'Spread out early to rule many clearings, then pile up where a rival sits so Overrun eats them at Dusk.',
  owl: 'You have few owls. Hunt the prey for double victory points, and hatch every turn you can.',
  otter: 'Put posts on busy river crossings. Every rival who passes pays you, and posts in rival land score double.',
  fox: 'Never sit still. Raid a different faction each action, then end your turn next to their buildings.',
  hedgehog: 'Hoard one terrain for the 5-point set. Hollows feed you cards each Dawn, so build two early.',
  frog: 'Your chorus scores only your biggest connected group. Flood a gap to leap across and join two groups.',
  mole: 'Tunnel into the leader\'s clearings, then undermine their buildings for 2 victory points a time.',
};

type Page = { t: string; h: React.ReactNode; f?: Faction; you?: boolean; spread?: boolean; mark?: string };

function pages(facs: Faction[], me: Faction | null): Page[] {
  const W = E.WIN, MR = E.MAX_ROUNDS;
  return [
    // Basics
    { mark: 'Basics', t: 'Welcome to Thornwood', h: <>
      <p className="g-lede">Two to eight woodland factions fight over a forest of clearings. Every faction plays by its own rules and earns <b>victory points</b> its own way.</p>
      <Shot n="board" cap="A game in round 6: badgers (grey), owls (purple), foxes (red) and frogs (green)." />
      <p>This book covers everything: how a turn works, battles, every card, all eight factions, the five maps and the controls. Turn pages by dragging a corner, clicking a page or pressing the arrow keys. The ribbons on the right jump to a section.</p>
    </> },
    { t: 'How to win', h: <>
      <p className="g-lede">The first faction to reach <b>{W} victory points</b> wins on the spot, even in the middle of a turn.</p>
      <p>If nobody gets there, the game ends after round {MR} ({E.MAPS.great.rounds} on the big maps) and the faction with the most victory points wins.</p>
      <Shot n="chips" cap="The score bar: each faction's victory points out of 30, its warriors left in supply, and its buildings." />
      <div className="g-grid">
        <Tile icon={<Icon id="i-star" />} title="Victory points come from">Dusk scoring, building, cards like Forage, destroying buildings in battle and your faction's special moves.</Tile>
        <Tile icon={<Icon id="p-dusk" />} title="Watch the leader">Everyone sees the score bar. Owls hunt the leader on purpose, and so should you.</Tile>
      </div>
    </> },
    { t: 'The forest', h: <>
      <p className="g-lede">The map has 13 <b>clearings</b> joined by paths. Pieces only ever stand in clearings.</p>
      <div className="g-grid">
        <Tile icon={gems('meadow')} title="Meadow">Open flower fields.</Tile>
        <Tile icon={gems('marsh')} title="Marsh">Wet reeds. Frogs love them.</Tile>
        <Tile icon={gems('grove')} title="Grove">Deep woods.</Tile>
        <Tile icon={<svg width="30" height="30" viewBox="0 0 30 30"><rect x="6" y="6" width="18" height="18" rx="3" fill="none" stroke="#3b2418" strokeWidth="2.5" strokeDasharray="4 3" /></svg>} title="Building slots">Dashed squares. A clearing holds 1–3 buildings of any faction.</Tile>
      </div>
      <p>Each clearing's <b>terrain</b> (the gem on its name plate) decides which cards pay for things there. A <b>river</b> winds through the forest: otters sail it, frogs leap along it, and clearings beside it count as <i>riverside</i>.</p>
    </> },
    { t: 'Ruling a clearing', h: <>
      <p className="g-lede">Whoever has the <b>most pieces</b> in a clearing (critters plus buildings) <b>rules</b> it. A flag in their colour marks it.</p>
      <p>If two or more factions tie for the most, <b>nobody</b> rules it.</p>
      <div className="g-grid">
        <Tile icon={<Icon id="i-move" />} title="Moving">To move, you must rule the clearing you leave or the one you enter (some factions ignore this).</Tile>
        <Tile icon={<Icon id="i-star" />} title="Scoring">Rabbits, frogs and Forage score for clearings you rule. Most factions need rule to build.</Tile>
      </div>
      <p className="bk-ex"><b>Example:</b> Oakhollow has 3 badgers and a sett (4 pieces) and 2 foxes, so the badgers rule it. If 2 more foxes arrive it's 4 to 4, and nobody does.</p>
      <p><b>Moles</b> are the exception: their tunnels never count toward rule, only their moles do.</p>
    </> },
    { t: 'Rounds and seasons', h: <>
      <p className="g-lede">A <b>round</b> is every faction taking one turn, in seat order. The game lasts up to {MR} rounds ({E.MAPS.great.rounds} on the big maps).</p>
      <p>The <b>season</b> changes every round: {gems('meadow')} meadow, {gems('marsh')} marsh, {gems('grove')} grove, then back to meadow. The box at the top right shows the round and season.</p>
      <div className="g-grid">
        <Tile icon={<Emblem f="badger" size={30} />} title="Badgers">Score setts standing in the season's terrain.</Tile>
        <Tile icon={<Emblem f="rabbit" size={30} />} title="Rabbits">Score clearings they rule in the season's terrain.</Tile>
        <Tile icon={<Emblem f="mole" size={30} />} title="Moles">Score tunnels in the season's terrain.</Tile>
        <Tile icon={<Icon id="t-meadow" />} title="Blossom Vale">This map pays out in meadow season.</Tile>
      </div>
      <Tip>Plan a round ahead: build where next round's season will pay.</Tip>
    </> },
    // Your turn
    { mark: 'Turn', t: 'A turn: Dawn, Day, Dusk', h: <>
      <p className="g-lede">Every turn runs through three phases. The bar at the top of the screen lights up the current one.</p>
      <Shot n="phasebar" w="70%" />
      <div className="g-three">
        <div className="g-ph g-dawn"><div className="g-ph-h"><Icon id="p-dawn" /><div><b>Dawn</b><small>happens by itself</small></div></div><p>Your faction's boost: stone, new critters, actions, cards or coins.</p></div>
        <div className="g-ph g-day"><div className="g-ph-h"><Icon id="p-day" /><div><b>Day</b><small>your actions</small></div></div><p>Move, attack, build, recruit and play cards until you choose to end the turn.</p></div>
        <div className="g-ph g-dusk"><div className="g-ph-h"><Icon id="p-dusk" /><div><b>Dusk</b><small>scoring &amp; cards</small></div></div><p>Score victory points your faction's way, draw cards (usually 1), then discard down to your hand limit.</p></div>
      </div>
    </> },
    { t: 'Day: spending actions', h: <>
      <p className="g-lede">Most factions get <b>3 actions</b> each Day. Each move, attack, build or recruit costs one.</p>
      <ul className="bk-list">
        <li><b>Owls</b> get 2 actions, plus 1 for every nest on the map.</li>
        <li><b>Otters</b> have no actions: they pay <b>coins</b> instead (move 1, attack 2, hire 2, post 3).</li>
        <li><b>Playing a card is always free.</b> Hasten and Moonlight even give actions back.</li>
        <li>You may end your turn early. Unused actions are lost.</li>
      </ul>
      <Shot n="turn" w="50%" cap="The turn panel: actions left (and stone for badgers), a hint, your main move, and End turn." />
    </> },
    { t: 'Moving', h: <>
      <p className="g-lede">Move <b>any number</b> of your critters from one clearing to a clearing next to it. You must <b>rule</b> the clearing you leave or the one you enter.</p>
      <Shot n="popup" w="84%" cap="Tap your clearing and its actions open beside it. Set how many with − / +, then tap a glowing clearing." />
      <ul className="bk-list">
        <li><b>Owls</b> fly up to 2 clearings and ignore rule. <b>Foxes</b> ignore rule.</li>
        <li><b>Otters</b> ignore rule along the river. <b>Frogs</b> leap 2 clearings into wet ground. <b>Moles</b> travel tunnel to tunnel.</li>
        <li>The <b>Secret Path</b> card sends one move anywhere, free.</li>
      </ul>
    </> },
    { t: 'Building', h: <>
      <p className="g-lede">Buildings fill a clearing's slots, count toward rule, and are how most factions score.</p>
      <table className="bk-table"><tbody>
        <tr><td><Emblem f="badger" size={22} /></td><td><b>Sett</b></td><td>1–3 stone, where you rule. +1 to +3 victory points.</td></tr>
        <tr><td><Emblem f="owl" size={22} /></td><td><b>Nest</b></td><td>Matching card, where you rule with owls.</td></tr>
        <tr><td><Emblem f="otter" size={22} /></td><td><b>Post</b></td><td>3 coins + card, riverside with an otter. +1.</td></tr>
        <tr><td><Emblem f="hedgehog" size={22} /></td><td><b>Hollow</b></td><td>Matching card, where you rule. +1.</td></tr>
        <tr><td><Emblem f="frog" size={22} /></td><td><b>Lily pad</b></td><td>Matching card, a wet clearing you rule. +1.</td></tr>
        <tr><td><Emblem f="mole" size={22} /></td><td><b>Tunnel</b></td><td>Matching card, anywhere with a mole. +1.</td></tr>
      </tbody></table>
      <p>A <b>matching card</b> has the same terrain as the clearing. <b>Moonlight</b> matches anything. <b>Rabbits</b> and <b>foxes</b> never build.</p>
      <p>Buildings can be destroyed in battle, by Sabotage, or undermined by moles.</p>
    </> },
    // Battle
    { mark: 'Battle', t: 'Battle', h: <>
      <p className="g-lede">Attack (1 action) in a clearing where you have critters and a rival has any piece.</p>
      <Shot n="battle" w="74%" cap="Badgers roll 6, 4, 2: two hits. Owls roll 5, 1: one hit." />
      <ol className="bk-list">
        <li>Each side rolls <b>1 die per critter</b> there, up to 3. The defender rolls 1 extra if they have a building there.</li>
        <li>Every <b>4 or more is a hit</b>. A defender with no critters takes 1 extra hit.</li>
        <li>Hits remove <b>critters first</b>, then buildings. Each building destroyed gives the attacker <b>1 victory point</b>.</li>
      </ol>
    </> },
    { t: 'Battle: special cases', h: (
      <div className="g-grid">
        <Tile icon={<Icon id="c-ambush" />} title="Ambush">A defender holding an Ambush of the clearing's terrain plays it by itself: 2 hits before any dice. The attacker can cancel it with an Ambush of their own.</Tile>
        <Tile icon={<Icon id="c-fortify" />} title="Fortify">Until your next turn, you take 1 fewer hit in clearings of that terrain.</Tile>
        <Tile icon={<Emblem f="badger" size={30} />} title="Badgers">Defend on 3+. Stone walls: spend up to 2 stone to block 2 hits where they have a sett.</Tile>
        <Tile icon={<Emblem f="hedgehog" size={30} />} title="Hedgehogs">Spines: defending hedgehogs deal 1 extra hit.</Tile>
        <Tile icon={<Emblem f="owl" size={30} />} title="Owls">Roll 2 dice per owl (up to 4). +1 victory point when they remove critters, up to 2 against their prey.</Tile>
        <Tile icon={<Icon id="t-grove" />} title="Frostfell dens">On the winter map, no battles happen in the two den clearings.</Tile>
      </div>
    ) },
    // Cards
    { mark: 'Cards', t: 'Cards', h: <>
      <p className="g-lede">Every card has a <b>terrain</b> and an <b>effect</b>. The deck holds 19 cards of each terrain plus 6 wild <b>Moonlight</b> cards.</p>
      <Shot n="hand" w="84%" cap="Your hand fans along the bottom. Tap a card to raise it and see its buttons." />
      <ul className="bk-list">
        <li><b>Play</b> it for its effect, free, any time in your Day.</li>
        <li><b>Pay</b> with it: building and bursting cost a card matching the clearing.</li>
        <li><b>Trade</b> it: badgers quarry cards into stone, otters sell them for coins, hedgehogs turn sets into victory points.</li>
        <li>You draw at Dusk and hold up to <b>{E.HAND_LIMIT}</b> (hedgehogs 7).</li>
      </ul>
    </> },
    { t: 'The cards, part one', h: <div className="bk-cards">{(['ambush', 'rally', 'forage', 'hasten', 'provision', 'moon'] as const).map(t => <CardRow key={t} t={t} />)}</div> },
    { t: 'The cards, part two', h: <div className="bk-cards">{(['pickpocket', 'stampede', 'sabotage', 'path', 'arms', 'fortify'] as const).map(t => <CardRow key={t} t={t} />)}</div> },
    // Factions
    { mark: 'Factions', t: 'The eight factions', h: <div className="bk-facs">
      {E.FACTION_KEYS.map(f => <div key={f}><Emblem f={f} size={34} /><div><b>{E.FACTIONS[f].name}</b><small>{BLURB[f]} {E.FACTIONS[f].critters} critters{E.FACTIONS[f].building ? `, up to ${E.FACTIONS[f].maxB} ${E.FACTIONS[f].building}s` : ', no buildings'}.</small></div></div>)}
    </div> },
    ...facs.flatMap((f): Page[] => [
      { t: E.FACTIONS[f].name, f, you: f === me, spread: true, h: <>
        <div className="g-fac"><Emblem f={f} size={56} /><div><p className="g-lede">{PHASES[f].tag}</p><p className="g-perk">{PHASES[f].perk}</p></div></div>
        <div className="g-three"><PhaseBlock f={f} ph="dawn" /><PhaseBlock f={f} ph="dusk" /></div>
        <Tip>{TIPS[f]}</Tip>
      </> },
      { t: `${E.FACTIONS[f].short} by day`, f, you: f === me, h: <>
        <Shot n={`fac-${f}`} />
        <div className="g-three"><PhaseBlock f={f} ph="day" /></div>
      </> },
    ]),
    // Maps
    { mark: 'Maps', t: 'The maps', h: <>
      <p className="g-lede">Pick a map on the start screen (or Random). Four seasonal maps take 2–4 players. Five big maps take 5–8: one for each season, plus the Great Wood. Each has its own layout, river and one special rule.</p>
      <div className="bk-maps">
        {(['autumn', 'spring'] as const).map(k => <div key={k}><Shot n={`map-${k}`} /><b>{E.MAPS[k].name}</b><small>{E.MAPS[k].ruleText}</small></div>)}
      </div>
    </> },
    { t: 'The seasonal maps, continued', h: <>
      <div className="bk-maps">
        {(['summer', 'winter'] as const).map(k => <div key={k}><Shot n={`map-${k}`} /><b>{E.MAPS[k].name}</b><small>{E.MAPS[k].ruleText}</small></div>)}
      </div>
      <p>Special clearings (blossoms, the Fairground, dens, the Elder Oak) carry a round badge on the board. Tap one to read its rule.</p>
    </> },
    { t: 'The big maps', h: <>
      <p className="g-lede">For 5 to 8 players: 24 clearings each, with the same rule as their small season.</p>
      <div className="bk-maps">
        {(['bigautumn', 'bigspring'] as const).map(k => <div key={k}><Shot n={`map-${k}`} /><b>{E.MAPS[k].name}</b></div>)}
      </div>
    </> },
    { t: 'The big maps, continued', h: <>
      <div className="bk-maps">
        {(['bigsummer', 'bigwinter'] as const).map(k => <div key={k}><Shot n={`map-${k}`} /><b>{E.MAPS[k].name}</b></div>)}
      </div>
    </> },
    { t: 'The Great Wood', h: <>
      <p className="g-lede">All four seasons in one wood, one per corner, around the Elder Oak.</p>
      <Shot n="map-great" cap={E.MAPS.great.name} />
      <ul className="bk-list">
        <li><b>Corners:</b> blossoms in spring (top left), the Fairground in summer (top right), snug dens in winter (bottom left).</li>
        <li><b>Elder Oak:</b> whoever rules the centre clearing at the end of their turn gains 1 victory point.</li>
      </ul>
      <p>On every big map:</p>
      <ul className="bk-list">
        <li><b>Two decks</b> are shuffled together, and the game ends after round {E.MAPS.great.rounds} if nobody reaches {W}.</li>
        <li><b>Seat bonus:</b> the first seat starts on 0 victory points, the second on 1, the third on 2 and so on, so a late turn isn't a handicap.</li>
        <li><b>Big chorus:</b> in games of 5 or more, frogs spawn 1 extra frog at a lily pad each Dawn.</li>
      </ul>
    </> },
    // Playing
    { mark: 'Playing', t: 'Playing on screen', h: (
      <div className="g-grid">
        <Tile icon={<svg width="30" height="30" viewBox="0 0 34 34"><circle cx="17" cy="17" r="14" fill="#a7c98a" stroke="#e0b520" strokeWidth="3" strokeDasharray="5 4" /></svg>} title="Gold rings">A dashed gold ring marks a clearing where you can act. Tap it to open its actions.</Tile>
        <Tile icon={<svg width="30" height="30" viewBox="0 0 34 34"><path d="M4 17 L26 17" stroke="#e0b520" strokeWidth="4" strokeDasharray="5 4" /><path d="M24 10 L32 17 L24 24Z" fill="#e0b520" /></svg>} title="Moving">Tap your clearing, set how many with − / +, then tap a glowing clearing.</Tile>
        <Tile icon={<Icon id="c-provision" />} title="Your hand">Tap a card to raise it and see what it can do. Tap again to lower it.</Tile>
        <Tile icon={<Icon id="i-move" />} title="The map">Drag to look around. Zoom with the scroll wheel or a pinch.</Tile>
        <Tile icon={<Icon id="p-dusk" />} title="End turn">Press End turn at the bottom right. Dusk scoring happens by itself.</Tile>
        <Tile icon={<Icon id="i-star" />} title="What just happened">The panel at the bottom left lists every faction's recent moves.</Tile>
      </div>
    ) },
    { t: 'Settings and looks', h: <>
      <div className="bk-side"><Shot n="settings" /><p>The <b>⚙</b> button at the top right opens settings: how fast the AI plays, the game's look, card size and (in 3D) lighting that follows Dawn, Day and Dusk.</p></div>
      <div className="bk-two"><Shot n="look-simple" cap="Simple" /><Shot n="look-3d" cap="3D, on the table" /></div>
      <p><b>Artistic</b> is the hand-drawn board in most pictures in this book. <b>Simple</b> is flat and fast. <b>3D</b> lays the board on a table with real dice.</p>
    </> },
    { t: 'Playing with friends', h: <>
      <Shot n="home" cap="The start screen: choose your faction, map, players and AI difficulty." />
      <ul className="bk-list">
        <li><b>Play solo</b> against 1–3 AI factions on Easy, Medium or Hard.</li>
        <li><b>Play online with friends:</b> create a room, then share its code or invite link. The host can add AI seats (up to 4, or 8 on a big map), then press Start game.</li>
        <li>Open this book any time with the <b>?</b> button.</li>
      </ul>
    </> },
    // Tips
    { mark: 'Tips', t: 'Strategy tips', h: <>
      <ul className="bk-list">
        <li><b>Rule before you build.</b> A clearing you rule is safe to move through and to build in.</li>
        <li><b>Attack buildings.</b> Each one you destroy is a victory point for you and a lost slot for them.</li>
        <li><b>Keep an Ambush</b> of the terrain where you're weakest. It defends by itself.</li>
        <li><b>Mind the season.</b> Several factions score extra in the right terrain.</li>
        <li><b>Stop the leader.</b> Once someone nears {W - 6} victory points, everyone should pile on.</li>
        <li><b>Don't waste cards.</b> A card you can't play still pays for building, or trades for stone or coins.</li>
      </ul>
      <p className="bk-end-note">That's everything. Good luck in the Thornwood.</p>
    </> },
  ];
}

export function Guide() {
  const open = useGame(s => s.guideOpen), setOpen = useGame(s => s.setGuide), game = useGame(s => s.game), me = useGame(s => s.me);
  const [single, setSingle] = useState(() => innerWidth < 760);
  useEffect(() => { const r = () => setSingle(innerWidth < 760); addEventListener('resize', r); return () => removeEventListener('resize', r); }, []);
  const facs = game ? game.players.map(p => p.faction) : E.FACTION_KEYS.slice();
  if (me) facs.sort((a, b) => Number(b === me) - Number(a === me));
  // A page flagged as a spread must land on a left-hand page; pad with a blank page if not.
  const list: Page[] = [];
  for (const pg of pages(facs, me)) { if (!single && pg.spread && list.length % 2 === 0) list.push({ t: '', h: null }); list.push(pg); }
  const page = (k: number) => {
    const pg = list[k];
    return <div className={`bk-paper ${single || k % 2 === 0 ? 'r' : 'l'}`}>{pg?.t ? <><Fit><h2>{pg.t}{pg.you && <span className="tag">you</span>}</h2>{pg.h}</Fit><div className="bk-folio">{k + 1}</div></> : <div className="bk-blank">❦</div>}</div>;
  };
  const leaves: Leaf[] = [{ rigid: true, front: <div className="bk-cover"><div className="bk-orn" /><h1>Thornwood</h1><p>A field guide to the woodland war</p><div className="bk-orn" /></div>, back: <div className="bk-end" /> }];
  if (single) list.forEach((_, k) => leaves.push({ front: page(k), back: <div className="bk-paper l" /> }));
  else for (let k = 0; k < list.length; k += 2) leaves.push({ front: page(k), back: page(k + 1) });
  leaves.push({ rigid: true, front: <div className="bk-end" />, back: <div className="bk-cover back" /> });
  // Ribbon bookmarks: the spread that shows each section's first page.
  const marks: Mark[] = list.flatMap((pg, k) => pg.mark ? [{ label: pg.mark, at: single ? 1 + k : 1 + Math.ceil(k / 2) }] : []);
  return <Book open={open} leaves={leaves} marks={marks} single={single} onClose={() => setOpen(false)} />;
}
