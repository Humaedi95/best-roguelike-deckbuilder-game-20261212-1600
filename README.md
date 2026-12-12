# 🔥 Emberdeep Delve — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Humaedi95/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Humaedi95/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

An original roguelike deckbuilder built for the make.fun
**"Make the best roguelike deckbuilder game"** bounty. You are the Lantern
Keeper, descending into the Emberdeep — a mine of living coal and spiteful
sparks. Fight turn-based card battles, read each enemy's intent before it
acts, pick your path across a branching map of rooms, and slay the Ember
Queen at the bottom to end the run.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# → http://localhost:8080
```

- **Each turn:** gain 3 energy, draw 5 cards
- **Play a card:** click it, or press keys 1–0; click an enemy first to aim at it
- **End turn:** click END TURN, or press Space — then every enemy acts on the
  intent it showed you (attack number, block, buff, or debuff)
- **After a fight:** choose 1 of 3 new cards to add to your deck, earn gold
- **Map:** pick your next room — combat, elite, rest (heal or upgrade a card),
  treasure, shop, and finally the boss. Beat the boss to win the run; fall to
  0 HP and the run ends
- **Build plans:** Weak and Vulnerable debuffs, Strength powers, card draw,
  energy gain, and double-damage combos — every run draws differently
- **Sound:** tiny synthesised WebAudio blips, no sound files — press M to mute

## Structure

| File | Job |
| --- | --- |
| `game/index.html` | The page: canvas + module entry |
| `game/src/main.js` | Bootstrap, game loop, screens, input wiring |
| `game/src/random.js` | Seeded RNG (deterministic runs and shots) |
| `game/src/cards.js` | Card pool: definitions, costs, upgrades, text |
| `game/src/enemies.js` | Enemy pool: stats, moves, intent rolls |
| `game/src/map.js` | Branching node map generation |
| `game/src/combat.js` | Turn engine: energy, draw, damage, intents |
| `game/src/run.js` | Run state: HP, gold, deck, rooms, rewards, shop |
| `game/src/render.js` | All drawing: combat, map, cards, screens |
| `game/src/input.js` | Keyboard + mouse intents |
| `game/src/audio.js` | Synthesised WebAudio effects |
| `game/src/shots.js` | Staged screenshot scenes (real play states) |
| `main.ts` | make.fun hand-in: copies `game/` + `screenshots/`, writes `dossier.json` |
| `vendor/makefun-game.ts` | make.fun dossier library (kit copy, unchanged) |

No build step, no network requests, no external assets — every file the game
loads lives under `game/`.

## Screenshots

`shots.json` lists the four staged scenes (`?shot=combat|map|boss|end`);
each one is a real frame of the game running in a browser.

## License

MIT © 2026 A HUMAEDI — see [LICENSE](LICENSE).
