// Run state: HP, gold, deck, the map, room outcomes, rewards and the shop.
// One Run is one attempt at the Emberdeep; the boss room ends it in victory.

import { makeRng } from './random.js';
import { generateMap, nodeById } from './map.js';
import { Combat } from './combat.js';
import { REWARD_POOL, STARTER_DECK, makeCard } from './cards.js';
import { sfx } from './audio.js';

const EARLY_ENEMIES = ['cinder_mite', 'ember_bat', 'ash_wisp'];
const MID_ENEMIES = ['ember_bat', 'ash_wisp', 'coal_golem', 'spark_hound'];
const LATE_ENEMIES = ['coal_golem', 'spark_hound', 'ember_bat', 'ash_wisp'];

export class Run {
  constructor(seed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.hp = 60;
    this.maxHp = 60;
    this.gold = 40;
    this.deck = STARTER_DECK.map((id) => makeCard(id));
    this.map = generateMap(seed);
    this.currentNodeId = 'n0';
    this.floor = 0;
    this.screen = 'map';
    this.combat = null;
    this.reward = null;
    this.shop = null;
    this.toast = null;
    this.result = null;
    this.visited = new Set(['n0']);
    this.stats = { combats: 0, elites: 0, cardsPlayed: 0, damageDealt: 0 };
  }

  availableNodes() {
    const cur = nodeById(this.map, this.currentNodeId);
    return cur.links.map((id) => nodeById(this.map, id));
  }

  chooseNode(node) {
    this.currentNodeId = node.id;
    this.floor = node.floor;
    this.visited.add(node.id);
    sfx('click');
    if (node.type === 'combat') {
      this.startCombat(this.pickCombatEnemies(false));
    } else if (node.type === 'elite') {
      this.stats.elites++;
      this.startCombat(['molten_brute', 'ember_bat']);
    } else if (node.type === 'boss') {
      sfx('boss');
      this.startCombat(['ember_queen', 'ash_wisp']);
    } else if (node.type === 'rest') {
      this.screen = 'rest';
    } else if (node.type === 'treasure') {
      const gold = this.rng.int(40, 70);
      this.gold += gold;
      this.hp = Math.min(this.maxHp, this.hp + 8);
      this.toast = `Treasure! +${gold} gold, +8 HP`;
      sfx('coin');
      this.screen = 'map';
    } else if (node.type === 'shop') {
      this.openShop();
    }
  }

  pickCombatEnemies(elite) {
    if (elite) return ['molten_brute', 'ember_bat'];
    const pool = this.floor <= 2 ? EARLY_ENEMIES : this.floor <= 5 ? MID_ENEMIES : LATE_ENEMIES;
    const count = this.floor <= 1 ? 1 : (this.rng.chance(0.55) ? 2 : 1);
    const picked = this.rng.shuffle(pool).slice(0, count);
    return picked;
  }

  startCombat(ids) {
    this.combat = new Combat(this, ids);
    this.screen = 'combat';
  }

  finishCombat() {
    const won = this.combat.phase === 'won';
    if (!won) {
      this.screen = 'defeat';
      this.result = 'defeat';
      sfx('lose');
      return;
    }
    this.stats.combats++;
    const node = nodeById(this.map, this.currentNodeId);
    if (node.type === 'boss') {
      this.screen = 'victory';
      this.result = 'victory';
      sfx('win');
      return;
    }
    const gold = node.type === 'elite' ? this.rng.int(35, 55) : this.rng.int(15, 30);
    this.gold += gold;
    this.reward = { gold, cards: this.rollRewardCards() };
    this.screen = 'reward';
    sfx('win');
  }

  rollRewardCards() {
    return this.rng.shuffle(REWARD_POOL).slice(0, 3).map((id) => makeCard(id));
  }

  takeReward(i) {
    if (!this.reward) return;
    this.deck.push(this.reward.cards[i]);
    this.reward = null;
    this.screen = 'map';
    sfx('coin');
  }

  skipReward() {
    this.reward = null;
    this.screen = 'map';
  }

  restHeal() {
    const healed = Math.min(this.maxHp - this.hp, Math.floor(this.maxHp * 0.3));
    this.hp += healed;
    this.toast = `Rested by the hearth: +${healed} HP`;
    sfx('heal');
    this.screen = 'map';
  }

  restUpgrade() {
    const upgradable = this.deck.filter((c) => !c.upgraded);
    if (upgradable.length === 0) {
      this.toast = 'Every card is already upgraded!';
      this.screen = 'map';
      return;
    }
    const card = this.rng.pick(upgradable);
    card.upgraded = true;
    this.toast = `Upgraded ${card.id.replace(/_/g, ' ')}!`;
    sfx('coin');
    this.screen = 'map';
  }

  openShop() {
    const stock = this.rng.shuffle(REWARD_POOL).slice(0, 3).map((id) => ({
      card: makeCard(id),
      price: this.rng.int(35, 60),
      sold: false,
    }));
    this.shop = { stock };
    this.screen = 'shop';
  }

  buyShop(i) {
    if (!this.shop) return;
    const item = this.shop.stock[i];
    if (!item || item.sold) return;
    if (this.gold < item.price) {
      this.toast = 'Not enough gold!';
      sfx('deny');
      return;
    }
    this.gold -= item.price;
    this.deck.push(item.card);
    item.sold = true;
    this.toast = `Bought ${item.card.id.replace(/_/g, ' ')} for ${item.price} gold`;
    sfx('coin');
  }

  leaveShop() {
    this.shop = null;
    this.screen = 'map';
  }
}
