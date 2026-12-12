// All drawing: combat, map, cards, enemies, intents, screens.
// One render pass per frame; clickable regions are registered as hotspots.

import { CARD_DEFS, cardCost, cardText } from './cards.js';
import { ENEMY_DEFS, intentSummary } from './enemies.js';
import { ROOM_LABELS, ROOM_COLORS } from './map.js';

const W = 1280;
const H = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawButton(ctx, S, id, x, y, w, h, label, opts = {}) {
  const hover = S.ui.hover === id;
  ctx.fillStyle = hover ? (opts.hoverBg || '#e07840') : (opts.bg || '#3a2a1e');
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = opts.border || '#e5c53d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = opts.fg || '#ffe9b0';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  S.ui.hotspots.push({ id, x, y, w, h, onClick: opts.onClick });
}

function drawBar(ctx, x, y, w, h, frac, fill, bg) {
  ctx.fillStyle = bg || '#1a1210';
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    rr(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

// ---- card art icons (simple vector marks, one per card family) ----
function drawCardIcon(ctx, id, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#ffe9b0';
  ctx.strokeStyle = '#ffe9b0';
  ctx.lineWidth = 2;
  if (id === 'ember_slash' || id === 'coal_pierce' || id === 'wildfire') {
    // sword
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.28, -s * 0.2);
    ctx.lineTo(s * 0.28, s * 0.5);
    ctx.lineTo(-s * 0.28, s * 0.5);
    ctx.lineTo(-s * 0.28, -s * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-s * 0.5, s * 0.5, s, s * 0.18);
  } else if (id === 'cinder_jab') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a2e22';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'spark_burst') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * s * 0.2, Math.sin(a) * s * 0.2);
      ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'ashen_guard' || id === 'stonewall') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.8);
    ctx.lineTo(s * 0.7, -s * 0.4);
    ctx.lineTo(s * 0.7, s * 0.2);
    ctx.quadraticCurveTo(s * 0.7, s * 0.8, 0, s);
    ctx.quadraticCurveTo(-s * 0.7, s * 0.8, -s * 0.7, s * 0.2);
    ctx.lineTo(-s * 0.7, -s * 0.4);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'kindle_insight') {
    ctx.beginPath();
    ctx.arc(-s * 0.3, 0, s * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s * 0.35, -s * 0.1, s * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'ember_surge' || id === 'burning_focus') {
    // flame
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.8, -s * 0.2, s * 0.5, s * 0.4);
    ctx.quadraticCurveTo(s * 0.2, s * 0.9, 0, s * 0.9);
    ctx.quadraticCurveTo(-s * 0.5, s * 0.9, -s * 0.5, s * 0.3);
    ctx.quadraticCurveTo(-s * 0.7, -s * 0.3, 0, -s);
    ctx.closePath();
    ctx.fill();
  } else if (id === 'soot_cloud' || id === 'brittle_hex') {
    ctx.beginPath();
    ctx.arc(-s * 0.4, s * 0.2, s * 0.45, 0, Math.PI * 2);
    ctx.arc(s * 0.1, -s * 0.2, s * 0.5, 0, Math.PI * 2);
    ctx.arc(s * 0.5, s * 0.25, s * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'warm_hearth') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.7);
    ctx.lineTo(s * 0.7, s * 0.1);
    ctx.lineTo(s * 0.7, s * 0.7);
    ctx.lineTo(-s * 0.7, s * 0.7);
    ctx.lineTo(-s * 0.7, s * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.35, -s * 0.55);
    ctx.lineTo(-s * 0.35, -s * 0.55);
    ctx.closePath();
    ctx.fill();
  } else {
    // double_spark: two bolts
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s);
    ctx.lineTo(-s * 0.5, s * 0.1);
    ctx.lineTo(-s * 0.15, s * 0.1);
    ctx.lineTo(-s * 0.35, s);
    ctx.lineTo(s * 0.2, -s * 0.1);
    ctx.lineTo(-s * 0.1, -s * 0.1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

const TYPE_STYLE = {
  attack: { bg: '#5a2418', border: '#e07840', label: 'ATTACK' },
  skill: { bg: '#1e3a5f', border: '#7fb2e5', label: 'SKILL' },
  power: { bg: '#452a63', border: '#b06fd6', label: 'POWER' },
};

export function drawCard(ctx, S, card, x, y, w, h, opts = {}) {
  const def = CARD_DEFS[card.id];
  const style = TYPE_STYLE[def.type];
  const hover = opts.hover || false;
  const playable = opts.playable !== false;
  const yy = hover ? y - 26 : y;
  ctx.save();
  if (!playable) ctx.globalAlpha = 0.55;
  ctx.fillStyle = style.bg;
  rr(ctx, x, yy, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = hover ? '#ffe9b0' : style.border;
  ctx.lineWidth = hover ? 3 : 2;
  ctx.stroke();
  // cost orb
  ctx.fillStyle = '#e5c53d';
  ctx.beginPath();
  ctx.arc(x + 20, yy + 20, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241505';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(cardCost(card)), x + 20, yy + 21);
  // name (shifted right so the cost orb never covers its first letter)
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(def.name, x + w / 2 + 10, yy + 20);
  // type label
  ctx.fillStyle = style.border;
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.fillText(style.label + (card.upgraded ? ' + ' : ''), x + w / 2, yy + 38);
  // art panel
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, x + 14, yy + 48, w - 28, 62, 6);
  ctx.fill();
  drawCardIcon(ctx, card.id, x + w / 2, yy + 79, 22);
  // text
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const lines = wrapText(ctx, cardText(card), w - 28);
  lines.forEach((ln, i) => ctx.fillText(ln, x + 14, yy + 132 + i * 15));
  ctx.restore();
  if (opts.hotspot) {
    S.ui.hotspots.push({ id: opts.hotspot, x, y: yy, w, h, onClick: opts.onClick });
  }
  return { x, y: yy, w, h };
}

// ---- enemy drawing ----
function drawEnemyBody(ctx, e, x, y, r) {
  const def = ENEMY_DEFS[e.id];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = def.color;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3;
  if (def.shape === 'golem') {
    rr(ctx, -r * 0.85, -r * 0.85, r * 1.7, r * 1.7, 10);
    ctx.fill();
    ctx.stroke();
  } else if (def.shape === 'bat') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.2);
    ctx.lineTo(-r * 1.5, -r * 0.9);
    ctx.lineTo(-r * 1.1, r * 0.3);
    ctx.lineTo(-r * 0.5, r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r * 0.4, -r * 0.2);
    ctx.lineTo(r * 1.5, -r * 0.9);
    ctx.lineTo(r * 1.1, r * 0.3);
    ctx.lineTo(r * 0.5, r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (def.shape === 'wisp') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.9, -r * 0.2, r * 0.6, r * 0.5);
    ctx.quadraticCurveTo(r * 0.3, r, 0, r);
    ctx.quadraticCurveTo(-r * 0.6, r, -r * 0.6, r * 0.4);
    ctx.quadraticCurveTo(-r * 0.8, -r * 0.3, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (def.shape === 'hound') {
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(-r * 0.4, -r * 0.7);
    ctx.lineTo(r * 0.6, -r * 0.5);
    ctx.lineTo(r, 0);
    ctx.lineTo(r * 0.5, r * 0.7);
    ctx.lineTo(-r * 0.5, r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // ears
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.55);
    ctx.lineTo(-r * 0.7, -r * 1.1);
    ctx.lineTo(-r * 0.2, -r * 0.7);
    ctx.closePath();
    ctx.fill();
  } else if (def.shape === 'queen') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // crown
    ctx.fillStyle = '#e5c53d';
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.75);
    ctx.lineTo(-r * 0.55, -r * 1.1);
    ctx.lineTo(-r * 0.25, -r * 0.85);
    ctx.lineTo(0, -r * 1.18);
    ctx.lineTo(r * 0.25, -r * 0.85);
    ctx.lineTo(r * 0.55, -r * 1.1);
    ctx.lineTo(r * 0.55, -r * 0.75);
    ctx.closePath();
    ctx.fill();
  } else {
    // mite / brute: round body
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (def.shape === 'brute') {
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.arc(-r * 0.35, -r * 0.4, r * 0.35, 0, Math.PI * 2);
      ctx.arc(r * 0.4, -r * 0.35, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (def.shape === 'mite') {
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 4;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(i * r * 0.5, r * 0.6);
        ctx.lineTo(i * r * 0.8, r * 1.25);
        ctx.stroke();
      }
    }
  }
  // eyes
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-r * 0.28, -r * 0.15, r * 0.16, 0, Math.PI * 2);
  ctx.arc(r * 0.28, -r * 0.15, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1210';
  ctx.beginPath();
  ctx.arc(-r * 0.28, -r * 0.15, r * 0.08, 0, Math.PI * 2);
  ctx.arc(r * 0.28, -r * 0.15, r * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function intentColor(kind) {
  if (kind === 'attack' || kind === 'attack_debuff' || kind === 'block_attack') return '#d64545';
  if (kind === 'block' || kind === 'block_buff') return '#7fb2e5';
  if (kind === 'buff') return '#e5c53d';
  return '#b06fd6';
}

function drawIntentIcon(ctx, kind, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  if (kind === 'attack' || kind === 'attack_debuff' || kind === 'block_attack') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, s * 0.6);
    ctx.lineTo(s * 0.5, -s * 0.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s * 0.5, -s * 0.6);
    ctx.lineTo(s * 0.1, -s * 0.55);
    ctx.lineTo(s * 0.45, -s * 0.15);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'block' || kind === 'block_buff') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.7);
    ctx.lineTo(s * 0.6, -s * 0.35);
    ctx.lineTo(s * 0.6, s * 0.2);
    ctx.quadraticCurveTo(s * 0.6, s * 0.7, 0, s * 0.85);
    ctx.quadraticCurveTo(-s * 0.6, s * 0.7, -s * 0.6, s * 0.2);
    ctx.lineTo(-s * 0.6, -s * 0.35);
    ctx.closePath();
    ctx.stroke();
  } else if (kind === 'buff' || kind === 'block_buff') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.6, s * 0.1);
    ctx.lineTo(0, -s * 0.6);
    ctx.lineTo(s * 0.6, s * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.6, s * 0.6);
    ctx.lineTo(0, -s * 0.1);
    ctx.lineTo(s * 0.6, s * 0.6);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-s * 0.6, -s * 0.1);
    ctx.lineTo(0, s * 0.6);
    ctx.lineTo(s * 0.6, -s * 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.6, -s * 0.6);
    ctx.lineTo(0, s * 0.1);
    ctx.lineTo(s * 0.6, -s * 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStatusChips(ctx, x, y, e) {
  const chips = [];
  if (e.block > 0) chips.push({ t: `🛡 ${e.block}`, c: '#7fb2e5' });
  if (e.strength > 0) chips.push({ t: `STR ${e.strength}`, c: '#e5c53d' });
  if (e.weak > 0) chips.push({ t: `Weak ${e.weak}`, c: '#b06fd6' });
  if (e.vulnerable > 0) chips.push({ t: `Vuln ${e.vulnerable}`, c: '#ff8fb0' });
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let cx = x - ((chips.length - 1) * 34);
  for (const chip of chips) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    rr(ctx, cx - 32, y - 10, 64, 20, 10);
    ctx.fill();
    ctx.fillStyle = chip.c;
    ctx.fillText(chip.t, cx, y + 1);
    cx += 68;
  }
}

