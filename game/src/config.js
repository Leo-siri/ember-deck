// config.js — Ember Deck tuning constants and the seeded random number generator.
// Every run is reproducible from its seed: map layout, enemy picks, card rewards
// and shuffles all draw from one mulberry32 stream.

export const GAME_TITLE = 'Ember Deck';
export const TAGLINE = 'Climb the ash tower. Build a deck that burns.';

export const HERO = {
  name: 'Ashwalker',
  maxHp: 72,
  startGold: 99,
  energyPerTurn: 3,
  handSize: 5,
};

export const MAP_ROWS = 8;          // climbable rows before the boss row
export const REST_HEAL_FRACTION = 0.3;
export const REMOVE_CARD_PRICE = 75;
export const ELITE_GOLD = [38, 55];
export const BATTLE_GOLD = [14, 26];

/** Deterministic RNG so ?seed= runs and screenshot scenes are stable. */
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng, low, high) {
  return low + Math.floor(rng() * (high - low + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** Fisher-Yates shuffle driven by the run rng (never Math.random in game logic). */
export function shuffle(rng, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
