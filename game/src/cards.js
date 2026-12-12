// Card pool: every card's definition, cost, effect values and upgrades.
// An original set for Emberdeep Delve — no borrowed names or cards.

export const CARD_DEFS = {
  ember_slash: { name: 'Ember Slash', cost: 1, type: 'attack', damage: 6, upDamage: 3, text: 'Deal 6 damage.' },
  cinder_jab: { name: 'Cinder Jab', cost: 0, type: 'attack', damage: 3, upDamage: 2, text: 'Deal 3 damage.' },
  wildfire: { name: 'Wildfire', cost: 2, type: 'attack', damage: 11, upDamage: 4, text: 'Deal 11 damage.' },
  spark_burst: { name: 'Spark Burst', cost: 1, type: 'attack', damage: 4, upDamage: 3, target: 'all', text: 'Deal 4 damage to ALL enemies.' },
  coal_pierce: { name: 'Coal Pierce', cost: 1, type: 'attack', damage: 8, upDamage: 3, text: 'Deal 8 damage.' },
  ashen_guard: { name: 'Ashen Guard', cost: 1, type: 'skill', block: 5, upBlock: 3, text: 'Gain 5 Block.' },
  stonewall: { name: 'Stonewall', cost: 2, type: 'skill', block: 11, upBlock: 4, text: 'Gain 11 Block.' },
  kindle_insight: { name: 'Kindle Insight', cost: 1, type: 'skill', draw: 2, upDraw: 1, text: 'Draw 2 cards.' },
  ember_surge: { name: 'Ember Surge', cost: 0, type: 'skill', energy: 1, upEnergy: 1, draw: 1, text: 'Gain 1 Energy. Draw 1 card.' },
  soot_cloud: { name: 'Soot Cloud', cost: 1, type: 'skill', weak: 2, upWeak: 1, text: 'Apply 2 Weak.' },
  brittle_hex: { name: 'Brittle Hex', cost: 1, type: 'skill', vulnerable: 2, upVulnerable: 1, text: 'Apply 2 Vulnerable.' },
  burning_focus: { name: 'Burning Focus', cost: 2, type: 'power', strength: 2, upStrength: 1, text: 'Gain 2 Strength. +1 Strength each turn.' },
  warm_hearth: { name: 'Warm Hearth', cost: 1, type: 'skill', heal: 5, upHeal: 3, text: 'Heal 5 HP.' },
  double_spark: { name: 'Double Spark', cost: 1, type: 'skill', doubleNext: 1, upCost: 0, text: 'Your next Attack this turn deals double damage.' },
};

export const STARTER_DECK = [
  'ember_slash', 'ember_slash', 'ember_slash', 'ember_slash',
  'ashen_guard', 'ashen_guard', 'ashen_guard', 'ashen_guard',
  'cinder_jab', 'kindle_insight',
];

export const REWARD_POOL = Object.keys(CARD_DEFS);

export function makeCard(id, upgraded = false) {
  return { id, upgraded };
}

export function cardDef(card) {
  return CARD_DEFS[card.id];
}

export function cardCost(card) {
  const d = CARD_DEFS[card.id];
  if (card.upgraded && d.upCost !== undefined) return d.upCost;
  return d.cost;
}

function num(card, base, up) {
  return card.upgraded && up !== undefined ? base + up : base;
}

// Display text with upgraded numbers baked in.
export function cardText(card) {
  const d = CARD_DEFS[card.id];
  const parts = [];
  if (d.damage) parts.push(`Deal ${num(card, d.damage, d.upDamage)} damage${d.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (d.block) parts.push(`Gain ${num(card, d.block, d.upBlock)} Block.`);
  if (d.draw) parts.push(`Draw ${num(card, d.draw, d.upDraw)} card${num(card, d.draw, d.upDraw) > 1 ? 's' : ''}.`);
  if (d.energy) parts.push(`Gain ${num(card, d.energy, d.upEnergy)} Energy.`);
  if (d.weak) parts.push(`Apply ${num(card, d.weak, d.upWeak)} Weak.`);
  if (d.vulnerable) parts.push(`Apply ${num(card, d.vulnerable, d.upVulnerable)} Vulnerable.`);
  if (d.strength) parts.push(`Gain ${num(card, d.strength, d.upStrength)} Strength. +1 Strength each turn.`);
  if (d.heal) parts.push(`Heal ${num(card, d.heal, d.upHeal)} HP.`);
  if (d.doubleNext) parts.push('Your next Attack this turn deals double damage.');
  return parts.join(' ');
}

export function cardDamage(card) {
  const d = CARD_DEFS[card.id];
  return d.damage ? num(card, d.damage, d.upDamage) : 0;
}

export function cardBlock(card) {
  const d = CARD_DEFS[card.id];
  return d.block ? num(card, d.block, d.upBlock) : 0;
}
