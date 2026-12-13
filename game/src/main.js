// main.js — Ember Deck entry point and screen state machine.
// Title → branching room map → battles / shop / rest / treasure → boss.
// Owns input (mouse + keyboard: 1-9 play cards, E end turn, D deck, M map),
// floating combat numbers, and the ?shot= screenshot scenes from shots.js.

import { GAME_TITLE, REST_HEAL_FRACTION, REMOVE_CARD_PRICE, TAGLINE } from './config.js';
import { cardDef, relicDef } from './cards.js';
import { ROOM_TYPES } from './map.js';
import {
  aliveEnemies, beginPlayerTurn, canAfford, cardNeedsTarget, endPlayerTurn,
  playCard, startBattle,
} from './battle.js';
import {
  createRun, goldReward, grantRelic, makeInstance, randomRelic, rewardChoices, shopStock,
} from './run.js';
import { h, renderCard, renderEnemy, renderHero, renderMap, renderPanel, renderTopBar } from './render.js';
import { stageShot } from './shots.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

let run = null;
let rng = null;
let battle = null;
let screen = 'title';
let selectedHand = null;   // hand index awaiting an enemy target
let battleLog = '';
let reward = null;
let shop = null;
let busy = false;
let raisedIndex = null;
let pendingFloaters = [];

function seedFromUrl() {
  const raw = Number(params.get('seed'));
  return Number.isFinite(raw) && raw > 0 ? raw : Math.floor(Math.random() * 1e9) + 1;
}

function embers() {
  const host = h('div', 'embers');
  for (let i = 0; i < 26; i++) {
    const dot = h('span', 'ember-dot');
    const size = 3 + (i % 5);
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `${(i * 47) % 100}%`;
    dot.style.animationDuration = `${6 + (i % 7)}s`;
    dot.style.animationDelay = `${-(i % 9)}s`;
    if (shotName) { dot.style.bottom = `${(i * 83) % 620}px`; dot.style.left = `${(i * 37) % 100}%`; }
    host.append(dot);
  }
  return host;
}

function mount(screenNode, { topBar = true } = {}) {
  stage.dataset.screen = screen;
  stage.replaceChildren(embers());
  if (topBar && run) {
    stage.append(renderTopBar(run, { onDeck: () => showDeck(), onMap: screen === 'map' ? null : showMapView }));
  }
  stage.append(screenNode);
  if (pendingFloaters.length) {
    const floaters = pendingFloaters;
    pendingFloaters = [];
    requestAnimationFrame(() => spawnFloaters(floaters));
  }
}

/** Floating damage / block / heal numbers anchored to the figures they hit. */
function spawnFloaters(events) {
  const stageRect = stage.getBoundingClientRect();
  let stagger = 0;
  for (const event of events) {
    if (!event.target || !event.amount) continue;
    const anchor = event.target === 'hero'
      ? stage.querySelector('#hero-figure .hero-art')
      : stage.querySelector(`[data-uid="${event.target}"] .enemy-art`);
    if (!anchor) continue;
    const rect = anchor.getBoundingClientRect();
    const floater = h('div', `floater floater-${event.kind}`);
    floater.textContent = {
      dmg: `-${event.amount}`, block: `+${event.amount} 🛡️`, heal: `+${event.amount} ❤️`,
      buff: `⬆ +${event.amount}`, debuff: `▼ ${event.amount}`,
    }[event.kind] ?? String(event.amount);
    floater.style.left = `${rect.left - stageRect.left + rect.width / 2 + (stagger % 3 - 1) * 44}px`;
    floater.style.top = `${rect.top - stageRect.top + 26 - stagger * 8}px`;
    stage.append(floater);
    const figure = anchor.closest('.enemy, .hero');
    if (figure && event.kind === 'dmg') {
      figure.classList.remove('shake');
      void figure.offsetWidth;
      figure.classList.add('shake');
    }
    stagger += 1;
    if (!shotName) setTimeout(() => floater.remove(), 1250);
  }
}

function banner(text) {
  const node = h('div', 'turn-banner', text);
  stage.append(node);
  setTimeout(() => node.remove(), 1050);
}

function applyEvents(events) {
  const spoken = events.filter((event) => event.text);
  if (spoken.length) battleLog = spoken[spoken.length - 1].text;
  pendingFloaters = events.filter((event) => event.target && event.amount);
}

