// Enemy pool: original ember-mine creatures, their stats, moves and intents.
// An intent is what the enemy will do on its next turn, shown before it acts.

export const ENEMY_DEFS = {
  cinder_mite: {
    name: 'Cinder Mite', hpMin: 10, hpMax: 14, color: '#e07840', shape: 'mite',
    moves: [
      { kind: 'attack', damage: 4, weight: 3 },
      { kind: 'block', block: 6, weight: 1 },
      { kind: 'debuff', weak: 1, weight: 1 },
    ],
  },
  ember_bat: {
    name: 'Ember Bat', hpMin: 12, hpMax: 16, color: '#b06fd6', shape: 'bat',
    moves: [
      { kind: 'attack', damage: 6, weight: 2 },
      { kind: 'attack_debuff', damage: 3, vulnerable: 1, weight: 2 },
    ],
  },
  ash_wisp: {
    name: 'Ash Wisp', hpMin: 9, hpMax: 12, color: '#7fb2e5', shape: 'wisp',
    moves: [
      { kind: 'buff', strength: 2, weight: 2 },
      { kind: 'debuff', weak: 2, weight: 1 },
      { kind: 'attack', damage: 3, weight: 2 },
    ],
  },
  coal_golem: {
    name: 'Coal Golem', hpMin: 24, hpMax: 28, color: '#8a8f98', shape: 'golem',
    moves: [
      { kind: 'block', block: 9, weight: 1 },
      { kind: 'attack', damage: 7, weight: 2 },
      { kind: 'attack', damage: 9, weight: 1 },
    ],
  },
  spark_hound: {
    name: 'Spark Hound', hpMin: 16, hpMax: 20, color: '#e5c53d', shape: 'hound',
    moves: [
      { kind: 'attack', damage: 4, hits: 2, weight: 2 },
      { kind: 'attack', damage: 7, weight: 2 },
    ],
  },
  molten_brute: {
    name: 'Molten Brute', hpMin: 40, hpMax: 44, color: '#d64545', shape: 'brute', elite: true,
    moves: [
      { kind: 'attack', damage: 10, weight: 2 },
      { kind: 'block_attack', block: 8, damage: 6, weight: 1 },
      { kind: 'buff', strength: 3, weight: 1 },
    ],
  },
  ember_queen: {
    name: 'The Ember Queen', hpMin: 68, hpMax: 72, color: '#ff5f8f', shape: 'queen', boss: true,
    moves: [
      { kind: 'attack', damage: 12, weight: 2 },
      { kind: 'attack_debuff', damage: 7, weak: 2, weight: 2 },
      { kind: 'block_buff', block: 10, strength: 2, weight: 1 },
      { kind: 'attack', damage: 16, weight: 1 },
    ],
  },
};

export function makeEnemy(id, rng) {
  const def = ENEMY_DEFS[id];
  const hp = rng.int(def.hpMin, def.hpMax);
  return {
    id, name: def.name, hp, maxHp: hp,
    block: 0, strength: 0, weak: 0, vulnerable: 0,
    intent: null, lastMove: -1,
  };
}

// Roll a new intent, avoiding the same move twice in a row when possible.
export function rollIntent(enemy, rng) {
  const def = ENEMY_DEFS[enemy.id];
  let pool = def.moves.map((m, i) => ({ m, i })).filter((x) => x.i !== enemy.lastMove || def.moves.length === 1);
  if (pool.length === 0) pool = def.moves.map((m, i) => ({ m, i }));
  const total = pool.reduce((s, x) => s + x.m.weight, 0);
  let r = rng.next() * total;
  let chosen = pool[0];
  for (const x of pool) {
    r -= x.m.weight;
    if (r <= 0) { chosen = x; break; }
  }
  enemy.lastMove = chosen.i;
  enemy.intent = { ...chosen.m };
}

// One-line intent summary for the HUD, e.g. "ATK 12" or "BLOCK 9".
export function intentSummary(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return `ATK ${intent.damage}${intent.hits > 1 ? ' x' + intent.hits : ''}`;
    case 'attack_debuff': return `ATK ${intent.damage} + Debuff`;
    case 'block_attack': return `ATK ${intent.damage} + Block`;
    case 'block': return `BLOCK ${intent.block}`;
    case 'block_buff': return `BLOCK ${intent.block} + Buff`;
    case 'buff': return `BUFF +${intent.strength} STR`;
    case 'debuff': return intent.weak ? `WEAK ${intent.weak}` : `VULN ${intent.vulnerable || 0}`;
    default: return '';
  }
}
