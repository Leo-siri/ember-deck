// cards.js — the Ember Deck card pool (26 cards) and relic pool (8 relics).
// Cards are data, not code: battle.js interprets the `fx` effect list, so a new
// card is one row here. Effect keys: dmg, hits, block, draw, energy, vulnerable,
// weak, strength, plated, heal, selfDmg, addShards, exhaust (card leaves the
// battle), aoe (hits every enemy), bonusVsVulnerable (extra damage payoff).
// `plus` holds the upgraded numbers shown after a rest-site upgrade.

export const CARD_POOL = [
  // ---- starter deck staples ----
  { id: 'strike', name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', icon: '🗡️',
    text: 'Deal 6 damage.', fx: { dmg: 6 }, plus: { dmg: 9 } },
  { id: 'defend', name: 'Ashen Guard', cost: 1, type: 'skill', rarity: 'starter', icon: '🛡️',
    text: 'Gain 5 Block.', fx: { block: 5 }, plus: { block: 8 } },
  { id: 'jab', name: 'Spark Jab', cost: 0, type: 'attack', rarity: 'starter', icon: '✨',
    text: 'Deal 4 damage.', fx: { dmg: 4 }, plus: { dmg: 6 } },

  // ---- common attacks: cheap hits that love Strength and Vulnerable ----
  { id: 'twin', name: 'Twin Sparks', cost: 1, type: 'attack', rarity: 'common', icon: '🔥',
    text: 'Deal 4 damage twice.', fx: { dmg: 4, hits: 2 }, plus: { dmg: 5, hits: 2 } },
  { id: 'lance', name: 'Cinder Lance', cost: 1, type: 'attack', rarity: 'common', icon: '🏹',
    text: 'Deal 8 damage. Apply 1 Vulnerable.', fx: { dmg: 8, vulnerable: 1 }, plus: { dmg: 10, vulnerable: 2 } },
  { id: 'riposte', name: 'Riposte', cost: 1, type: 'attack', rarity: 'common', icon: '⚔️',
    text: 'Deal 5 damage. Gain 5 Block.', fx: { dmg: 5, block: 5 }, plus: { dmg: 7, block: 7 } },
  { id: 'scatter', name: 'Scatter Sparks', cost: 1, type: 'attack', rarity: 'common', icon: '🎇',
    text: 'Deal 3 damage. Add 2 Spark Shards to your hand.', fx: { dmg: 3, addShards: 2 }, plus: { dmg: 4, addShards: 3 } },
  { id: 'shard', name: 'Spark Shard', cost: 0, type: 'attack', rarity: 'token', icon: '💥',
    text: 'Deal 3 damage. Exhaust.', fx: { dmg: 3, exhaust: true }, plus: { dmg: 5, exhaust: true } },

  // ---- common skills: block, draw, energy — the combo glue ----
  { id: 'veil', name: 'Smoke Veil', cost: 1, type: 'skill', rarity: 'common', icon: '🌫️',
    text: 'Gain 7 Block. Apply 1 Weak.', fx: { block: 7, weak: 1 }, plus: { block: 10, weak: 1 } },
  { id: 'hands', name: 'Quick Hands', cost: 1, type: 'skill', rarity: 'common', icon: '🃏',
    text: 'Draw 2 cards.', fx: { draw: 2 }, plus: { draw: 3 } },
  { id: 'kindle', name: 'Kindle', cost: 0, type: 'skill', rarity: 'common', icon: '🕯️',
    text: 'Gain 1 Energy. Exhaust.', fx: { energy: 1, exhaust: true }, plus: { energy: 2, exhaust: true } },
  { id: 'expose', name: 'Expose the Ash', cost: 1, type: 'skill', rarity: 'common', icon: '🎯',
    text: 'Apply 2 Vulnerable. Draw 1 card.', fx: { vulnerable: 2, draw: 1 }, plus: { vulnerable: 3, draw: 1 } },
  { id: 'soot', name: 'Choking Soot', cost: 1, type: 'skill', rarity: 'common', icon: '☁️',
    text: 'Apply 2 Weak to ALL enemies.', fx: { weak: 2, aoe: true }, plus: { weak: 3, aoe: true } },
  { id: 'bulwark', name: 'Obsidian Bulwark', cost: 2, type: 'skill', rarity: 'common', icon: '🧱',
    text: 'Gain 12 Block.', fx: { block: 12 }, plus: { block: 16 } },

  // ---- uncommon: payoffs and engines ----
  { id: 'heavy', name: 'Heavy Cinder', cost: 2, type: 'attack', rarity: 'uncommon', icon: '☄️',
    text: 'Deal 15 damage.', fx: { dmg: 15 }, plus: { dmg: 20 } },
  { id: 'wave', name: 'Flame Wave', cost: 2, type: 'attack', rarity: 'uncommon', icon: '🌊',
    text: 'Deal 9 damage to ALL enemies.', fx: { dmg: 9, aoe: true }, plus: { dmg: 12, aoe: true } },
  { id: 'stoke', name: 'Stoke the Fire', cost: 1, type: 'power', rarity: 'uncommon', icon: '💪',
    text: 'Gain 2 Strength. Every hit burns hotter.', fx: { strength: 2 }, plus: { strength: 3 } },
  { id: 'armor', name: 'Ashen Armor', cost: 1, type: 'power', rarity: 'uncommon', icon: '🐢',
    text: 'At the start of your turn, gain 3 Block.', fx: { plated: 3 }, plus: { plated: 4 } },
  { id: 'breath', name: 'Deep Breath', cost: 0, type: 'skill', rarity: 'uncommon', icon: '🌬️',
    text: 'Draw 2 cards. Exhaust.', fx: { draw: 2, exhaust: true }, plus: { draw: 3, exhaust: true } },
  { id: 'blood', name: 'Blood Ember', cost: 0, type: 'skill', rarity: 'uncommon', icon: '🩸',
    text: 'Lose 3 HP. Gain 2 Energy. Draw 1 card.', fx: { selfDmg: 3, energy: 2, draw: 1 }, plus: { selfDmg: 2, energy: 2, draw: 2 } },
  { id: 'wind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', icon: '🍃',
    text: 'Heal 5 HP. Gain 5 Block. Exhaust.', fx: { heal: 5, block: 5, exhaust: true }, plus: { heal: 8, block: 7, exhaust: true } },
  { id: 'fuel', name: 'Fuel the Fire', cost: 1, type: 'skill', rarity: 'uncommon', icon: '⛽',
    text: 'Gain 2 Energy. Draw 1 card. Exhaust.', fx: { energy: 2, draw: 1, exhaust: true }, plus: { energy: 2, draw: 2, exhaust: true } },

  // ---- rare finishers ----
  { id: 'storm', name: 'Cinder Storm', cost: 3, type: 'attack', rarity: 'rare', icon: '🌋',
    text: 'Deal 13 damage to ALL enemies. Apply 1 Vulnerable to ALL.', fx: { dmg: 13, aoe: true, vulnerable: 1 }, plus: { dmg: 17, aoe: true, vulnerable: 2 } },
  { id: 'flare', name: 'Final Flare', cost: 2, type: 'attack', rarity: 'rare', icon: '🌟',
    text: 'Deal 14 damage. +12 more if the enemy is Vulnerable.', fx: { dmg: 14, bonusVsVulnerable: 12 }, plus: { dmg: 18, bonusVsVulnerable: 16 } },
  { id: 'barrage', name: 'Ember Barrage', cost: 2, type: 'attack', rarity: 'rare', icon: '🎆',
    text: 'Deal 3 damage 4 times. Strength applies to every hit.', fx: { dmg: 3, hits: 4 }, plus: { dmg: 4, hits: 4 } },
  { id: 'heart', name: 'Heart of the Forge', cost: 2, type: 'power', rarity: 'rare', icon: '❤️‍🔥',
    text: 'Gain 3 Strength and 2 Plated Armor.', fx: { strength: 3, plated: 2 }, plus: { strength: 4, plated: 3 } },
];