// ---------------- title ----------------
function showTitle() {
  screen = 'title';
  const wrap = h('main', 'screen title-screen');
  wrap.append(h('div', 'title-flame', '🔥'));
  wrap.append(h('h1', 'title-logo', GAME_TITLE.toUpperCase()));
  wrap.append(h('p', 'title-sub', `${TAGLINE} A roguelike deckbuilder in one sitting.`));
  const howto = h('div', 'howto');
  const tips = [
    ['🗺️ Choose the road', 'Eight rows of branching rooms — battles, elites, rests, shops, treasure — all end at the Kiln Warden.'],
    ['⚔️ Read the intent', 'Every enemy shows its next move above its head. Block the 14, race the buffer, hex the hexer.'],
    ['🃏 Build the combo', 'Vulnerable + multi-hit, Strength + Barrage, Kindle + draw: draft 1 of 3 after every fight and thin the deck at shops.'],
  ];
  for (const [title, body] of tips) {
    const card = h('div', 'howto-card');
    card.append(h('h3', '', title), h('p', '', body));
    howto.append(card);
  }
  wrap.append(howto);
  const start = h('button', 'btn btn-primary', '▶  Start the climb');
  start.style.fontSize = '24px';
  start.style.padding = '16px 44px';
  start.addEventListener('click', () => newRun(seedFromUrl()));
  wrap.append(start);
  wrap.append(h('p', 'title-keys', 'Mouse or keyboard: 1–9 play a card · E end turn · D view deck · M view map · Esc cancel'));
  mount(wrap, { topBar: false });
}

function newRun(seed) {
  ({ run, rng } = createRun(seed));
  battle = null;
  showMap();
}

// ---------------- map ----------------
function showMap() {
  screen = 'map';
  const wrap = h('main', 'screen map-screen');
  wrap.append(renderMap(run, { onPick: enterRoom }));
  mount(wrap);
}

function showMapView() {
  if (!run) return;
  const backdrop = h('div', 'modal-backdrop');
  const modal = h('div', 'modal');
  modal.append(h('h2', '', '🗺️ The road so far'));
  const mapHost = h('div', '');
  mapHost.style.transform = 'scale(.86)';
  mapHost.style.transformOrigin = 'top center';
  mapHost.style.height = '600px';
  mapHost.append(renderMap(run, { interactive: false }));
  const close = h('button', 'btn btn-primary', 'Back (Esc)');
  close.addEventListener('click', () => backdrop.remove());
  modal.append(mapHost, close);
  backdrop.append(modal);
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) backdrop.remove(); });
  stage.append(backdrop);
}

function enterRoom(node) {
  node.visited = true;
  run.currentId = node.id;
  run.floorLabel = node.type === 'boss'
    ? 'Summit — THE KILN WARDEN'
    : `Floor ${node.row + 1} / 9 — ${ROOM_TYPES[node.type].label}`;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    battle = startBattle(run, rng, node.type, node.row);
    selectedHand = null;
    applyEvents(beginPlayerTurn(run, battle, rng));
    showBattle();
  } else if (node.type === 'shop') {
    shop = shopStock(run, rng);
    showShop();
  } else if (node.type === 'rest') {
    showRest();
  } else if (node.type === 'treasure') {
    showTreasure();
  }
}

// ---------------- battle ----------------
function showBattle() {
  screen = 'battle';
  const wrap = h('main', 'screen battle-screen');
  if (selectedHand !== null) {
    wrap.append(h('div', 'target-banner', '🎯 Choose a target — click an enemy (Esc to cancel)'));
  }
  const arena = h('div', 'arena');
  const heroZone = h('div', 'hero-zone');
  heroZone.append(renderHero(run, battle));
  const enemyZone = h('div', 'enemy-zone');
  for (const enemy of battle.enemies) {
    enemyZone.append(renderEnemy(enemy, {
      targetable: selectedHand !== null && enemy.hp > 0,
      onClick: () => { if (selectedHand !== null) playFromHand(selectedHand, enemy.uid); },
    }));
  }
  arena.append(heroZone, enemyZone);
  wrap.append(arena);
  wrap.append(h('div', 'battle-log', battleLog));

  const bar = h('div', 'hand-bar');
  const drawPile = h('div', 'pile pile-draw');
  drawPile.append(h('div', 'pile-icon', '🂠'), h('div', 'pile-count', String(battle.drawPile.length)), h('div', 'pile-label', 'DRAW PILE'));
  drawPile.title = 'Cards left to draw. Your whole deck cycles through here.';
  const discardPile = h('div', 'pile pile-discard');
  discardPile.append(h('div', 'pile-icon', '🗑️'), h('div', 'pile-count', String(battle.discard.length)), h('div', 'pile-label', 'DISCARD'));
  const energy = h('div', 'energy-orb');
  energy.append(h('div', 'energy-value', `${battle.energy}/${battle.maxEnergy}`), h('div', 'energy-label', '⚡ ENERGY'));
  energy.title = 'Energy refills every turn. Cards cost the number in their corner.';

  const hand = h('div', 'hand');
  const mid = (battle.hand.length - 1) / 2;
  battle.hand.forEach((instance, index) => {
    const card = renderCard(instance, {
      disabled: !canAfford(battle, instance) || busy,
      selected: selectedHand === index,
      raised: raisedIndex === index,
      hotkey: String(index + 1),
      onClick: () => clickHandCard(index),
    });
    card.style.setProperty('--rot', `${(index - mid) * 3.2}deg`);
    card.style.setProperty('--lift', `${Math.abs(index - mid) * 4}px`);
    hand.append(card);
  });

  const endTurn = h('button', 'btn btn-primary end-turn');
  endTurn.innerHTML = 'End Turn ▶<small>press E — enemy intents resolve</small>';
  endTurn.disabled = busy || battle.over;
  endTurn.addEventListener('click', finishTurn);
  bar.append(drawPile, energy, hand, endTurn, discardPile);
  wrap.append(bar);
  mount(wrap);
}

