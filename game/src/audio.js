// Synthesised WebAudio effects — no audio files, everything is an oscillator blip.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audioCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

function blip(freq, dur, type = 'sine', vol = 0.12, slideTo = 0) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  try {
    if (ac.state === 'suspended') void ac.resume();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur + 0.02);
  } catch {
    // Audio is cosmetic; never break the game.
  }
}

export function sfx(name) {
  switch (name) {
    case 'play': blip(520, 0.09, 'triangle', 0.12, 760); break;
    case 'deny': blip(140, 0.12, 'square', 0.07); break;
    case 'hit': blip(220, 0.12, 'sawtooth', 0.10, 90); break;
    case 'hurt': blip(180, 0.18, 'sawtooth', 0.12, 70); break;
    case 'draw': blip(660, 0.05, 'sine', 0.06, 880); break;
    case 'coin': blip(880, 0.08, 'sine', 0.10, 1320); blip(1320, 0.12, 'sine', 0.08); break;
    case 'win': blip(523, 0.12, 'triangle', 0.12); setTimeout(() => blip(659, 0.12, 'triangle', 0.12), 110); setTimeout(() => blip(784, 0.2, 'triangle', 0.12), 220); break;
    case 'lose': blip(330, 0.25, 'sawtooth', 0.10, 110); break;
    case 'heal': blip(440, 0.15, 'sine', 0.10, 660); break;
    case 'click': blip(700, 0.04, 'sine', 0.06); break;
    case 'boss': blip(98, 0.4, 'sawtooth', 0.12, 65); break;
    default: break;
  }
}
