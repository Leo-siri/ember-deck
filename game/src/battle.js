// battle.js — turn-based card combat: energy, hand, draw/discard piles,
// block, Strength, Vulnerable, Weak, and enemies acting on shown intents.
// Pure logic over plain state objects; render.js draws, main.js wires input.
// Every action returns an event list ({kind, target, amount, text}) that the
// renderer turns into floating damage numbers and the battle log.

import { HERO, randInt, shuffle } from './config.js';
import { cardDef, cardFx, cardName } from './cards.js';
import { enemyDef, encounterFor } from './enemies.js';

let enemyUid = 1;

export function spawnEnemy(rng, defId, row) {
  const def = enemyDef(defId);
  const hp = randInt(rng, def.hp[0], def.hp[1]) + (def.tier === 'normal' ? row * 2 : 0);
  return {
    uid: enemyUid++, defId, name: def.name, icon: def.icon, tier: def.tier,
    hp, maxHp: hp, block: 0, strength: 0, vulnerable: 0, weak: 0,
    moveIndex: def.tier === 'boss' ? 0 : randInt(rng, 0, def.moves.length - 1),
  };
}

export function currentIntent(enemy) {
  return enemyDef(enemy.defId).moves[enemy.moveIndex % enemyDef(enemy.defId).moves.length];
}

/** Set up a battle: shuffle the run deck into a draw pile, spawn the room. */
export function startBattle(run, rng, roomType, row) {
  const battle = {
    roomType, row, turn: 0, over: false, won: false,
    enemies: encounterFor(rng, roomType, row).map((id) => spawnEnemy(rng, id, row)),
    drawPile: shuffle(rng, run.deck.map((card) => ({ ...card }))),
    hand: [], discard: [], exhausted: [],
    energy: 0, maxEnergy: HERO.energyPerTurn,
    heroBlock: run.relics.includes('bell') ? 8 : 0,
    strength: 0, plated: 0, heroWeak: 0,
    log: [],
  };
  return battle;
}

export function aliveEnemies(battle) {
  return battle.enemies.filter((enemy) => enemy.hp > 0);
}

export function drawCards(run, battle, rng, count) {
  const events = [];
  for (let i = 0; i < count; i++) {
    if (battle.drawPile.length === 0) {
      if (battle.discard.length === 0) break;
      battle.drawPile = shuffle(rng, battle.discard);
      battle.discard = [];
      events.push({ kind: 'info', text: 'Discard pile shuffled into the draw pile.' });
    }
    battle.hand.push(battle.drawPile.pop());
  }
  return events;
}

/** Start of the hero's turn: block resets, plated armor pays out, draw up. */
export function beginPlayerTurn(run, battle, rng) {
  battle.turn += 1;
  battle.heroBlock = battle.plated;
  battle.energy = battle.maxEnergy + (battle.turn === 1 && run.relics.includes('pouch') ? 1 : 0);
  const draw = HERO.handSize + (battle.turn === 1 && run.relics.includes('boots') ? 1 : 0);
  const events = drawCards(run, battle, rng, draw);
  events.push({ kind: 'info', text: `— Turn ${battle.turn}: draw ${draw}, energy ${battle.energy}. Read the intents, then plan.` });
  return events;
}

function damageEnemy(battle, enemy, rawAmount, events) {
  let amount = rawAmount;
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp = Math.max(0, enemy.hp - dealt);
  events.push({
    kind: dealt > 0 ? 'dmg' : 'block', target: enemy.uid, amount: dealt,
    text: blocked > 0 ? `${enemy.name} blocks ${blocked}, takes ${dealt}.` : `${enemy.name} takes ${dealt} damage.`,
  });
  if (enemy.hp === 0) events.push({ kind: 'info', text: `${enemy.name} crumbles to ash!` });
  return dealt;
}