function clickHandCard(index) {
  if (busy || battle.over) return;
  const instance = battle.hand[index];
  if (!canAfford(battle, instance)) {
    battleLog = `Not enough energy for ${cardDef(instance.id).name} — it costs ${cardDef(instance.id).cost}, you have ${battle.energy}.`;
    showBattle();
    return;
  }
  if (cardNeedsTarget(instance) && aliveEnemies(battle).length > 1 && selectedHand !== index) {
    selectedHand = index;
    showBattle();
    return;
  }
  playFromHand(index, aliveEnemies(battle)[0]?.uid);
}

function playFromHand(index, targetUid) {
  selectedHand = null;
  raisedIndex = null;
  const events = playCard(run, battle, rng, index, targetUid);
  applyEvents(events);
  showBattle();
  if (battle.over) settleBattle();
}

function finishTurn() {
  if (busy || battle.over) return;
  busy = true;
  selectedHand = null;
  battleLog = 'You end your turn — the shown intents resolve now.';
  showBattle();
  banner('ENEMY TURN');
  setTimeout(() => {
    const events = endPlayerTurn(run, battle, rng);
    applyEvents(events);
    busy = false;
    showBattle();
    if (battle.over) settleBattle();
    else banner(`YOUR TURN ${battle.turn}`);
  }, shotName ? 0 : 780);
}

function settleBattle() {
  busy = true;
  setTimeout(() => {
    busy = false;
    if (!battle.won || run.hp <= 0) return showEnd(false);
    run.battlesWon += 1;
    if (battle.roomType === 'boss') return showEnd(true);
    const gold = goldReward(run, rng, battle.roomType);
    run.gold += gold;
    const relicId = battle.roomType === 'elite' ? randomRelic(run, rng) : null;
    if (relicId) grantRelic(run, relicId);
    reward = { gold, relicId, choices: rewardChoices(rng), roomType: battle.roomType };
    showReward();
  }, shotName ? 0 : 950);
}

// ---------------- reward / shop / rest / treasure ----------------
function showReward() {
  screen = 'reward';
  const wrap = h('main', 'screen panel-screen');
  const panel = renderPanel(
    reward.roomType === 'elite' ? '💀 Elite slain — Victory!' : '⚔️ Victory!',
    'Choose 1 card to add to your deck — or skip and keep the deck lean.',
  );
  const loot = h('div', 'reward-loot');
  loot.append(h('span', 'loot-chip', `🪙 +${reward.gold} gold`));
  if (reward.relicId) {
    const def = relicDef(reward.relicId);
    loot.append(h('span', 'loot-chip', `${def.icon} Relic: ${def.name} — ${def.text}`));
  }
  loot.append(h('span', 'loot-chip', `🃏 Deck: ${run.deck.length} cards`));
  panel.append(loot);
  const row = h('div', 'choice-row');
  for (const id of reward.choices) {
    row.append(renderCard(makeInstance(run, id), {
      onClick: () => {
        run.deck.push(makeInstance(run, id));
        showMap();
      },
    }));
  }
  panel.append(row);
  const actions = h('div', 'panel-actions');
  const skip = h('button', 'btn btn-ghost', 'Skip — take no card');
  skip.addEventListener('click', showMap);
  actions.append(skip);
  panel.append(actions);
  wrap.append(panel);
  mount(wrap);
}

