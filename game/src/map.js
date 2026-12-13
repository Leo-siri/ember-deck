// map.js — generates the branching room map that ends a run.
// Eight rows of rooms climb to a single boss room. Each room links forward to
// one or two rooms in the next row, so the player always chooses a road:
// safe rests and shops, or elites and treasure for a stronger deck.

import { MAP_ROWS, pick, randInt } from './config.js';

export const ROOM_TYPES = {
  battle: { icon: '⚔️', label: 'Battle', hint: 'Fight for gold and a card' },
  elite: { icon: '💀', label: 'Elite', hint: 'Hard fight, wins a relic' },
  rest: { icon: '🔥', label: 'Rest Site', hint: 'Heal, or upgrade a card' },
  shop: { icon: '🛒', label: 'Shop', hint: 'Buy cards, remove a card' },
  treasure: { icon: '🎁', label: 'Treasure', hint: 'Free gold and a relic' },
  boss: { icon: '👺', label: 'THE KILN WARDEN', hint: 'The final fight' },
};

function roomTypeFor(rng, row, column) {
  if (row === 0) return 'battle';
  if (row === MAP_ROWS - 1) return column === 0 ? 'rest' : pick(rng, ['rest', 'shop', 'elite']);
  if (row === 3 && column === 0) return 'treasure';
  const roll = rng();
  if (row >= 2 && roll < 0.16) return 'elite';
  if (roll < 0.30) return 'rest';
  if (roll < 0.44) return 'shop';
  if (roll < 0.52) return 'treasure';
  return 'battle';
}

/**
 * Build the map. Nodes carry normalized x (0..1) so render.js can lay them out
 * at any width; `next` lists the node ids reachable from each room.
 */
export function generateMap(rng) {
  const rows = [];
  let id = 0;
  for (let row = 0; row < MAP_ROWS; row++) {
    const count = row === 0 ? 3 : randInt(rng, 3, 4);
    const nodes = [];
    for (let column = 0; column < count; column++) {
      nodes.push({
        id: id++,
        row,
        column,
        type: roomTypeFor(rng, row, column),
        x: (column + 0.5) / count + (rng() - 0.5) * 0.05,
        next: [],
        visited: false,
      });
    }
    rows.push(nodes);
  }
  const boss = { id: id++, row: MAP_ROWS, column: 0, type: 'boss', x: 0.5, next: [], visited: false };
  rows.push([boss]);

  // Link each room to the nearest one or two rooms above it.
  for (let row = 0; row < MAP_ROWS; row++) {
    const above = rows[row + 1];
    for (const node of rows[row]) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next = [sorted[0].id];
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1].id);
    }
    // Guarantee every room above is reachable from somewhere below.
    for (const target of above) {
      if (!rows[row].some((node) => node.next.includes(target.id))) {
        const nearest = rows[row].slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return { rows, bossId: boss.id, byId: new Map(rows.flat().map((node) => [node.id, node])) };
}

/** Node ids the player may enter next: row 0 at the start, else current.next. */
export function reachableNodes(map, currentId) {
  if (currentId === null || currentId === undefined) return map.rows[0].map((node) => node.id);
  return map.byId.get(currentId)?.next ?? [];
}