export function damageHero(run, battle, rawAmount, events, sourceName) {
  const blocked = Math.min(battle.heroBlock, rawAmount);
  battle.heroBlock -= blocked;
  const dealt = rawAmount - blocked;
  run.hp -= dealt;
  events.push({
    kind: dealt > 0 ? 'dmg' : 'block', target: 'hero', amount: dealt,
    text: blocked > 0 ? `Block absorbs ${blocked}; you take ${dealt}.` : `${sourceName} hits you for ${dealt}.`,
  });
  if (run.hp <= 0 && run.relics.includes('feather') && !run.featherUsed) {
    run.featherUsed = true;
    run.hp = Math.max(1, Math.floor(run.maxHp * 0.3));
    events.push({ kind: 'heal', target: 'hero', amount: run.hp, text: '🪶 Phoenix Feather flares — you rise from the ash!' });
  }
  return dealt;
}

/** Does this card need the player to pick an enemy first? */
export function cardNeedsTarget(instance) {
  const fx = cardFx(instance);
  return !fx.aoe && Boolean(fx.dmg || fx.vulnerable || fx.weak);
}

export function canAfford(battle, instance) {
  return cardDef(instance.id).cost <= battle.energy;
}

/**
 * Play hand[handIndex] at targetUid (or the first living enemy). Applies the
 * whole effect list — damage with Strength/Vulnerable, block, draw, energy,
 * statuses — and returns events for floaters and the log.
 */
export function playCard(run, battle, rng, handIndex, targetUid) {
  const instance = battle.hand[handIndex];
  if (!instance || battle.over) return [];
  const def = cardDef(instance.id);
  if (!canAfford(battle, instance)) return [{ kind: 'info', text: `Not enough energy for ${def.name}.` }];
  const fx = cardFx(instance);
  const events = [{ kind: 'info', text: `You play ${cardName(instance)}.` }];
  battle.energy -= def.cost;
  battle.hand.splice(handIndex, 1);
  run.cardsPlayed += 1;

  if (fx.selfDmg) {
    run.hp -= fx.selfDmg;
    events.push({ kind: 'dmg', target: 'hero', amount: fx.selfDmg, text: `The ember bites back: lose ${fx.selfDmg} HP.` });
  }
  const targets = fx.aoe
    ? aliveEnemies(battle)
    : [aliveEnemies(battle).find((e) => e.uid === targetUid) ?? aliveEnemies(battle)[0]].filter(Boolean);

  if (fx.dmg) {
    for (const enemy of targets) {
      const hits = fx.hits ?? 1;
      for (let hit = 0; hit < hits && enemy.hp > 0; hit++) {
        let perHit = fx.dmg + battle.strength;
        if (battle.heroWeak > 0) perHit = Math.floor(perHit * 0.75);
        if (hit === 0 && fx.bonusVsVulnerable && enemy.vulnerable > 0) perHit += fx.bonusVsVulnerable;
        damageEnemy(battle, enemy, perHit, events);
      }
    }
  }
  for (const enemy of targets) {
    if (enemy.hp <= 0) continue;
    if (fx.vulnerable) {
      enemy.vulnerable += fx.vulnerable;
      events.push({ kind: 'debuff', target: enemy.uid, amount: fx.vulnerable, text: `${enemy.name} is Vulnerable (+50% damage taken) for ${enemy.vulnerable} turns.` });
    }
    if (fx.weak) {
      enemy.weak += fx.weak;
      events.push({ kind: 'debuff', target: enemy.uid, amount: fx.weak, text: `${enemy.name} is Weak (attacks -25%) for ${enemy.weak} turns.` });
    }
  }
  if (fx.block) {
    battle.heroBlock += fx.block;
    events.push({ kind: 'block', target: 'hero', amount: fx.block, text: `Gain ${fx.block} Block (now ${battle.heroBlock}).` });
  }
  if (fx.strength) {
    battle.strength += fx.strength;
    events.push({ kind: 'buff', target: 'hero', amount: fx.strength, text: `Strength +${fx.strength} — every hit lands harder.` });
  }
  if (fx.plated) {
    battle.plated += fx.plated;
    events.push({ kind: 'buff', target: 'hero', amount: fx.plated, text: `Plated Armor +${fx.plated}: block every turn.` });
  }
  if (fx.heal) {
    const healed = Math.min(fx.heal, run.maxHp - run.hp);
    run.hp += healed;
    events.push({ kind: 'heal', target: 'hero', amount: healed, text: `Heal ${healed} HP.` });
  }
  if (fx.energy) {
    battle.energy += fx.energy;
    events.push({ kind: 'buff', target: 'hero', amount: fx.energy, text: `Gain ${fx.energy} Energy (now ${battle.energy}).` });
  }
  if (fx.addShards) {
    for (let i = 0; i < fx.addShards; i++) battle.hand.push({ uid: run.nextUid++, id: 'shard', upgraded: instance.upgraded });
    events.push({ kind: 'info', text: `${fx.addShards} Spark Shards flare into your hand — free hits!` });
  }
  if (fx.draw) events.push(...drawCards(run, battle, rng, fx.draw));

  if (def.type === 'power' || fx.exhaust) battle.exhausted.push(instance);
  else battle.discard.push(instance);

  if (aliveEnemies(battle).length === 0) {
    battle.over = true;
    battle.won = true;
    events.push({ kind: 'info', text: 'Victory! The room is yours.' });
  }
  if (run.hp <= 0) {
    battle.over = true;
    battle.won = false;
  }
  return events;
}

