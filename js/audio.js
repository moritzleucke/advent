// Tiny WebAudio sound kit for the workout player.
// One shared AudioContext, created lazily on the first user gesture (unlockAudio)
// and suspended again when the player closes. Every function is a safe no-op when
// WebAudio is unavailable or sound is switched off.
//
// API:
//   unlockAudio()            call inside a tap/click handler: creates / resumes the context
//   setSoundEnabled(bool)    global on/off (the player mirrors store setting 'sound')
//   isSoundEnabled()
//   playCue(name)            'tick' | 'go' | 'rest' | 'switch' | 'finish'
//   suspendAudio()           suspend once queued sounds have finished (call on close)

let ctx = null;
let master = null;
let enabled = true;
let busyUntil = 0;      // performance.now() timestamp until which scheduled sounds play
let suspendTimer = 0;
let primed = false;     // silent buffer played once

function getCtx() {
  if (ctx) return ctx;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  try {
    ctx = new AC({ latencyHint: 'interactive' });
  } catch (_) {
    ctx = null;
    return null;
  }
  master = ctx.createGain();
  master.gain.value = 0.85;
  // a gentle compressor keeps stacked tones from clipping on small phone speakers
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.knee.value = 12;
  comp.ratio.value = 4;
  master.connect(comp);
  comp.connect(ctx.destination);
  return ctx;
}

function resume(c) {
  clearTimeout(suspendTimer);
  suspendTimer = 0;
  if (c.state !== 'running') {
    try { c.resume().catch(() => {}); } catch (_) { /* ignore */ }
  }
}

export function unlockAudio() {
  if (!enabled) return;
  const c = getCtx();
  if (!c) return;
  resume(c);
  if (primed) return;
  primed = true;
  // a silent one-sample buffer fully unlocks output on some mobile browsers
  try {
    const buf = c.createBuffer(1, 1, 22050);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(master);
    src.start(0);
    src.onended = () => src.disconnect();
  } catch (_) { /* ignore */ }
}

export function setSoundEnabled(on) {
  enabled = Boolean(on);
  if (enabled) unlockAudio();
}

export function isSoundEnabled() {
  return enabled;
}

function tone(c, freq, t, dur, { type = 'sine', gain = 0.3, attack = 0.006, to = 0 } = {}) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.03);
  o.onended = () => { o.disconnect(); g.disconnect(); };
  return t + dur;
}

const CUES = {
  // short countdown pip (3 - 2 - 1)
  tick(c, t) {
    tone(c, 880, t, 0.11, { type: 'triangle', gain: 0.32 });
    return tone(c, 1760, t, 0.07, { gain: 0.05 });
  },
  // bright rising double note: "Los!"
  go(c, t) {
    tone(c, 784, t, 0.12, { type: 'triangle', gain: 0.32 });
    tone(c, 1175, t + 0.09, 0.38, { type: 'triangle', gain: 0.36 });
    return tone(c, 2350, t + 0.09, 0.22, { gain: 0.05 });
  },
  // soft, calm falling tone for rests
  rest(c, t) {
    tone(c, 659, t, 0.5, { gain: 0.16, attack: 0.02, to: 523 });
    return tone(c, 392, t + 0.05, 0.55, { gain: 0.1, attack: 0.03 });
  },
  // side switch: quick "swap" chirp
  switch(c, t) {
    tone(c, 988, t, 0.09, { type: 'triangle', gain: 0.3 });
    tone(c, 1319, t + 0.1, 0.09, { type: 'triangle', gain: 0.3 });
    return tone(c, 988, t + 0.2, 0.16, { type: 'triangle', gain: 0.28 });
  },
  // celebratory arpeggio + sparkle chord
  finish(c, t) {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => tone(c, f, t + i * 0.09, 0.26, { type: 'triangle', gain: 0.26 }));
    const s = t + notes.length * 0.09;
    tone(c, 1046.5, s, 1.1, { gain: 0.14, attack: 0.02 });
    tone(c, 1318.5, s, 1.1, { gain: 0.12, attack: 0.02 });
    tone(c, 1568, s, 1.1, { gain: 0.1, attack: 0.02 });
    tone(c, 2093, s + 0.12, 0.18, { gain: 0.06 });
    return tone(c, 2637, s + 0.22, 0.2, { gain: 0.05 });
  },
};

export function playCue(name) {
  if (!enabled) return;
  const fn = CUES[name];
  if (!fn) return;
  const c = getCtx();
  if (!c) return;
  resume(c);
  try {
    const t = c.currentTime + 0.015;
    const end = fn(c, t);
    busyUntil = Math.max(busyUntil, performance.now() + (end - t) * 1000 + 60);
  } catch (_) { /* ignore */ }
}

export function suspendAudio() {
  if (!ctx) return;
  clearTimeout(suspendTimer);
  const wait = Math.max(0, busyUntil - performance.now()) + 150;
  suspendTimer = setTimeout(() => {
    suspendTimer = 0;
    if (ctx && ctx.state === 'running') {
      try { ctx.suspend().catch(() => {}); } catch (_) { /* ignore */ }
    }
  }, wait);
}