function showShop() {
  screen = 'shop';
  const wrap = h('main', 'screen panel-screen');
  const panel = renderPanel('🛒 The Ember Merchant',
    `“Cards, relics, and I will burn one card out of your deck. You carry 🪙 ${run.gold} gold.”`);
  const grid = h('div', 'shop-grid');
  for (const slot of shop.cards) {
    if (slot.sold) {
      const gone = h('div', 'card card-disabled');
      gone.append(h('div', 'card-art', '✔️'), h('div', 'card-text', 'Sold. In your deck.'));
      grid.append(gone);
      continue;
    }
    grid.append(renderCard(slot.instance, {
      price: slot.price,
      cantAfford: run.gold < slot.price,
      disabled: run.gold < slot.price,
      onClick: () => {
        if (run.gold < slot.price) return;
        run.gold -= slot.price;
        slot.sold = true;
        run.deck.push(slot.instance);
        showShop();
      },
    }));
  }
  panel.append(grid);
  const service = h('div', 'shop-service');
  if (shop.relic && !shop.relic.sold) {
    const def = relicDef(shop.relic.id);
    const buyRelic = h('button', 'btn', `${def.icon} ${def.name} — 🪙 ${shop.relic.price}`);
    buyRelic.title = def.text;
    buyRelic.disabled = run.gold < shop.relic.price;
    buyRelic.addEventListener('click', () => {
      run.gold -= shop.relic.price;
      shop.relic.sold = true;
      grantRelic(run, shop.relic.id);
      showShop();
    });
    service.append(buyRelic, h('span', 'service-note', def.text));
  }
  const removeBtn = h('button', 'btn', `🔥 Remove a card — 🪙 ${REMOVE_CARD_PRICE}`);
  removeBtn.disabled = shop.removeUsed || run.gold < REMOVE_CARD_PRICE;
  removeBtn.addEventListener('click', () => {
    showCardPicker('Burn a card out of your deck', 'A thinner deck draws its best cards more often. Choose wisely.', run.deck, (instance) => {
      run.gold -= REMOVE_CARD_PRICE;
      shop.removeUsed = true;
      run.deck = run.deck.filter((card) => card.uid !== instance.uid);
      showShop();
    });
  });
  const leave = h('button', 'btn btn-primary', 'Leave shop →');
  leave.addEventListener('click', showMap);
  service.append(removeBtn, leave);
  panel.append(service);
  wrap.append(panel);
  mount(wrap);
}

function showRest() {
  screen = 'rest';
  const healAmount = Math.floor(run.maxHp * REST_HEAL_FRACTION);
  const wrap = h('main', 'screen panel-screen');
  const panel = renderPanel('🔥 Rest Site',
    `A brazier of slow coals. Rest to heal ${healAmount} HP, or forge one card into its stronger form. (HP ${run.hp}/${run.maxHp})`);
  panel.append(h('div', 'big-emoji', '🏕️'));
  const actions = h('div', 'panel-actions');
  const heal = h('button', 'btn btn-primary', `❤️ Rest — heal ${healAmount} HP`);
  heal.addEventListener('click', () => {
    run.hp = Math.min(run.maxHp, run.hp + healAmount);
    showMap();
  });
  const upgrade = h('button', 'btn', '⬆️ Forge — upgrade a card');
  upgrade.disabled = run.deck.every((card) => card.upgraded);
  upgrade.addEventListener('click', () => {
    showCardPicker('Forge a card', 'Upgraded cards hit harder, block more, and draw deeper — forever.', run.deck.filter((c) => !c.upgraded), (instance) => {
      instance.upgraded = true;
      showMap();
    });
  });
  actions.append(heal, upgrade);
  panel.append(actions);
  wrap.append(panel);
  mount(wrap);
}

function showTreasure() {
  screen = 'treasure';
  const gold = 45 + Math.floor(rng() * 30);
  const relicId = randomRelic(run, rng);
  const wrap = h('main', 'screen panel-screen');
  const panel = renderPanel('🎁 Treasure', 'An iron chest, warm to the touch. No guardian. This time.');
  panel.append(h('div', 'big-emoji', '🧰'));
  const loot = h('div', 'reward-loot');
  loot.append(h('span', 'loot-chip', `🪙 +${gold} gold`));
  if (relicId) {
    const def = relicDef(relicId);
    loot.append(h('span', 'loot-chip', `${def.icon} ${def.name} — ${def.text}`));
  }
  panel.append(loot);
  const actions = h('div', 'panel-actions');
  const claim = h('button', 'btn btn-primary', 'Claim and climb →');
  claim.addEventListener('click', () => {
    run.gold += gold;
    if (relicId) grantRelic(run, relicId);
    showMap();
  });
  actions.append(claim);
  panel.append(actions);
  wrap.append(panel);
  mount(wrap);
}

