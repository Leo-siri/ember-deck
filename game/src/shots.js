// shots.js — staged scenes for screenshots: ?shot=play|start|end|shop.
// Each scene builds a real mid-run state through the same run/battle builders
// the game uses, then poses it (a raised card, damage floaters, a lit map
// path) so a headless browser captures the game at its most complete.
// Nothing here is a mock: every pixel is the game's own rendering.

import { spawnEnemy } from './battle.js';
import { createRun, grantRelic, makeInstance } from './run.js';

function dressedRun(seed, { hp, gold, extraCards, relics, floorLabel }) {
  const { run, rng } = createRun(seed);
  run.hp = hp;
  run.gold = gold;
  run.floorLabel = floorLabel;
  for (const id of extraCards) run.deck.push(makeInstance(run, id));
  for (const id of relics) grantRelic(run, id);
  run.hp = hp; // Ember Heart would have healed; the scene wants this exact HP
  return { run, rng };
}

/** ?shot=play — mid-elite-fight: hand, energy, intents, block, combo log. */
function shotPlay() {
  const { run, rng } = dressedRun(7, {
    hp: 54, gold: 137,
    extraCards: ['twin', 'lance', 'stoke', 'expose', 'hands', 'wave'],
    relics: ['bell', 'boots', 'thorn'],
    floorLabel: 'Floor 5 / 9 — Elite',
  });
  const knight = spawnEnemy(rng, 'knight', 4);
  knight.hp = 41; knight.maxHp = 72; knight.strength = 1; knight.vulnerable = 2; knight.moveIndex = 0;
  const imp = spawnEnemy(rng, 'imp', 4);
  imp.hp = 18; imp.maxHp = 27; imp.moveIndex = 1;
  const hand = ['twin', 'flare', 'defend', 'kindle', 'hands'].map((id) => makeInstance(run, id));
  const battle = {
    roomType: 'elite', row: 4, turn: 3, over: false, won: false,
    enemies: [knight, imp],
    drawPile: Array.from({ length: 7 }, () => makeInstance(run, 'strike')),
    hand,
    discard: Array.from({ length: 4 }, () => makeInstance(run, 'defend')),
    exhausted: [makeInstance(run, 'expose')],
    energy: 2, maxEnergy: 3, heroBlock: 11, strength: 2, plated: 0, heroWeak: 0, log: [],
  };
  return {
    screen: 'battle', run, rng, battle, raisedIndex: 1,
    log: 'Knight is Vulnerable: Twin Sparks hits (4+2)×1.5 twice. But he strikes for 14 — block, or finish him?',
    floaters: [
      { kind: 'dmg', target: knight.uid, amount: 16 },
      { kind: 'block', target: 'hero', amount: 11 },
    ],
  };
}

/** ?shot=start — the climb map mid-run: lit path behind, choices ahead. */
function shotStart() {
  const { run, rng } = dressedRun(11, {
    hp: 61, gold: 88,
    extraCards: ['twin', 'veil', 'hands', 'heavy'],
    relics: ['bell', 'tooth'],
    floorLabel: 'Floor 4 / 9 — choose your road',
  });
  let node = run.map.rows[0][1];
  for (let step = 0; step < 4 && node; step++) {
    node.visited = true;
    run.currentId = node.id;
    node = run.map.byId.get(node.next[0]);
  }
  return { screen: 'map', run, rng };
}

/** ?shot=end — post-elite reward: gold, a relic, and a 1-of-3 card pick. */
function shotEnd() {
  const { run, rng } = dressedRun(23, {
    hp: 48, gold: 156,
    extraCards: ['twin', 'expose', 'stoke', 'wave', 'veil'],
    relics: ['bell', 'boots', 'thorn'],
    floorLabel: 'Floor 6 / 9 — Elite slain',
  });
  return {
    screen: 'reward', run, rng,
    reward: { gold: 47, relicId: 'pouch', choices: ['storm', 'flare', 'heart'], roomType: 'elite' },
  };
}

/** ?shot=shop — the merchant: priced cards, a relic, card removal. */
function shotShop() {
  const { run, rng } = dressedRun(31, {
    hp: 66, gold: 214,
    extraCards: ['twin', 'lance', 'veil', 'hands'],
    relics: ['coin', 'bell'],
    floorLabel: 'Floor 4 / 9 — Shop',
  });
  const stock = {
    cards: [
      { instance: makeInstance(run, 'wave'), price: 58, sold: false },
      { instance: makeInstance(run, 'stoke'), price: 52, sold: false },
      { instance: makeInstance(run, 'flare'), price: 94, sold: false },
      { instance: makeInstance(run, 'blood'), price: 49, sold: false },
    ],
    relic: { id: 'feather', price: 120, sold: false },
    removeUsed: false,
  };
  return { screen: 'shop', run, rng, shop: stock };
}

export function stageShot(name) {
  switch (name) {
    case 'play': return shotPlay();
    case 'start': return shotStart();
    case 'end': return shotEnd();
    case 'shop': return shotShop();
    default: return null;
  }
}
