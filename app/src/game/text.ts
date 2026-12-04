import { E, R, type Action, type Card, type Faction, type State } from './engine';

export const AI_NAMES: Record<Faction, string> = { badger: 'Old Brock', rabbit: 'Clover', owl: 'Hootsworth', otter: 'Captain Slick', fox: 'Vixen Ash', hedgehog: 'Mother Bristle', frog: 'Croakwell', mole: 'Digby' };
export const BLURB: Record<Faction, string> = {
  badger: 'Dig stone, build setts, and spend stone to wall them up.',
  rabbit: 'Breed fast and overrun anyone you outnumber 2 to 1.',
  owl: 'Few, fierce and flying. Hunt the leader for victory points.',
  otter: 'Pay coins to act, ride the river, and charge tolls.',
  fox: 'Slip past any border and steal cards, stone or coins.',
  hedgehog: 'Collect card sets for victory points and prick attackers.',
  frog: 'Leap across wet ground, flood the land, link a chain.',
  mole: 'Tunnel anywhere and undermine rival buildings.',
};
export const BUILD_NAME: Partial<Record<Faction, string>> = { badger: 'Dig a sett', owl: 'Build a nest', otter: 'Open a trading post', hedgehog: 'Build a hollow', frog: 'Float a lily pad', mole: 'Dig a tunnel' };
const BUILD_VERB: Partial<Record<Faction, string>> = { badger: 'digs a sett', owl: 'builds a nest', otter: 'opens a trading post', hedgehog: 'builds a hollow', frog: 'floats a lily pad', mole: 'digs a tunnel' };
export const CARD_TEXT: Record<Card['type'], string> = {
  ambush: 'Defends by itself: 2 hits first when you are attacked in a matching clearing.',
  rally: 'Add 2 critters (owls: 1) to a matching clearing where you have a piece.',
  forage: '+2 victory points if you rule 2 or more matching clearings.',
  hasten: '+1 action this turn (otters: +2 coins).',
  provision: 'Draw 2 cards.',
  moon: 'Pays any terrain cost. Play it to draw 1 and get +1 action.',
  pickpocket: 'Take a random card from a rival in a matching clearing you share.',
  stampede: 'Where you have 3+ critters in a matching clearing, remove every other critter. You lose 2.',
  sabotage: 'Destroy a rival building in a matching clearing where you have a critter. +1 victory point.',
  path: 'Your next move this turn from a matching clearing goes anywhere, free.',
  arms: '+1 critter in every matching clearing you rule.',
  fortify: 'Until your next turn, take 1 fewer hit in battles in matching clearings.',
};
// The tag in the corner of the hand-drawn card, and the italic line at its foot.
export const CARD_KIND: Record<Card['type'], 'strike' | 'ploy' | 'wild'> = {
  ambush: 'strike', pickpocket: 'strike', stampede: 'strike', sabotage: 'strike',
  rally: 'ploy', forage: 'ploy', hasten: 'ploy', provision: 'ploy', path: 'ploy', arms: 'ploy', fortify: 'ploy', moon: 'wild',
};
export const CARD_FLAVOR: Record<Card['type'], string> = {
  ambush: 'They never look up at the branches.',
  rally: 'Many paws make light work.',
  forage: 'A full larder wins long winters.',
  hasten: 'No time for tea!',
  provision: 'Letters from home, and a map or two.',
  moon: 'Under the moon, every path is open.',
  pickpocket: '"Light paws, heavy pockets."',
  stampede: 'The ground shook. Then it was quiet.',
  sabotage: '"Who left this here, then?"',
  path: 'Every old hedge hides a door.',
  arms: 'One horn, and the reeds stand up.',
  fortify: 'Bark is thicker than you think.',
};
export const short = (f: Faction) => E.FACTIONS[f].short;

// "You" takes the plain verb: "You hop", "Clover hops".
const plain = (v: string) => v.replace(/ies$/, 'y').replace(/(ch|sh)es$/, '$1').replace(/s$/, '');
export function describe(st: State, f: Faction, a: Action): string {
  const p = st.players.find(p => p.faction === f)!, n = short(f).toLowerCase();
  const text = describe3(p.name, f, n, st, a);
  return p.name === 'You' ? text.replace(/^You (\S+)/, (_, v: string) => 'You ' + plain(v)) : text;
}
function describe3(who: string, f: Faction, n: string, st: State, a: Action): string {
  const p = st.players.find(p => p.faction === f)!;
  const card = a.card !== undefined ? p.hand.find(c => c.id === a.card) : undefined;
  switch (a.type) {
    case 'move': { const c = a.count || 1; return `${who} ${{ owl: 'flies', frog: 'hops' }[f as string] || 'moves'} ${c} ${c === 1 ? (f === 'fox' ? 'fox' : n.replace(/s$/, '')) : n} from ${R[a.from!].name} to ${R[a.to!].name}`; }
    case 'fight': return `${who} attacks the ${short(a.target!)} in ${R[a.region!].name}`;
    case 'muster': return `${who} musters a badger at every sett`;
    case 'hatch': return `${who} hatches an owl at every nest`;
    case 'build': return `${who} ${BUILD_VERB[f]} in ${R[a.region!].name}`;
    case 'burst': return `${who} bursts 3 rabbits out in ${R[a.region!].name}`;
    case 'hire': return `${who} hires 2 otters at ${R[a.region!].name}`;
    case 'raid': return `${who} raids the ${short(a.target!)} in ${R[a.region!].name}`;
    case 'raise': return `${who} raises 2 hedgehogs at ${R[a.region!].name}`;
    case 'collect': return `${who} turns in a ${a.set === 'mixed' ? 'mixed' : a.set} card set`;
    case 'flood': return `${who} floods ${R[a.region!].name}`;
    case 'undermine': return `${who} undermines the ${short(a.target!)} in ${R[a.region!].name}`;
    case 'card': return `${who} plays ${card ? E.cardName(card) : 'a card'}${a.region !== undefined ? ' in ' + R[a.region].name : ''}`;
    case 'quarry': return `${who} turns a card into stone`;
    case 'trade': return `${who} sells a card for a coin`;
    case 'discard': return `${who} discards a card`;
    case 'end': return `${who} ends the turn`;
  }
}
