// run.js — one climb of the ash tower: run state, card instances, relic
// grants, post-battle rewards and shop stock. Battle state lives in
// battle.js; this file owns everything that persists between rooms.

import { BATTLE_GOLD, ELITE_GOLD, HERO, makeRng, pick, randInt, shuffle } from './config.js';
import { RELIC_POOL, cardPrice, rewardPool, starterDeckIds } from './cards.js';
import { generateMap } from './map.js';

/** A fresh run from a seed: starter deck, full HP, a newly generated map. */
export function createRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed,
    hp: HERO.maxHp,
    maxHp: HERO.maxHp,
    gold: HERO.startGold,
    deck: [],
    relics: [],
    map: generateMap(rng),
    currentId: null,
    floorLabel: 'The Ash Tower — pick your first room',
    nextUid: 1,
    cardsPlayed: 0,
    battlesWon: 0,
    featherUsed: false,
  };
  run.deck = starterDeckIds().map((id) => makeInstance(run, id));
  return { run, rng };
}

/** One physical copy of a card in a deck (upgrades belong to the copy). */
export function makeInstance(run, id, upgraded = false) {
  return { uid: run.nextUid++, id, upgraded };
}

export function grantRelic(run, relicId) {
  if (!relicId || run.relics.includes(relicId)) return;
  run.relics.push(relicId);
  if (relicId === 'heart-relic') {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
}

/** A relic the run does not own yet, or null when the pool is exhausted. */
export function randomRelic(run, rng) {
  const unowned = RELIC_POOL.filter((relic) => !run.relics.includes(relic.id));
  return unowned.length ? pick(rng, unowned).id : null;
}

/**
 * Three distinct card choices after a battle, rarity-weighted so rares feel
 * rare: 58% common, 30% uncommon, 12% rare per slot.
 */
export function rewardChoices(rng) {
  const pool = rewardPool();
  const chosen = [];
  while (chosen.length < 3) {
    const roll = rng();
    const rarity = roll < 0.58 ? 'common' : roll < 0.88 ? 'uncommon' : 'rare';
    const candidates = pool.filter((card) => card.rarity === rarity && !chosen.includes(card.id));
    chosen.push(pick(rng, candidates).id);
  }
  return chosen;
}

export function goldReward(run, rng, roomType) {
  const [low, high] = roomType === 'elite' ? ELITE_GOLD : BATTLE_GOLD;
  let gold = randInt(rng, low, high);
  if (run.relics.includes('tooth')) gold = Math.floor(gold * 1.25);
  return gold;
}

/** Shop stock: four cards, one relic, and the card-removal service. */
export function shopStock(run, rng) {
  const discount = run.relics.includes('coin') ? 0.8 : 1;
  const ids = shuffle(rng, rewardPool().map((card) => card.id)).slice(0, 4);
  return {
    cards: ids.map((id) => ({
      instance: makeInstance(run, id),
      price: Math.floor(cardPrice(rewardPool().find((c) => c.id === id), rng) * discount),
      sold: false,
    })),
    relic: (() => {
      const id = randomRelic(run, rng);
      return id ? { id, price: Math.floor(150 * discount), sold: false } : null;
    })(),
    removeUsed: false,
  };
}
