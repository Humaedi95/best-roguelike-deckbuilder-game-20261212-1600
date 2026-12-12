// Turn engine: energy, draw, card play, damage math, enemy intents, powers.
// One Combat owns a single fight; the Run owns the deck and the map.

import { CARD_DEFS, cardCost, cardDamage, cardBlock } from './cards.js';
import { makeEnemy, rollIntent } from './enemies.js';
import { sfx } from './audio.js';

export class Combat {
  constructor(run, enemyIds) {
    this.run = run;
    this.rng = run.rng;
    this.enemies = enemyIds.map((id) => makeEnemy(id, this.rng));
    this.drawPile = run.rng.shuffle(run.deck.map((c) => ({ ...c })));
    this.hand = [];
    this.discardPile = [];
    this.powers = []; // { id, name } — powers in play for this fight
    this.energy = 0;
    this.energyMax = 3;
    this.block = 0;
    this.strength = 0;
    this.weak = 0;
    this.vulnerable = 0;
    this.doubleNext = 0;
    this.turn = 0;
    this.phase = 'player'; // player | enemy | won | lost
    this.selected = 0;
    this.floaters = []; // { who: 'enemy'|'player', index, text, color, t }
    this.enemies.forEach((e) => rollIntent(e, this.rng));
    this.startTurn();
  }

  aliveEnemies() {
    return this.enemies.filter((e) => e.hp > 0);
  }

  targetEnemy() {
    const alive = this.aliveEnemies();
    if (alive.length === 0) return null;
    return alive[Math.min(this.selected, alive.length - 1)];
  }

  addFloater(who, index, text, color) {
    this.floaters.push({ who, index, text, color, t: 0 });
  }

  updateFloaters(dt) {
    for (const f of this.floaters) f.t += dt;
    this.floaters = this.floaters.filter((f) => f.t < 1.1);
  }

  startTurn() {
    this.turn++;
    this.block = 0;
    this.energy = this.energyMax;
    for (const p of this.powers) {
      if (p.id === 'burning_focus') {
        this.strength += 1;
        this.addFloater('player', 0, '+1 STR', '#e5c53d');
      }
    }
    this.drawCards(5);
  }

  drawCards(n) {
    for (let i = 0; i < n; i++) {
      if (this.hand.length >= 10) return;
      if (this.drawPile.length === 0) {
        if (this.discardPile.length === 0) return;
        this.drawPile = this.rng.shuffle(this.discardPile);
        this.discardPile = [];
      }
      this.hand.push(this.drawPile.pop());
    }
  }

  playCard(index) {
    if (this.phase !== 'player') return false;
    const card = this.hand[index];
    if (!card) return false;
    const cost = cardCost(card);
    if (cost > this.energy) return false;
    const def = CARD_DEFS[card.id];
    this.energy -= cost;
    this.hand.splice(index, 1);
    this.run.stats.cardsPlayed++;

    if (def.type === 'power') {
      this.powers.push({ id: card.id, name: def.name });
      if (def.strength) {
        this.strength += card.upgraded ? def.strength + (def.upStrength || 0) : def.strength;
        this.addFloater('player', 0, `+${card.upgraded ? def.strength + (def.upStrength || 0) : def.strength} STR`, '#e5c53d');
      }
      sfx('play');
      return true;
    }

    const target = this.targetEnemy();
    if (def.damage && target) {
      if (def.target === 'all') {
        for (const e of this.aliveEnemies()) this.dealDamageTo(e, cardDamage(card));
      } else {
        this.dealDamageTo(target, cardDamage(card));
      }
      sfx('hit');
    }
    if (def.block) {
      this.block += cardBlock(card);
      this.addFloater('player', 0, `+${cardBlock(card)} Block`, '#7fb2e5');
      sfx('play');
    }
    if (def.draw) {
      this.drawCards(card.upgraded ? def.draw + (def.upDraw || 0) : def.draw);
      sfx('draw');
    }
    if (def.energy) {
      this.energy += card.upgraded ? def.energy + (def.upEnergy || 0) : def.energy;
      sfx('draw');
    }
    if (def.weak && target) {
      const amt = card.upgraded ? def.weak + (def.upWeak || 0) : def.weak;
      if (def.target === 'all') {
        for (const e of this.aliveEnemies()) e.weak += amt;
      } else {
        target.weak += amt;
      }
      this.addFloater('enemy', this.enemies.indexOf(target), `Weak ${amt}`, '#b06fd6');
    }
    if (def.vulnerable && target) {
      const amt = card.upgraded ? def.vulnerable + (def.upVulnerable || 0) : def.vulnerable;
      target.vulnerable += amt;
      this.addFloater('enemy', this.enemies.indexOf(target), `Vuln ${amt}`, '#ff8fb0');
    }
    if (def.heal) {
      const amt = card.upgraded ? def.heal + (def.upHeal || 0) : def.heal;
      this.run.hp = Math.min(this.run.maxHp, this.run.hp + amt);
      this.addFloater('player', 0, `+${amt} HP`, '#58b368');
      sfx('heal');
    }
    if (def.doubleNext) {
      this.doubleNext += def.doubleNext;
      this.addFloater('player', 0, 'Double next Attack!', '#e5c53d');
    }
    if (!def.damage && !def.block) sfx('play');

    this.discardPile.push(card);
    if (this.aliveEnemies().length === 0) this.phase = 'won';
    return true;
  }

