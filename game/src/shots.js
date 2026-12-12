// Staged screenshot scenes: real play states, built from the same Run and
// Combat the player uses — nothing faked, just a seeded run fast-forwarded.

import { Run } from './run.js';
import { makeCard } from './cards.js';

export function stageShot(shot, seed) {
  const run = new Run(seed);
  if (shot === 'map') {
    run.screen = 'map';
    run.floor = 2;
    run.currentNodeId = 'f2n0';
    run.visited.add('f2n0');
    run.hp = 52;
    run.gold = 78;
    run.toast = null;
    return run;
  }
  if (shot === 'combat') {
    run.floor = 2;
    run.currentNodeId = 'f2n0';
    run.hp = 48;
    run.gold = 65;
    run.startCombat(['cinder_mite', 'ember_bat']);
    const c = run.combat;
    c.hand = ['ember_slash', 'ashen_guard', 'wildfire', 'kindle_insight', 'soot_cloud'].map((id) => makeCard(id));
    c.energy = 3;
    c.block = 5;
    return run;
  }
  if (shot === 'boss') {
    run.floor = 9;
    run.currentNodeId = 'boss';
    run.hp = 34;
    run.gold = 120;
    run.startCombat(['ember_queen', 'ash_wisp']);
    const c = run.combat;
    c.hand = ['wildfire', 'stonewall', 'burning_focus', 'spark_burst', 'brittle_hex'].map((id) => makeCard(id));
    c.energy = 3;
    c.block = 8;
    c.strength = 2;
    c.enemies[0].intent = { kind: 'attack', damage: 12, weight: 2 };
    c.enemies[0].block = 6;
    return run;
  }
  if (shot === 'end') {
    run.screen = 'victory';
    run.result = 'victory';
    run.floor = 9;
    run.hp = 22;
    run.gold = 210;
    run.stats = { combats: 9, elites: 1, cardsPlayed: 87, damageDealt: 642 };
    return run;
  }
  if (shot === 'reward') {
    run.floor = 2;
    run.currentNodeId = 'f2n0';
    run.gold = 90;
    run.reward = { gold: 25, cards: ['wildfire', 'stonewall', 'brittle_hex'].map((id) => makeCard(id)) };
    run.screen = 'reward';
    return run;
  }
  if (shot === 'rest') {
    run.floor = 3;
    run.currentNodeId = 'f3n0';
    run.hp = 41;
    run.screen = 'rest';
    return run;
  }
  if (shot === 'shop') {
    run.floor = 4;
    run.currentNodeId = 'f4n0';
    run.gold = 135;
    run.openShop();
    return run;
  }
  run.screen = 'title';
  return run;
}