// ---- screens ----
function drawTopBar(ctx, S) {
  const run = S.run;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#e5c53d';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBERDEEP DELVE', 18, 20);
  ctx.fillStyle = '#c8b89a';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`Floor ${run.floor} / 9  ·  Deck ${run.deck.length} cards`, 18, 40);
  // player HP bar, centre
  ctx.fillStyle = '#c8b89a';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HP', 470, 20);
  drawBar(ctx, 500, 12, 260, 18, run.hp / run.maxHp, '#58b368');
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${run.hp} / ${run.maxHp}`, 630, 22);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e5c53d';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(`Gold ${run.gold}`, 800, 21);
  ctx.fillStyle = '#c8b89a';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('M: mute', 1150, 21);
}

function drawFloaters(ctx, S) {
  const c = S.run.combat;
  if (!c) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const f of c.floaters) {
    let x = 120;
    let y = 330;
    if (f.who === 'enemy') {
      const e = c.enemies[f.index];
      if (!e || e.sx === undefined) continue;
      x = e.sx;
      y = e.sy - 80;
    }
    const alpha = Math.max(0, 1 - f.t);
    ctx.globalAlpha = alpha;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, x, y - f.t * 46);
  }
  ctx.restore();
}

function drawCombat(ctx, S) {
  const run = S.run;
  const c = run.combat;
  drawTopBar(ctx, S);
  // enemies
  const alive = c.enemies;
  const n = alive.length;
  const spacing = n === 1 ? 0 : 220;
  const startX = 640 - ((n - 1) * spacing) / 2;
  alive.forEach((e, i) => {
    const x = startX + i * spacing;
    const def = ENEMY_DEFS[e.id];
    const y = def.boss ? 275 : def.elite ? 258 : 250;
    const r = def.boss ? 72 : def.elite ? 62 : 52;
    e.sx = x;
    e.sy = y;
    const dead = e.hp <= 0;
    // intent bubble
    if (!dead && e.intent) {
      const label = intentSummary(e.intent);
      ctx.fillStyle = intentColor(e.intent.kind);
      rr(ctx, x - 78, 92, 156, 34, 17);
      ctx.fill();
      drawIntentIcon(ctx, e.intent.kind, x - 58, 109, 11);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x - 40, 110);
      ctx.fillStyle = '#c8b89a';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('INTENT — acts next turn', x, 140);
    }
    // name + hp bar
    ctx.fillStyle = dead ? '#777' : '#ffe9b0';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(e.name, x, 168);
    drawBar(ctx, x - 60, 178, 120, 12, e.hp / e.maxHp, '#d64545');
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(`${e.hp} / ${e.maxHp}`, x, 185);
    // body
    ctx.save();
    if (dead) ctx.globalAlpha = 0.25;
    drawEnemyBody(ctx, e, x, y, r);
    ctx.restore();
    if (!dead) drawStatusChips(ctx, x, y + r + 22, e);
    // target ring
    const target = c.targetEnemy();
    if (target === e) {
      ctx.strokeStyle = '#ffe9b0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r + 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (!dead) {
      S.ui.hotspots.push({
        id: `enemy-${i}`, x: x - r - 12, y: y - r - 12, w: (r + 12) * 2, h: (r + 12) * 2,
        onClick: () => {
          c.selected = c.enemies.indexOf(e);
          S.onSelectEnemy && S.onSelectEnemy(e);
        },
      });
    }
  });

  // player (Lantern Keeper): hooded cloak, face, and a held lantern
  const px = 120;
  const py = 380;
  ctx.fillStyle = '#2c4a6b';
  ctx.beginPath();
  ctx.moveTo(px - 30, py + 34);
  ctx.lineTo(px - 16, py - 18);
  ctx.lineTo(px + 16, py - 18);
  ctx.lineTo(px + 30, py + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(px, py - 30, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c4a6b';
  ctx.beginPath();
  ctx.arc(px, py - 34, 15, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px + 18, py - 6);
  ctx.lineTo(px + 40, py - 22);
  ctx.stroke();
  ctx.fillStyle = '#e5c53d';
  ctx.beginPath();
  ctx.arc(px + 44, py - 28, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(229,197,61,0.25)';
  ctx.beginPath();
  ctx.arc(px + 44, py - 28, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('YOU — Lantern Keeper', px, py + 52);
  drawStatusChips(ctx, px, py + 74, { block: c.block, strength: c.strength, weak: c.weak, vulnerable: c.vulnerable });
  if (c.doubleNext > 0) {
    ctx.fillStyle = '#e5c53d';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('Next Attack x2!', px, py + 100);
  }
  // powers in play
  if (c.powers.length > 0) {
    ctx.fillStyle = '#b06fd6';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Powers: ' + c.powers.map((p) => p.name).join(', '), 300, 470);
  }

  // energy orb
  ctx.fillStyle = '#2a1c10';
  ctx.beginPath();
  ctx.arc(120, 520, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e5c53d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#e5c53d';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(c.energy), 120, 518);
  ctx.fillStyle = '#c8b89a';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillText('ENERGY', 120, 572);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(`Turn ${c.turn}`, 120, 590);

  // hand — cards fan out; the hovered card is drawn last so it sits on top
  const hand = c.hand;
  const cw = 145;
  const ch = 195;
  const gap = hand.length > 1 ? Math.min(132, (940 - cw) / (hand.length - 1)) : 132;
  const totalW = hand.length * gap + (cw - gap);
  const hx0 = (W - totalW) / 2;
  const hy = 505;
  const hoverIdx = hand.findIndex((_, i) => S.ui.hover === `card-${i}`);
  const cardX = (i) => hx0 + i * gap;
  hand.forEach((card, i) => {
    if (i === hoverIdx) return;
    drawCard(ctx, S, card, cardX(i), hy, cw, ch, {
      hover: false, playable: cardCost(card) <= c.energy && c.phase === 'player',
      hotspot: `card-${i}`,
      onClick: () => S.onPlayCard && S.onPlayCard(i),
    });
    ctx.fillStyle = '#c8b89a';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`[${(i + 1) % 10}]`, cardX(i) + cw / 2, hy + ch + 14);
  });
  if (hoverIdx >= 0) {
    const card = hand[hoverIdx];
    drawCard(ctx, S, card, cardX(hoverIdx), hy, cw, ch, {
      hover: true, playable: cardCost(card) <= c.energy && c.phase === 'player',
      hotspot: `card-${hoverIdx}`,
      onClick: () => S.onPlayCard && S.onPlayCard(hoverIdx),
    });
    ctx.fillStyle = '#c8b89a';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`[${(hoverIdx + 1) % 10}]`, cardX(hoverIdx) + cw / 2, hy + ch + 14);
  }

  // deck / discard piles
  ctx.fillStyle = '#3a2a1e';
  rr(ctx, 1090, 500, 74, 100, 8);
  ctx.fill();
  ctx.strokeStyle = '#e5c53d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DECK', 1127, 540);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(String(c.drawPile.length), 1127, 568);
  ctx.fillStyle = '#3a2a1e';
  rr(ctx, 1178, 500, 74, 100, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText('DISCARD', 1215, 540);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(String(c.discardPile.length), 1215, 568);

  // end turn
  drawButton(ctx, S, 'end-turn', 1090, 622, 162, 48, c.phase === 'player' ? 'END TURN [Space]' : 'ENEMIES…', {
    onClick: () => S.onEndTurn && S.onEndTurn(),
    bg: c.phase === 'player' ? '#7a2e22' : '#333',
  });

  if (c.phase === 'won') {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#58b368';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VICTORY!', 640, 330);
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('The room is yours. Claim your reward…', 640, 380);
  } else if (c.phase === 'lost') {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#d64545';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('YOU FELL…', 640, 330);
  }
  drawFloaters(ctx, S);
}

function drawMapNodeIcon(ctx, type, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#1a1210';
  ctx.fillStyle = '#1a1210';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  if (type === 'combat') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, s * 0.5);
    ctx.lineTo(s * 0.5, -s * 0.5);
    ctx.moveTo(s * 0.5, s * 0.5);
    ctx.lineTo(-s * 0.5, -s * 0.5);
    ctx.stroke();
  } else if (type === 'elite') {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      const a2 = a + Math.PI / 5;
      ctx.lineTo(Math.cos(a) * s, Math.sin(a) * s);
      ctx.lineTo(Math.cos(a2) * s * 0.45, Math.sin(a2) * s * 0.45);
    }
    ctx.closePath();
    ctx.fill();
  } else if (type === 'rest') {
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.7);
    ctx.lineTo(s * 0.7, s * 0.1);
    ctx.lineTo(s * 0.7, s * 0.7);
    ctx.lineTo(-s * 0.7, s * 0.7);
    ctx.lineTo(-s * 0.7, s * 0.1);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'treasure') {
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.7, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.7, 0);
    ctx.closePath();
    ctx.fill();
  } else if (type === 'shop') {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e5c53d';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 1);
  } else if (type === 'boss') {
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, s * 0.5);
    ctx.lineTo(-s * 0.7, -s * 0.4);
    ctx.lineTo(-s * 0.3, -s * 0.1);
    ctx.lineTo(0, -s * 0.6);
    ctx.lineTo(s * 0.3, -s * 0.1);
    ctx.lineTo(s * 0.7, -s * 0.4);
    ctx.lineTo(s * 0.7, s * 0.5);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMap(ctx, S) {
  const run = S.run;
  drawTopBar(ctx, S);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CHOOSE YOUR PATH', 640, 92);
  ctx.fillStyle = '#c8b89a';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Every room moves the run forward. The boss at the bottom ends it.', 640, 116);
  // links
  ctx.strokeStyle = 'rgba(255,233,176,0.35)';
  ctx.lineWidth = 2;
  for (const node of run.map.nodes) {
    for (const linkId of node.links) {
      const to = run.map.nodes.find((n) => n.id === linkId);
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
  }
  const available = new Set(run.availableNodes().map((n) => n.id));
  const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 300);
  for (const node of run.map.nodes) {
    const y = node.y;
    const isCurrent = node.id === run.currentNodeId;
    const isAvail = available.has(node.id);
    const isVisited = run.visited.has(node.id);
    const r = node.type === 'boss' ? 26 : 20;
    if (isAvail) {
      ctx.strokeStyle = `rgba(229,197,61,${0.5 + pulse * 0.5})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(node.x, y, r + 8, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = isVisited && !isCurrent ? '#4a3a28' : ROOM_COLORS[node.type];
    ctx.beginPath();
    ctx.arc(node.x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isCurrent ? '#ffe9b0' : 'rgba(0,0,0,0.5)';
    ctx.lineWidth = isCurrent ? 3 : 2;
    ctx.stroke();
    drawMapNodeIcon(ctx, node.type, node.x, y, 11);
    ctx.fillStyle = isAvail ? '#ffe9b0' : '#c8b89a';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(ROOM_LABELS[node.type], node.x, y + r + 13);
    if (isAvail) {
      S.ui.hotspots.push({
        id: `node-${node.id}`, x: node.x - r - 8, y: y - r - 8, w: (r + 8) * 2, h: (r + 8) * 2,
        onClick: () => S.onChooseNode && S.onChooseNode(node),
      });
    }
  }
  // legend
  ctx.fillStyle = '#c8b89a';
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Fight  ·  Elite  ·  Rest  ·  Treasure  ·  Shop  ·  BOSS', 18, 700);
  ctx.textAlign = 'right';
  ctx.fillText('Click a glowing room to enter it', 1262, 700);
}

