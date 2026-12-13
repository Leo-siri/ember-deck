# 🔥 Ember Deck — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Leo-siri/ember-deck/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Leo-siri/ember-deck/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Climb the ash tower. Build a deck that burns.**

Ember Deck is a complete roguelike deckbuilder that runs as plain static files
in desktop Chrome — no build step, no network requests, keyboard + mouse.

## How to play

- **The climb:** eight rows of branching rooms (⚔️ battle, 💀 elite, 🔥 rest,
  🛒 shop, 🎁 treasure) lead to one summit boss, **the Kiln Warden**. Glowing
  rooms are reachable; every road choice trades safety against deck power.
- **Combat:** 3 Energy per turn, draw 5, click a card to play it (click an
  enemy to target when a card needs one). Draw pile, discard pile, Block,
  Strength, Vulnerable (+50% damage taken) and Weak (−25% attacks) all behave
  the way the card text says.
- **Read the intent:** every enemy telegraphs its next move above its head —
  ⚔️ 14 ATTACK, 🛡️ 10 DEFEND, ⬆️ STR +2 BUFF, 💀 HEX — so each turn is a plan,
  not a guess.
- **Deckbuilding:** draft 1 of 3 cards after every fight (or skip to stay
  lean), buy cards and relics at the shop, pay to remove a card, rest to heal
  30% or upgrade a card forever. Elites and treasure grant passive relics.
- **Combos:** 26 cards built to combine — *Expose the Ash* → *Twin Sparks* /
  *Final Flare*, *Stoke the Fire* → *Ember Barrage*, *Kindle* + *Quick Hands*
  to keep the turn going, *Scatter Sparks* for free 0-cost hits.
- **Keys:** `1–9` play a card · `E` / `Space` end turn · `D` view deck ·
  `M` view map · `Esc` cancel. Add `?seed=123` for a reproducible run.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

…or serve `game/` with any static HTTP server and open `game/index.html`.
Screenshot scenes are built in: `?shot=play`, `?shot=start`, `?shot=end`,
`?shot=shop` pose real mid-run states for capture (see `shots.json`).

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | Page shell |
| `game/style.css` | Ember look: cards, intents, map, floaters |
| `game/src/config.js` | Tuning constants + seeded RNG |
| `game/src/cards.js` | 26-card pool + 8 relics, as data |
| `game/src/enemies.js` | 8 enemies, intent patterns, encounters |
| `game/src/map.js` | Branching room-map generation |
| `game/src/battle.js` | Turn combat: energy, piles, statuses, intents resolve |
| `game/src/run.js` | Run state, rewards, shop stock |
| `game/src/render.js` | DOM builders: HUD, cards, enemies, map |
| `game/src/shots.js` | Staged `?shot=` screenshot scenes |
| `game/src/main.js` | Screen state machine + input |
| `main.ts` | Hands the game in: copies `game/` + `screenshots/`, writes the dossier |

MIT licensed. Original names, art (CSS + emoji medallions) and design.
