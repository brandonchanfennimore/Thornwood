# Thornwood

An original strategy board game for 2 to 4 players that you play in the browser. Eight woodland factions, up to four per game, fight over a forest, and each one plays by its own rules. Play solo against AI opponents, or create a room and invite friends to play online.

<!-- Live site: add your Vercel link here -->
![Thornwood game board in the Artistic style](docs/screenshots/game-art.webp)

## Screenshots

Choose a visual style from the menu in the top bar. The game remembers your choice.

| Simple | Artistic | 3D |
| --- | --- | --- |
| ![Simple style](docs/screenshots/game-simple.webp) | ![Artistic style](docs/screenshots/game-art.webp) | ![3D style](docs/screenshots/game-3d.webp) |

![Home page: pick your faction, number of players and AI difficulty, or start an online game](docs/screenshots/home.webp)

## Features

- **8 asymmetric factions:** each has its own resources, actions, and way to score
- **Solo mode:** fill any seat with an AI opponent on Easy, Medium, or Hard
- **Online multiplayer:** create a room, share the 4-letter code or invite link, and friends join from their own browsers
- **Mix humans and AI:** in an online game, any empty seat can be an AI player
- **Animated turns:** every move by the AI or other players plays out on the map, at Slow, Normal, or Fast speed
- **Three visual styles:** a clean Simple style, an Artistic storybook style with ink-and-marker critters and trees on parchment and wooden signs, or a 3D tabletop with the same ink art
- **Built-in tutorial:** a step-by-step guide covers the rules, each faction, and how to take a turn
- **Light and dark mode** in the Simple style

## The Factions

| Faction | Style | Special ability |
| --- | --- | --- |
| **Badger Clans** | Builders who turn stone into setts and hold them stubbornly | **Stubborn:** hit on 3+ instead of 4+ when defending |
| **Rabbit Warrens** | A swarm that breeds fast and spreads wide | **Swarm:** 28 rabbits, more critters than any other faction |
| **Owl Parliament** | Few, fierce flyers who hunt other factions and raise nests | **Talons:** each owl rolls 2 dice in battle (up to 4) |
| **Otter Company** | River merchants who pay coins to act | **Tolls:** gain 1 coin whenever another faction moves into a clearing with your trading post |
| **Fox Raiders** | Thieves who raid other factions for cards and lurk by their buildings | **Sly:** foxes move without needing to rule either clearing |
| **Hedgehog Hollows** | Hoarders who stockpile cards (hand of 7) and score for them | **Spines:** deal 1 extra hit when defending |
| **Frog Chorus** | A marsh choir that scores its largest chain of connected clearings | **Leap:** jump up to 2 clearings into any marsh or riverside clearing |
| **Mole Delvers** | Diggers who tunnel anywhere they have a mole and travel tunnel to tunnel | **Underground:** tunnels don't count toward rule |

## How to Play

- **Goal:** the first player to **30 renown** wins right away. After 20 rounds, the player with the most renown wins.
- **The map:** 13 clearings connected by paths, some of which cross a river. Each clearing is a meadow, marsh, or grove and has slots for buildings.
- **Ruling:** whoever has the most pieces (critters plus buildings) in a clearing rules it. A tie means nobody does.
- **Seasons:** the season changes every round, and several factions score extra for the season's terrain.
- **Turns:** each turn runs in three phases:
  - **Dawn:** your faction gets its boost (stone, new rabbits, actions, or coins)
  - **Day:** move, attack, build, recruit, and play cards
  - **Dusk:** score renown your faction's way, draw cards, and discard down to 5
- **Battle:** each side rolls one die per critter (up to 3), and every 4 or higher is a hit. Hits remove critters first, then buildings.
- **Cards:** cards pay terrain costs and have effects such as Rally, Forage, and Ambush. An Ambush defends you automatically when you're attacked.

The full rules are under **How to play** in the game.

## How It's Built

Thornwood is a React app written in TypeScript and built with Vite, in the `app/` folder.

- **Game engine (`app/src/rules/engine.js`):** all the rules, battles, scoring, and turn order in one plain JavaScript file. The app imports it through `app/src/game/engine.ts`.
- **AI opponents (`app/src/rules/ai.js`):** the AI scores every legal move and picks the best one. Easy and Medium add random mistakes on top, so Hard is the AI at full strength.
- **Interface (`app/src/`):** React components for the map, hand, panels, and guide, with game state kept in a zustand store.
- **Online play:** each game is one document in Firebase Firestore, keyed by its room code. All players listen for live updates, and players sign in anonymously behind the scenes, so nobody needs an account.
- **Fair seating:** when two people join at the same moment, a Firestore transaction gives each seat a short lease so they can't both take the same one.
- **Security rules (`firestore.rules`):** only signed-in visitors can read or write games, and only at valid 4-letter room codes.
- **3D view:** the 3D style draws the board with [three.js](https://threejs.org), loaded only when someone picks it. It follows the same game state as the 2D map, and you click clearings in 3D just as you would on the map.
- **Art:** the Artistic and 3D styles use ink-and-marker art drawn with Recraft, stored in `app/src/assets/ink/`. Sources and the scripts that made the textures are in `art/recraft/`.

## Run It Locally

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
git clone https://github.com/brandonchanfennimore/thornwood.git
cd thornwood/app
npm install
npm run dev
```

Then open http://localhost:5180. Solo play works right away. Online play uses the Firebase project set in `app/src/net/rooms.ts`.

## Put It on the Web

1. In the [Firebase console](https://console.firebase.google.com), create a project and add a web app.
2. Under **Authentication**, turn on the **Anonymous** sign-in method.
3. Create a **Firestore** database, then paste the contents of `firestore.rules` into its **Rules** tab and publish.
4. Copy your web app's config into `app/src/net/rooms.ts`. These values are meant to be public. The Firestore rules are what protect the data.
5. Run `npm run build` in `app/`, then deploy the `app/dist/` folder to [Vercel](https://vercel.com) (or any static host). On Vercel, set the project's root directory to `app`.

## Project Structure

```
app/
  src/game/           Engine wrapper, map drawing, store, ink art lists
  src/ui/             React components
  src/net/rooms.ts    Online rooms in Firestore
  src/rules/          Game rules (engine.js) and AI opponents (ai.js)
  src/assets/         Sprites and ink art
firestore.rules       Database security rules
art/recraft/          Art sources and texture scripts
3d/                   Blender model of the board, with renders
docs/screenshots/     Images used in this README
```

## License

MIT