function drawReward(ctx, S) {
  const run = S.run;
  drawTopBar(ctx, S);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ROOM CLEARED — CHOOSE A CARD', 640, 110);
  ctx.fillStyle = '#58b368';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`+${run.reward.gold} gold`, 640, 142);
  const cards = run.reward.cards;
  const cw = 170;
  const ch = 235;
  const gap = 210;
  let x = 640 - ((cards.length - 1) * gap) / 2 - cw / 2;
  cards.forEach((card, i) => {
    const hover = S.ui.hover === `reward-${i}`;
    drawCard(ctx, S, card, x, 190, cw, ch, {
      hover, hotspot: `reward-${i}`,
      onClick: () => S.onTakeReward && S.onTakeReward(i),
    });
    x += gap;
  });
  drawButton(ctx, S, 'skip-reward', 565, 480, 150, 46, 'Skip', {
    onClick: () => S.onSkipReward && S.onSkipReward(),
  });
  ctx.fillStyle = '#c8b89a';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('The card joins your deck for the rest of the run.', 640, 560);
}

function drawRest(ctx, S) {
  const run = S.run;
  drawTopBar(ctx, S);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('REST SITE — THE HEARTH', 640, 150);
  ctx.fillStyle = '#c8b89a';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`A warm fire in the dark. HP ${run.hp} / ${run.maxHp} — choose one.`, 640, 185);
  drawButton(ctx, S, 'rest-heal', 390, 280, 220, 90, `Heal ${Math.floor(run.maxHp * 0.3)} HP`, {
    onClick: () => S.onRestHeal && S.onRestHeal(), bg: '#2a5a34', hoverBg: '#58b368',
  });
  drawButton(ctx, S, 'rest-upgrade', 670, 280, 220, 90, 'Upgrade a card', {
    onClick: () => S.onRestUpgrade && S.onRestUpgrade(), bg: '#4a2a6b', hoverBg: '#b06fd6',
  });
  ctx.fillStyle = '#c8b89a';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Upgrading makes a random card in your deck stronger.', 640, 420);
}