const CARD_BY_ID = new Map(CARD_POOL.map((card) => [card.id, card]));

export function cardDef(id) {
  return CARD_BY_ID.get(id);
}

/** The numbers a concrete deck copy uses (upgraded copies read `plus`). */
export function cardFx(instance) {
  const def = cardDef(instance.id);
  return instance.upgraded ? { ...def.fx, ...def.plus } : def.fx;
}

export function cardName(instance) {
  const def = cardDef(instance.id);
  return instance.upgraded ? `${def.name}+` : def.name;
}

/** Upgraded card text, regenerated from the effect list so numbers stay honest. */
export function cardText(instance) {
  const def = cardDef(instance.id);
  if (!instance.upgraded) return def.text;
  const fx = cardFx(instance);
  const parts = [];
  if (fx.selfDmg) parts.push(`Lose ${fx.selfDmg} HP.`);
  if (fx.dmg) parts.push(`Deal ${fx.dmg} damage${fx.hits > 1 ? ` ${fx.hits} times` : ''}${fx.aoe ? ' to ALL enemies' : ''}.`);
  if (fx.bonusVsVulnerable) parts.push(`+${fx.bonusVsVulnerable} more if Vulnerable.`);
  if (fx.block) parts.push(`Gain ${fx.block} Block.`);
  if (fx.vulnerable) parts.push(`Apply ${fx.vulnerable} Vulnerable${fx.aoe ? ' to ALL' : ''}.`);
  if (fx.weak) parts.push(`Apply ${fx.weak} Weak${fx.aoe ? ' to ALL' : ''}.`);
  if (fx.strength) parts.push(`Gain ${fx.strength} Strength.`);
  if (fx.plated) parts.push(`Gain ${fx.plated} Plated Armor.`);
  if (fx.energy) parts.push(`Gain ${fx.energy} Energy.`);
  if (fx.draw) parts.push(`Draw ${fx.draw} card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.heal) parts.push(`Heal ${fx.heal} HP.`);
  if (fx.addShards) parts.push(`Add ${fx.addShards} Spark Shards to your hand.`);
  if (fx.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

/** The 10-card starter deck: strikes, guards, and two free jabs to learn tempo. */
export function starterDeckIds() {
  return ['strike', 'strike', 'strike', 'strike', 'defend', 'defend', 'defend', 'defend', 'jab', 'jab'];
}

/** Cards that can appear as rewards / in shops (never starters or tokens). */
export function rewardPool() {
  return CARD_POOL.filter((card) => ['common', 'uncommon', 'rare'].includes(card.rarity));
}

export function cardPrice(def, rng) {
  const base = { common: 48, uncommon: 72, rare: 118 }[def.rarity] ?? 50;
  return base + Math.floor(rng() * 17) - 8;
}

// ---- relics: passive run-long perks from elites, treasure and shops ----
export const RELIC_POOL = [
  { id: 'bell', name: 'Bronze Bell', icon: '🔔', text: 'Start each battle with 8 Block.' },
  { id: 'boots', name: 'Swift Boots', icon: '🥾', text: 'Draw 1 extra card on turn 1.' },
  { id: 'pouch', name: 'Kindling Pouch', icon: '👝', text: 'Gain 1 extra Energy on turn 1.' },
  { id: 'thorn', name: 'Iron Thorn', icon: '🌵', text: 'Attackers take 3 damage back.' },
  { id: 'tooth', name: 'Gold Tooth', icon: '🦷', text: 'Gain 25% more gold from battles.' },
  { id: 'coin', name: 'Lucky Coin', icon: '🪙', text: 'Shop prices are 20% lower.' },
  { id: 'feather', name: 'Phoenix Feather', icon: '🪶', text: 'Revive once at 30% HP instead of dying.' },
  { id: 'heart-relic', name: 'Ember Heart', icon: '🧡', text: 'Max HP +12. Heal 12 now.' },
];

export function relicDef(id) {
  return RELIC_POOL.find((relic) => relic.id === id);
}