  dealDamageTo(enemy, base) {
    let dmg = base + this.strength;
    if (this.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (this.doubleNext > 0) {
      dmg *= 2;
      this.doubleNext--;
    }
    if (enemy.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
    dmg = Math.max(0, dmg);
    const blocked = Math.min(enemy.block, dmg);
    enemy.block -= blocked;
    const hurt = dmg - blocked;
    enemy.hp -= hurt;
    this.run.stats.damageDealt += hurt;
    this.addFloater('enemy', this.enemies.indexOf(enemy), `-${hurt}`, hurt > 0 ? '#ffd23d' : '#9fb4c8');
    if (enemy.hp <= 0) {
      enemy.hp = 0;
      this.addFloater('enemy', this.enemies.indexOf(enemy), 'DEFEATED', '#ff6b6b');
    }
  }

  damagePlayer(dmg) {
    const blocked = Math.min(this.block, dmg);
    this.block -= blocked;
    const hurt = dmg - blocked;
    this.run.hp -= hurt;
    this.addFloater('player', 0, hurt > 0 ? `-${hurt}` : 'Blocked', hurt > 0 ? '#ff6b6b' : '#7fb2e5');
    if (hurt > 0) sfx('hurt');
  }

  endTurn() {
    if (this.phase !== 'player') return;
    this.phase = 'enemy';
    this.discardPile.push(...this.hand);
    this.hand = [];
    for (const e of this.aliveEnemies()) this.enemyAct(e);
    if (this.run.hp <= 0) {
      this.run.hp = 0;
      this.phase = 'lost';
      return;
    }
    if (this.weak > 0) this.weak--;
    if (this.vulnerable > 0) this.vulnerable--;
    for (const e of this.aliveEnemies()) {
      if (e.weak > 0) e.weak--;
      if (e.vulnerable > 0) e.vulnerable--;
      e.block = 0;
      rollIntent(e, this.rng);
    }
    this.phase = 'player';
    this.startTurn();
  }

  enemyAct(e) {
    const it = e.intent;
    if (!it) return;
    let dmg = (it.damage || 0) + e.strength;
    if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (it.kind === 'attack' || it.kind === 'attack_debuff' || it.kind === 'block_attack') {
      const hits = it.hits || 1;
      for (let h = 0; h < hits; h++) this.damagePlayer(Math.max(0, dmg));
    }
    if (it.block) {
      e.block += it.block;
      this.addFloater('enemy', this.enemies.indexOf(e), `+${it.block} Block`, '#7fb2e5');
    }
    if (it.strength) {
      e.strength += it.strength;
      this.addFloater('enemy', this.enemies.indexOf(e), `+${it.strength} STR`, '#e5c53d');
    }
    if (it.weak) {
      this.weak += it.weak;
      this.addFloater('player', 0, `Weak ${it.weak}`, '#b06fd6');
    }
    if (it.vulnerable) {
      this.vulnerable += it.vulnerable;
      this.addFloater('player', 0, `Vuln ${it.vulnerable}`, '#ff8fb0');
    }
  }
}