function drawShop(ctx, S) {
  const run = S.run;
  drawTopBar(ctx, S);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('COAL MARKET', 640, 110);
  ctx.fillStyle = '#e5c53d';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(`Your gold: ${run.gold}`, 640, 142);
  const stock = run.shop.stock;
  const cw = 170;
  const ch = 235;
  const gap = 210;
  let x = 640 - ((stock.length - 1) * gap) / 2 - cw / 2;
  stock.forEach((item, i) => {
    const hover = S.ui.hover === `shop-${i}`;
    if (item.sold) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      rr(ctx, x, 190, cw, ch, 10);
      ctx.fill();
      ctx.fillStyle = '#58b368';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SOLD', x + cw / 2, 310);
    } else {
      drawCard(ctx, S, item.card, x, 190, cw, ch, {
        hover, hotspot: `shop-${i}`,
        onClick: () => S.onBuyShop && S.onBuyShop(i),
      });
      ctx.fillStyle = '#e5c53d';
      ctx.font = 'bold 17px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${item.price} gold`, x + cw / 2, 460);
    }
    x += gap;
  });
  drawButton(ctx, S, 'leave-shop', 565, 500, 150, 46, 'Leave shop', {
    onClick: () => S.onLeaveShop && S.onLeaveShop(),
  });
}