/**
 * End the hero's turn: hand discards, then each enemy performs the intent it
 * was showing — attack, defend, buff, hex or drain — and telegraphs the next.
 */
export function endPlayerTurn(run, battle, rng) {
  const events = [{ kind: 'info', text: 'You end your turn. The enemy moves…' }];
  battle.discard.push(...battle.hand);
  battle.hand = [];
  if (battle.heroWeak > 0) battle.heroWeak -= 1;

  for (const enemy of aliveEnemies(battle)) {
    enemy.block = 0;
    const move = currentIntent(enemy);
    enemy.moveIndex += 1;
    if (move.kind === 'attack' || move.kind === 'drain') {
      const hits = move.hits ?? 1;
      for (let hit = 0; hit < hits && run.hp > 0; hit++) {
        let perHit = move.value + enemy.strength;
        if (enemy.weak > 0) perHit = Math.floor(perHit * 0.75);
        damageHero(run, battle, perHit, events, `${enemy.name}'s ${move.label}`);
        if (run.relics.includes('thorn') && enemy.hp > 0) {
          enemy.hp = Math.max(0, enemy.hp - 3);
          events.push({ kind: 'dmg', target: enemy.uid, amount: 3, text: `🌵 Iron Thorn pricks ${enemy.name} for 3.` });
        }
      }
      if (move.kind === 'drain' && enemy.hp > 0) {
        const healed = Math.min(6, enemy.maxHp - enemy.hp);
        enemy.hp += healed;
        if (healed > 0) events.push({ kind: 'heal', target: enemy.uid, amount: healed, text: `${enemy.name} drains ${healed} HP back.` });
      }
    } else if (move.kind === 'defend') {
      enemy.block += move.value;
      events.push({ kind: 'block', target: enemy.uid, amount: move.value, text: `${enemy.name} gains ${move.value} Block.` });
    } else if (move.kind === 'buff') {
      enemy.strength += move.value;
      events.push({ kind: 'buff', target: enemy.uid, amount: move.value, text: `${enemy.name} gains ${move.value} Strength — kill it fast.` });
    } else if (move.kind === 'hex') {
      battle.heroWeak += move.value;
      events.push({ kind: 'debuff', target: 'hero', amount: move.value, text: `${enemy.name} hexes you: Weak ${move.value} (your attacks -25%).` });
    }
    if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
    if (enemy.weak > 0) enemy.weak -= 1;
    if (run.hp <= 0) break;
  }

  if (run.hp <= 0) {
    battle.over = true;
    battle.won = false;
    return events;
  }
  if (aliveEnemies(battle).length === 0) {
    battle.over = true;
    battle.won = true;
    return events;
  }
  events.push(...beginPlayerTurn(run, battle, rng));
  return events;
}
