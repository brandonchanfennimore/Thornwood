# Graph Report - thornwood  (2026-11-27)

## Corpus Check
- 8 files · ~2,282,245 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 531 nodes · 1135 edges · 26 communities (23 shown, 3 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 68 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- React App Store and UI
- Map Art and Board
- Legacy Vanilla UI (app.js)
- App Dependencies
- Game State Types
- Legacy Engine (engine.js)
- Engine API (TS)
- Old Self-hosted Server
- Web Build and Entry Pages
- Build Script
- Old Self-hosted Client
- TypeScript Config
- Root Package Config
- Online Rooms and Hosting
- Core Game Rules
- Art Texture Scripts
- Eight Factions
- Battle Dice
- Artifact Template
- Turn Flow and Deck
- Visual Styles and 3D
- AI Scoring (ai.js)
- AI Opponents

## God Nodes (most connected - your core abstractions)
1. `Web Build (index.html)` - 56 edges
2. `useGame` - 38 edges
3. `GameStore` - 22 edges
4. `Faction` - 21 edges
5. `EngineAPI` - 17 edges
6. `Emblem()` - 17 edges
7. `playStep()` - 17 edges
8. `Board3D()` - 15 edges
9. `App()` - 14 edges
10. `E` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Web Build (index.html)` --semantically_similar_to--> `claude.ai Artifact Build (thornwood.html)`  [INFERRED] [semantically similar]
  web/index.html → artifact/thornwood.html
- `Older Self-Hosted Page` --semantically_similar_to--> `Web Build (index.html)`  [INFERRED] [semantically similar]
  public/index.html → web/index.html
- `makeDb()` --implements--> `window.claude.use db/user storage`  [INFERRED]
  web/index.html → artifact/thornwood.html
- `app/index.html (React/Vite entry)` --conceptually_related_to--> `Web Build (index.html)`  [AMBIGUOUS]
  app/index.html → web/index.html
- `Web Build (index.html)` --references--> `Vercel Hosting`  [EXTRACTED]
  web/index.html → README.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **AI turn decision flow** — web_index_kickai, web_index_chooseaction, web_index_listactions, web_index_scoreaction, web_index_doact [INFERRED 0.85]
- **Online room flow** — web_index_boot, web_index_makedb, web_index_openroom, web_index_joinroom, web_index_seatop, web_index_receive, readme_firestore [INFERRED 0.85]
- **Single-file build pipeline** — artifact_build, artifact_template_page, artifact_template_engine_slot, artifact_template_ai_slot, artifact_template_app_slot, web_index_page, artifact_thornwood_page [INFERRED 0.95]

## Communities (26 total, 3 thin omitted)

### Community 0 - "React App Store and UI"
Cohesion: 0.06
Nodes (78): App(), boardBg(), Action, AI, Card, CardType, E, FactionDef (+70 more)

### Community 1 - "Map Art and Board"
Cohesion: 0.06
Nodes (49): curve(), EDGE, MAP_H, MAP_W, MAP_X, MAP_Y, Palette, PALETTES (+41 more)

### Community 2 - "Legacy Vanilla UI (app.js)"
Cohesion: 0.10
Nodes (51): applyStyle(), banner(), bigCard(), buildTutorial(), cardEl(), clickRegion(), curve(), dayBanner() (+43 more)

### Community 3 - "App Dependencies"
Cohesion: 0.06
Nodes (33): dependencies, firebase, @floating-ui/react, motion, react, react-dom, three, zustand (+25 more)

### Community 4 - "Game State Types"
Cohesion: 0.10
Nodes (21): Token, Battle, Faction, Level, State, FeedItem, Flight, GameStore (+13 more)

### Community 5 - "Legacy Engine (engine.js)"
Cohesion: 0.16
Nodes (27): apply(), battle(), buildDeck(), canPay(), chorus(), costCard(), draw(), endTurn() (+19 more)

### Community 6 - "Engine API (TS)"
Cohesion: 0.07
Nodes (9): EngineAPI, CARDS, DRAW1, DUSK_END, FactionGuide, FIGHT, MOVE, PHASES (+1 more)

### Community 7 - "Old Self-hosted Server"
Cohesion: 0.10
Nodes (15): AI, AI_NAMES, broadcast(), crypto, E, fs, http, lobbyView() (+7 more)

### Community 8 - "Web Build and Entry Pages"
Cohesion: 0.15
Nodes (16): /src/main.tsx entry module, app/index.html (React/Vite entry), drawTerrain(), flyPieces(), Web Build (index.html), playStep(), pump(), receive() (+8 more)

### Community 9 - "Build Script"
Cohesion: 0.12
Nodes (10): ai, app, art, engine, fs, p, root, tpl (+2 more)

### Community 10 - "Old Self-hosted Client"
Cohesion: 0.30
Nodes (13): btn(), connect(), doAct(), enter(), get(), post(), regionActs(), render() (+5 more)

### Community 11 - "TypeScript Config"
Cohesion: 0.14
Nodes (13): compilerOptions, allowJs, isolatedModules, jsx, lib, module, moduleResolution, noEmit (+5 more)

### Community 12 - "Root Package Config"
Cohesion: 0.17
Nodes (11): description, engines, node, license, main, name, scripts, build (+3 more)

### Community 13 - "Online Rooms and Hosting"
Cohesion: 0.25
Nodes (10): Anonymous Sign-in, Firebase Firestore, Firestore Security Rules, Online Multiplayer Rooms, Vercel Hosting, boot(), joinRoom(), makeDb() (+2 more)

### Community 14 - "Core Game Rules"
Cohesion: 0.18
Nodes (7): Cards and Ambush, Thornwood Game, Built-in Tutorial, buildTutorial(), openTutorial(), renderTut(), ruler()

### Community 15 - "Art Texture Scripts"
Cohesion: 0.31
Nodes (3): tile_blur(), blur(), save()

### Community 16 - "Eight Factions"
Cohesion: 0.20
Nodes (10): 8 Asymmetric Factions, Badger Clans, Fox Raiders, Frog Chorus, Hedgehog Hollows, Mole Delvers, Otter Company, Owl Parliament (+2 more)

### Community 17 - "Battle Dice"
Cohesion: 0.20
Nodes (9): battle(), canPay(), dice(), doAct(), kickAI(), pay(), removeHits(), save() (+1 more)

### Community 18 - "Artifact Template"
Cohesion: 0.25
Nodes (6): /*AI*/ placeholder, /*APP*/ placeholder, /*ENGINE*/ placeholder, Artifact Template Page, window.claude.use db/user storage, claude.ai Artifact Build (thornwood.html)

### Community 19 - "Turn Flow and Deck"
Cohesion: 0.29
Nodes (7): buildDeck(), endTurn(), newGame(), nextTurn(), shuffle(), startTurn(), turnBanner()

### Community 20 - "Visual Styles and 3D"
Cohesion: 0.40
Nodes (5): 3D View (three.js), Visual Styles (Simple/Artistic/3D), applyStyle(), init3D(), set3D()

### Community 21 - "AI Scoring (ai.js)"
Cohesion: 0.67
Nodes (5): chooseAction(), dice(), enemyNear(), moveCount(), scoreAction()

### Community 22 - "AI Opponents"
Cohesion: 0.67
Nodes (3): chooseAction(), listActions(), scoreAction()

## Ambiguous Edges - Review These
- `app/index.html (React/Vite entry)` → `Web Build (index.html)`  [AMBIGUOUS]
  app/index.html · relation: conceptually_related_to

## Knowledge Gaps
- **118 isolated node(s):** `Palette`, `Pt`, `View`, `MapChoice`, `FactionGuide` (+113 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 180 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `app/index.html (React/Vite entry)` and `Web Build (index.html)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **Why does `Web Build (index.html)` connect `Web Build and Entry Pages` to `Legacy Engine (engine.js)`, `Build Script`, `Online Rooms and Hosting`, `Core Game Rules`, `Eight Factions`, `Battle Dice`, `Artifact Template`, `Turn Flow and Deck`, `Visual Styles and 3D`, `AI Opponents`?**
  _High betweenness centrality (0.170) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `Web Build (index.html)` (e.g. with `Older Self-Hosted Page` and `Artifact Template Page`) actually correct?**
  _`Web Build (index.html)` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `Palette`, `Pt`, `View` to the rest of the system?**
  _118 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `React App Store and UI` be split into smaller, more focused modules?**
  _Cohesion score 0.05750560119492158 - nodes in this community are weakly interconnected._
- **Why does `EngineAPI` connect `Engine API (TS)` to `React App Store and UI`?**
  _High betweenness centrality (0.053) - this node is a cross-community bridge._
- **Should `Map Art and Board` be split into smaller, more focused modules?**
  _Cohesion score 0.06487434248977206 - nodes in this community are weakly interconnected._