function drawTitle(ctx, S) {
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERDEEP DELVE', 640, 180);
  ctx.fillStyle = '#e07840';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('A roguelike deckbuilder', 640, 225);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '16px system-ui, sans-serif';
  const lines = [
    'You are the Lantern Keeper. Descend the ember mine,',
    'fight with cards, read every enemy intent,',
    'and slay the Ember Queen at the bottom to end the run.',
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, 640, 280 + i * 26));
  drawButton(ctx, S, 'start', 520, 390, 240, 60, 'BEGIN THE DELVE', {
    onClick: () => S.onStart && S.onStart(), bg: '#7a2e22', hoverBg: '#e07840',
  });
  ctx.fillStyle = '#c8b89a';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Click a card or press 1–0 to play it · Space ends your turn · Click an enemy to aim', 640, 490);
  ctx.fillText('Each turn: 3 energy, draw 5 cards · Win fights to add cards to your deck', 640, 516);
}

function drawEndScreen(ctx, S, victory) {
  const run = S.run;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = victory ? '#e5c53d' : '#d64545';
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(victory ? 'THE EMBER QUEEN FALLS!' : 'THE LANTERN GOES OUT', 640, 190);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(victory ? 'RUN COMPLETE — You conquered the Emberdeep!' : 'Your run ends here. The mine keeps its embers.', 640, 240);
  ctx.fillStyle = '#f5e6c8';
  ctx.font = '18px system-ui, sans-serif';
  const stats = [
    `Floors reached: ${run.floor} / 9`,
    `Fights won: ${run.stats.combats}  ·  Elites faced: ${run.stats.elites}`,
    `Cards played: ${run.stats.cardsPlayed}  ·  Damage dealt: ${run.stats.damageDealt}`,
    `Gold: ${run.gold}  ·  Deck: ${run.deck.length} cards`,
  ];
  stats.forEach((ln, i) => ctx.fillText(ln, 640, 310 + i * 32));
  drawButton(ctx, S, 'again', 520, 470, 240, 56, 'DELVE AGAIN [R]', {
    onClick: () => S.onRestart && S.onRestart(), bg: '#7a2e22', hoverBg: '#e07840',
  });
}

export function render(ctx, S) {
  S.ui.hotspots = [];
  // background: deep mine gradient + ember dots
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#241a12');
  g.addColorStop(0.6, '#1a1210');
  g.addColorStop(1, '#120c08');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(229,197,61,0.10)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173) % W;
    const y = (i * 97 + 40) % H;
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  const screen = S.run.screen;
  if (screen === 'title') drawTitle(ctx, S);
  else if (screen === 'map') drawMap(ctx, S);
  else if (screen === 'combat') drawCombat(ctx, S);
  else if (screen === 'reward') drawReward(ctx, S);
  else if (screen === 'rest') drawRest(ctx, S);
  else if (screen === 'shop') drawShop(ctx, S);
  else if (screen === 'victory') drawEndScreen(ctx, S, true);
  else if (screen === 'defeat') drawEndScreen(ctx, S, false);

  // toast
  if (S.run.toast && S.toastT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, S.toastT);
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    const tw = ctx.measureText(S.run.toast).width + 40;
    rr(ctx, 640 - tw / 2, 640, tw, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(S.run.toast, 640, 659);
    ctx.restore();
  }
}
