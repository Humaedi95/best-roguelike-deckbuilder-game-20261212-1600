// Bootstrap, game loop, screens and input wiring for Emberdeep Delve.

import { Run } from './run.js';
import { render } from './render.js';
import { bindInput } from './input.js';
import { sfx, toggleMute, isMuted } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
const seed = seedParam ? Number(seedParam) : (Date.now() % 100000);
const shot = params.get('shot');

const S = {
  canvas,
  ctx,
  mouse: { x: 0, y: 0 },
  ui: { hotspots: [], hover: null },
  run: null,
  toastT: 0,
  onKey: null,
  onPlayCard: null,
  onEndTurn: null,
  onChooseNode: null,
  onTakeReward: null,
  onSkipReward: null,
  onRestHeal: null,
  onRestUpgrade: null,
  onBuyShop: null,
  onLeaveShop: null,
  onStart: null,
  onRestart: null,
  onSelectEnemy: null,
};

function newRun() {
  S.run = new Run(seed);
  S.run.screen = 'title';
  S.toastT = 0;
}

function startDelve() {
  S.run.screen = 'map';
  S.toastT = 0;
  sfx('click');
}

function playCard(i) {
  const run = S.run;
  if (!run || run.screen !== 'combat' || !run.combat) return;
  const c = run.combat;
  if (c.phase !== 'player') return;
  const ok = c.playCard(i);
  if (!ok) {
    sfx('deny');
    return;
  }
  if (c.phase === 'won') {
    setTimeout(() => run.finishCombat(), 700);
  }
}

function endTurn() {
  const run = S.run;
  if (!run || run.screen !== 'combat' || !run.combat) return;
  const c = run.combat;
  if (c.phase !== 'player') return;
  c.endTurn();
  if (c.phase === 'lost') {
    setTimeout(() => {
      run.screen = 'defeat';
      run.result = 'defeat';
      sfx('lose');
    }, 700);
  }
}

S.onPlayCard = playCard;
S.onEndTurn = endTurn;
S.onChooseNode = (node) => S.run.chooseNode(node);
S.onTakeReward = (i) => S.run.takeReward(i);
S.onSkipReward = () => S.run.skipReward();
S.onRestHeal = () => { S.run.restHeal(); S.toastT = 2.5; };
S.onRestUpgrade = () => { S.run.restUpgrade(); S.toastT = 2.5; };
S.onBuyShop = (i) => { S.run.buyShop(i); S.toastT = 2.5; };
S.onLeaveShop = () => S.run.leaveShop();
S.onStart = startDelve;
S.onRestart = () => { newRun(); startDelve(); };
S.onSelectEnemy = () => sfx('click');

S.onKey = (code, key) => {
  const run = S.run;
  if (!run) return;
  if (code === 'KeyM') {
    toggleMute();
    run.toast = isMuted() ? 'Sound off' : 'Sound on';
    S.toastT = 1.5;
    return;
  }
  if (run.screen === 'title' && (code === 'Enter' || code === 'Space')) {
    startDelve();
    return;
  }
  if ((run.screen === 'victory' || run.screen === 'defeat') && code === 'KeyR') {
    S.onRestart();
    return;
  }
  if (run.screen === 'combat' && run.combat) {
    if (code === 'Space') {
      endTurn();
      return;
    }
    const digits = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0'];
    const idx = digits.indexOf(code);
    if (idx !== -1) playCard(idx);
  }
};

bindInput(canvas, S);

if (shot) {
  S.run = stageShot(shot, seed);
} else {
  newRun();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (S.run && S.run.combat) S.run.combat.updateFloaters(dt);
  if (S.toastT > 0) S.toastT -= dt;
  render(ctx, S);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