// ---------------- deck view / card picker ----------------
function showCardPicker(title, subtitle, instances, onPick) {
  const backdrop = h('div', 'modal-backdrop');
  const modal = h('div', 'modal');
  modal.append(h('h2', '', title), h('p', '', subtitle));
  const grid = h('div', 'deck-grid');
  const sorted = instances.slice().sort((a, b) => cardDef(a.id).cost - cardDef(b.id).cost || a.id.localeCompare(b.id));
  for (const instance of sorted) {
    grid.append(renderCard(instance, {
      onClick: onPick ? () => { backdrop.remove(); onPick(instance); } : undefined,
    }));
  }
  modal.append(grid);
  const close = h('button', 'btn', onPick ? 'Cancel (Esc)' : 'Close (Esc)');
  close.addEventListener('click', () => backdrop.remove());
  modal.append(close);
  backdrop.append(modal);
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) backdrop.remove(); });
  stage.append(backdrop);
}

function showDeck() {
  if (!run) return;
  showCardPicker(`🃏 Your deck — ${run.deck.length} cards`,
    'Every card you have drafted, bought, and kept. Thin decks combo; fat decks stall.', run.deck, null);
}

// ---------------- run end ----------------
function showEnd(victory) {
  screen = 'end';
  const wrap = h('main', 'screen panel-screen');
  const panel = renderPanel(
    victory ? '🏆 THE KILN WARDEN FALLS!' : '💀 The ash claims another',
    victory
      ? 'The tower cools. Your deck — every draft, upgrade and removal — did this.'
      : 'Your run ends here, but every climb teaches the deck. Shuffle up and go again.',
  );
  panel.append(h('div', 'big-emoji', victory ? '🌅' : '⚱️'));
  const stats = h('div', 'run-stats');
  const rows = [
    [String(run.battlesWon), 'battles won'],
    [String(run.deck.length), 'cards in deck'],
    [String(run.cardsPlayed), 'cards played'],
    [String(run.relics.length), 'relics held'],
    [`${Math.max(0, run.hp)}/${run.maxHp}`, 'HP left'],
  ];
  for (const [value, label] of rows) {
    const stat = h('div', 'run-stat');
    stat.append(h('b', '', value), h('span', '', label));
    stats.append(stat);
  }
  panel.append(stats);
  const actions = h('div', 'panel-actions');
  const again = h('button', 'btn btn-primary', '🔥 New run — new map, new deck');
  again.addEventListener('click', () => newRun(Math.floor(Math.random() * 1e9) + 1));
  actions.append(again);
  panel.append(actions);
  wrap.append(panel);
  mount(wrap);
}

// ---------------- keyboard ----------------
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    stage.querySelector('.modal-backdrop')?.remove();
    if (selectedHand !== null) { selectedHand = null; showBattle(); }
    return;
  }
  if (screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
    newRun(seedFromUrl());
    return;
  }
  if (!run) return;
  if (event.key.toLowerCase() === 'd') return showDeck();
  if (event.key.toLowerCase() === 'm' && screen !== 'map') return showMapView();
  if (screen !== 'battle' || busy) return;
  if (event.key.toLowerCase() === 'e' || event.key === ' ') {
    event.preventDefault();
    finishTurn();
    return;
  }
  const index = Number(event.key) - 1;
  if (index >= 0 && index < battle.hand.length) clickHandCard(index);
});

// ---------------- boot ----------------
const staged = shotName ? stageShot(shotName) : null;
if (staged) {
  document.body.classList.add('shot');
  ({ run, rng } = staged);
  battle = staged.battle ?? null;
  reward = staged.reward ?? null;
  shop = staged.shop ?? null;
  battleLog = staged.log ?? '';
  raisedIndex = staged.raisedIndex ?? null;
  pendingFloaters = staged.floaters ?? [];
  if (staged.screen === 'battle') showBattle();
  else if (staged.screen === 'map') showMap();
  else if (staged.screen === 'reward') showReward();
  else if (staged.screen === 'shop') showShop();
} else {
  showTitle();
}
