// Branching node map: 9 floors of rooms plus the boss at the bottom.
// Each node links forward to 1-2 nodes on the next floor; every node on the
// next floor is reachable from at least one node above it.

import { makeRng } from './random.js';

function typesForFloor(f) {
  if (f === 3 || f === 6) return ['rest', 'combat', 'combat'];
  if (f === 2 || f === 5) return ['treasure', 'combat', 'combat'];
  if (f === 4) return ['shop', 'combat', 'combat'];
  if (f === 7) return ['elite', 'combat', 'combat'];
  return ['combat', 'combat', 'combat'];
}

export function generateMap(seed) {
  const rng = makeRng(seed);
  const floors = [];
  floors.push([{ id: 'n0', floor: 0, type: 'start', x: 640, y: 150, links: [] }]);
  for (let f = 1; f <= 8; f++) {
    const types = typesForFloor(f);
    const nodes = types.map((t, i) => ({
      id: `f${f}n${i}`,
      floor: f,
      type: t,
      x: 340 + i * 300 + rng.int(-40, 40),
      y: 150 + f * 58,
      links: [],
    }));
    floors.push(nodes);
  }
  floors.push([{ id: 'boss', floor: 9, type: 'boss', x: 640, y: 672, links: [] }]);

  for (let f = 0; f < floors.length - 1; f++) {
    const cur = floors[f];
    const nxt = floors[f + 1];
    for (const node of cur) {
      // Link to the nearest rooms on the next floor, so the road reads cleanly.
      const byDistance = nxt.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      const n = nxt.length === 1 ? 1 : (rng.chance(0.6) ? 1 : 2);
      node.links = byDistance.slice(0, n).map((x) => x.id);
    }
    const covered = new Set(cur.flatMap((n) => n.links));
    for (const node of nxt) {
      if (!covered.has(node.id)) {
        const src = rng.pick(cur);
        if (!src.links.includes(node.id)) src.links.push(node.id);
      }
    }
  }
  return { floors, nodes: floors.flat() };
}

export function nodeById(map, id) {
  return map.nodes.find((n) => n.id === id);
}

export const ROOM_LABELS = {
  start: 'Start',
  combat: 'Fight',
  elite: 'Elite',
  rest: 'Rest',
  treasure: 'Treasure',
  shop: 'Shop',
  boss: 'BOSS',
};

export const ROOM_COLORS = {
  start: '#9fb4c8',
  combat: '#e07840',
  elite: '#d64545',
  rest: '#58b368',
  treasure: '#e5c53d',
  shop: '#7fb2e5',
  boss: '#ff5f8f',
};
