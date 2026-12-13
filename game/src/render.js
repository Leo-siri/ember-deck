// render.js — DOM builders for every screen piece: top bar, cards, enemies
// with intent bubbles, the hero, and the branching room map. Pure view code:
// builders take state + callbacks and return elements; main.js owns the game.

import { cardDef, cardName, cardText, relicDef } from './cards.js';
import { intentDisplay } from './enemies.js';
import { currentIntent } from './battle.js';
import { ROOM_TYPES, reachableNodes } from './map.js';

export function h(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function hpBar(current, max, className = '') {
  const wrap = h('div', `hpbar ${className}`);
  const fill = h('div', 'hpbar-fill');
  fill.style.width = `${Math.max(0, Math.min(100, (current / max) * 100))}%`;
  const label = h('span', 'hpbar-label', `${Math.max(0, current)} / ${max}`);
  wrap.append(fill, label);
  return wrap;
}

/** Persistent run HUD: HP, gold, deck size (click to view), relics, floor. */
export function renderTopBar(run, { onDeck, onMap } = {}) {
  const bar = h('header', 'topbar');
  const title = h('div', 'topbar-title', '🔥 EMBER DECK');
  const hp = h('div', 'hud-chip hp-chip', `❤️ ${Math.max(0, run.hp)} / ${run.maxHp}`);
  const gold = h('div', 'hud-chip gold-chip', `🪙 ${run.gold} gold`);
  const floor = h('div', 'hud-chip', run.floorLabel ?? 'The Ash Tower');
  const deckBtn = h('button', 'hud-chip hud-button', `🃏 Deck: ${run.deck.length} cards`);
  deckBtn.title = 'View your deck (D)';
  deckBtn.addEventListener('click', () => onDeck?.());
  const relics = h('div', 'hud-relics');
  if (run.relics.length === 0) relics.append(h('span', 'relic-empty', 'no relics yet'));
  for (const id of run.relics) {
    const def = relicDef(id);
    const chip = h('span', 'relic-chip', def.icon);
    chip.title = `${def.name} — ${def.text}`;
    relics.append(chip);
  }
  bar.append(title, hp, gold, floor, deckBtn, relics);
  if (onMap) {
    const mapBtn = h('button', 'hud-chip hud-button', '🗺️ Map');
    mapBtn.addEventListener('click', onMap);
    bar.append(mapBtn);
  }
  return bar;
}

const RARITY_LABEL = { starter: 'Starter', common: 'Common', uncommon: 'Uncommon', rare: 'Rare', token: 'Token' };

/**
 * One playing card: cost orb, name, art medallion, type line, rules text.
 * opts: onClick, disabled, selected, raised (screenshot hover), price, hotkey.
 */
export function renderCard(instance, opts = {}) {
  const def = cardDef(instance.id);
  const card = h('button', `card rarity-${def.rarity} type-${def.type}`);
  if (opts.disabled) card.classList.add('card-disabled');
  if (opts.selected) card.classList.add('card-selected');
  if (opts.raised) card.classList.add('card-raised');
  card.setAttribute('aria-label', `${cardName(instance)}, cost ${def.cost}. ${cardText(instance)}`);

  const cost = h('div', 'card-cost', String(def.cost));
  cost.title = `${def.cost} Energy`;
  const name = h('div', 'card-name', cardName(instance));
  const art = h('div', 'card-art', def.icon);
  const type = h('div', 'card-type', `${RARITY_LABEL[def.rarity]} ${def.type[0].toUpperCase()}${def.type.slice(1)}`);
  const text = h('div', 'card-text', cardText(instance));
  card.append(cost, name, art, type, text);
  if (opts.hotkey) card.append(h('div', 'card-hotkey', opts.hotkey));
  if (opts.price !== undefined) {
    const price = h('div', `card-price${opts.cantAfford ? ' cant-afford' : ''}`, `🪙 ${opts.price}`);
    card.append(price);
  }
  if (opts.onClick) card.addEventListener('click', opts.onClick);
  return card;
}

/** The intent bubble: what this enemy will do next turn, before it happens. */
export function renderIntent(enemy) {
  const move = currentIntent(enemy);
  const shown = intentDisplay(move, enemy.strength);
  const bubble = h('div', `intent intent-${move.kind}`);
  bubble.append(
    h('span', 'intent-icon', shown.icon),
    h('span', 'intent-value', shown.text),
    h('span', 'intent-verb', shown.verb),
  );
  bubble.title = `Next turn: ${move.label} (${shown.verb.toLowerCase()} ${shown.text})`;
  return bubble;
}

function statusChips(fighter, isHero) {
  const row = h('div', 'status-row');
  if (fighter.block > 0) row.append(h('span', 'status-chip block-chip', `🛡️ Block ${fighter.block}`));
  if (fighter.strength > 0) row.append(h('span', 'status-chip str-chip', `💪 Strength ${fighter.strength}`));
  if (!isHero && fighter.vulnerable > 0) row.append(h('span', 'status-chip vuln-chip', `🎯 Vulnerable ${fighter.vulnerable}`));
  if (fighter.weak > 0) row.append(h('span', 'status-chip weak-chip', `☁️ Weak ${fighter.weak}`));
  if (isHero && fighter.plated > 0) row.append(h('span', 'status-chip plate-chip', `🐢 Plated ${fighter.plated}`));
  return row;
}

/** An enemy on the field: intent bubble, medallion art, HP bar, statuses. */
export function renderEnemy(enemy, opts = {}) {
  const wrap = h('div', `enemy${enemy.hp <= 0 ? ' enemy-dead' : ''}${opts.targetable ? ' enemy-targetable' : ''}`);
  wrap.dataset.uid = String(enemy.uid);
  if (enemy.tier === 'boss') wrap.classList.add('enemy-boss');
  if (enemy.tier === 'elite') wrap.classList.add('enemy-elite');
  wrap.append(renderIntent(enemy));
  const art = h('div', 'enemy-art', enemy.icon);
  const name = h('div', 'enemy-name', enemy.name);
  wrap.append(art, name, hpBar(enemy.hp, enemy.maxHp, 'enemy-hp'), statusChips(enemy, false));
  if (opts.onClick && enemy.hp > 0) wrap.addEventListener('click', opts.onClick);
  return wrap;
}

/** The hero figure with block/strength/plated status chips. */
export function renderHero(run, battle) {
  const wrap = h('div', 'hero');
  wrap.id = 'hero-figure';
  wrap.append(h('div', 'hero-art', '🧙‍♂️'));
  wrap.append(h('div', 'enemy-name', 'Ashwalker (you)'));
  wrap.append(hpBar(run.hp, run.maxHp, 'hero-hp'));
  wrap.append(statusChips(
    { block: battle?.heroBlock ?? 0, strength: battle?.strength ?? 0, weak: battle?.heroWeak ?? 0, plated: battle?.plated ?? 0 },
    true,
  ));
  return wrap;
}

/**
 * The climb map: SVG roads under room nodes, boss at the summit, visited
 * rooms lit, reachable rooms pulsing. Click a glowing room to enter it.
 */
export function renderMap(run, { onPick, interactive = true } = {}) {
  const wrap = h('div', 'map-wrap');
  const board = h('div', 'map-board');
  const rows = run.map.rows;
  const rowCount = rows.length;
  const pos = (node) => ({
    x: 90 + node.x * 620,
    y: 42 + (rowCount - 1 - node.row) * 72,
  });

  const reachable = new Set(reachableNodes(run.map, run.currentId));
  let roads = '';
  for (const node of rows.flat()) {
    for (const nextId of node.next) {
      const a = pos(node);
      const b = pos(run.map.byId.get(nextId));
      const traveled = node.visited && run.map.byId.get(nextId).visited;
      roads += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="road${traveled ? ' road-traveled' : ''}"/>`;
    }
  }
  const roadsHost = h('div', 'map-roads-host');
  roadsHost.innerHTML = `<svg class="map-roads" viewBox="0 0 800 ${42 + rowCount * 72}">${roads}</svg>`;
  board.append(roadsHost);

  for (const node of rows.flat()) {
    const meta = ROOM_TYPES[node.type];
    const btn = h('button', `map-node node-${node.type}`);
    const { x, y } = pos(node);
    btn.style.left = `${x}px`;
    btn.style.top = `${y}px`;
    if (node.visited) btn.classList.add('node-visited');
    if (node.id === run.currentId) btn.classList.add('node-current');
    if (interactive && reachable.has(node.id)) btn.classList.add('node-reachable');
    btn.append(h('span', 'node-icon', meta.icon), h('span', 'node-label', meta.label));
    btn.title = `${meta.label} — ${meta.hint}`;
    if (interactive && reachable.has(node.id)) btn.addEventListener('click', () => onPick?.(node));
    else btn.disabled = true;
    board.append(btn);
  }
  wrap.append(board);

  const legend = h('div', 'map-legend');
  legend.append(h('h3', '', 'Choose your road up'));
  for (const [type, meta] of Object.entries(ROOM_TYPES)) {
    const row = h('div', 'legend-row');
    row.append(h('span', 'legend-icon', meta.icon), h('span', '', `${meta.label} — ${meta.hint}`));
    legend.append(row);
  }
  legend.append(h('p', 'legend-note',
    'Glowing rooms are reachable. Elites and treasure grant relics; ' +
    'rests heal or upgrade; the shop thins your deck. Every road ends at the Kiln Warden.'));
  wrap.append(legend);
  return wrap;
}

/** A centered panel for reward / shop / rest / treasure / end screens. */
export function renderPanel(title, subtitle) {
  const panel = h('section', 'panel');
  panel.append(h('h2', 'panel-title', title));
  if (subtitle) panel.append(h('p', 'panel-subtitle', subtitle));
  return panel;
}
