// enemies.js — the ash tower's inhabitants and their intent patterns.
// Each enemy cycles a move list; the NEXT move is always shown above its head
// (icon + number) so the player plans around it before it lands.
// Move kinds: attack (damage), defend (block), buff (strength), hex (weakens
// the hero's next attacks), drain (attack + heal itself).

export const ENEMY_POOL = [
  { id: 'imp', name: 'Cinder Imp', icon: '👹', hp: [24, 30], tier: 'normal',
    moves: [
      { kind: 'attack', value: 7, label: 'Scratch' },
      { kind: 'attack', value: 5, hits: 2, label: 'Double Scratch' },
      { kind: 'buff', value: 2, label: 'Stoke' },
    ] },
  { id: 'sentry', name: 'Ash Sentry', icon: '🗿', hp: [34, 42], tier: 'normal',
    moves: [
      { kind: 'defend', value: 10, label: 'Raise Shield' },
      { kind: 'attack', value: 11, label: 'Slam' },
      { kind: 'attack', value: 8, label: 'Jab' },
    ] },
  { id: 'witch', name: 'Smoke Witch', icon: '🧙', hp: [28, 34], tier: 'normal',
    moves: [
      { kind: 'hex', value: 2, label: 'Choking Hex' },
      { kind: 'attack', value: 9, label: 'Ash Bolt' },
      { kind: 'drain', value: 7, label: 'Siphon' },
    ] },
  { id: 'hound', name: 'Ember Hound', icon: '🐺', hp: [26, 32], tier: 'normal',
    moves: [
      { kind: 'attack', value: 6, hits: 2, label: 'Twin Bite' },
      { kind: 'attack', value: 12, label: 'Lunge' },
      { kind: 'buff', value: 1, label: 'Growl' },
    ] },
  { id: 'golem', name: 'Obsidian Golem', icon: '🦍', hp: [52, 60], tier: 'normal',
    moves: [
      { kind: 'attack', value: 14, label: 'Crush' },
      { kind: 'defend', value: 14, label: 'Harden' },
      { kind: 'attack', value: 9, hits: 2, label: 'Pound Twice' },
    ] },
  { id: 'knight', name: 'Cinder Knight', icon: '♞', hp: [68, 76], tier: 'elite',
    moves: [
      { kind: 'attack', value: 13, label: 'Flame Slash' },
      { kind: 'defend', value: 12, label: 'Guard Stance' },
      { kind: 'attack', value: 7, hits: 3, label: 'Triple Cut' },
      { kind: 'buff', value: 2, label: 'War Cry' },
    ] },
  { id: 'oracle', name: 'Ash Oracle', icon: '🔮', hp: [58, 66], tier: 'elite',
    moves: [
      { kind: 'hex', value: 2, label: 'Withering Gaze' },
      { kind: 'attack', value: 16, label: 'Starfall' },
      { kind: 'drain', value: 10, label: 'Soul Siphon' },
      { kind: 'buff', value: 3, label: 'Dark Insight' },
    ] },
  { id: 'warden', name: 'The Kiln Warden', icon: '👺', hp: [128, 128], tier: 'boss',
    moves: [
      { kind: 'attack', value: 16, label: 'Kiln Slam' },
      { kind: 'defend', value: 16, label: 'Seal the Kiln' },
      { kind: 'attack', value: 8, hits: 3, label: 'Ember Flurry' },
      { kind: 'buff', value: 2, label: 'Feed the Fire' },
      { kind: 'attack', value: 22, label: 'INFERNO' },
    ] },
];

export function enemyDef(id) {
  return ENEMY_POOL.find((enemy) => enemy.id === id);
}

/** Icon + short text for an intent bubble: readable before the hit lands. */
export function intentDisplay(move, strength) {
  if (!move) return { icon: '…', text: '' };
  switch (move.kind) {
    case 'attack': {
      const perHit = move.value + strength;
      return { icon: '⚔️', text: move.hits > 1 ? `${perHit}×${move.hits}` : `${perHit}`, verb: 'ATTACK' };
    }
    case 'drain':
      return { icon: '🩸', text: `${move.value + strength}`, verb: 'DRAIN' };
    case 'defend':
      return { icon: '🛡️', text: `${move.value}`, verb: 'DEFEND' };
    case 'buff':
      return { icon: '⬆️', text: `STR +${move.value}`, verb: 'BUFF' };
    case 'hex':
      return { icon: '💀', text: `Weak ${move.value}`, verb: 'HEX' };
    default:
      return { icon: '❓', text: '', verb: '' };
  }
}

/** Which enemies wait in a room, scaled by how high the climb has gone. */
export function encounterFor(rng, roomType, row) {
  const normals = ENEMY_POOL.filter((e) => e.tier === 'normal');
  const elites = ENEMY_POOL.filter((e) => e.tier === 'elite');
  const pickFrom = (list) => list[Math.floor(rng() * list.length)].id;
  if (roomType === 'boss') return ['warden'];
  if (roomType === 'elite') return rng() < 0.45 ? [pickFrom(elites), 'imp'] : [pickFrom(elites)];
  if (row <= 1) return [pickFrom(normals.slice(0, 3))];
  if (row <= 3) return rng() < 0.5 ? [pickFrom(normals)] : [pickFrom(normals.slice(0, 4)), pickFrom(normals.slice(0, 4))];
  return rng() < 0.35
    ? [pickFrom(normals), pickFrom(normals)]
    : [pickFrom(normals), pickFrom(normals.slice(0, 4)), pickFrom(normals.slice(0, 3))];
}
