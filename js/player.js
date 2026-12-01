// Workout player: full-screen overlay that runs one day's 10-minute plan.
//
//   buildTimeline(plan, exercises) -> Step[]
//   openPlayer({ plan, exercises, poses, band, sound, onComplete, onFinish, onClose }) -> { close() }
//     onComplete  runs the moment the last step ends (save progress here — the tab may be
//                 reloaded or discarded before she taps the gift button)
//     onFinish    the gift button / leaving the finish screen
//
// Step = { kind: 'warmup'|'work'|'rest'|'cooldown', id, sec, round, rounds, index, label,
//          count, name, after? }
//   id     exercise to show (a rest shows the NEXT exercise; null if nothing follows)
//   round  1..rounds for work/rest, 0 for warmup/cooldown
//   index  0-based position of the exercise inside its section / round
//          (for a rest: index of the work step it follows)
//   count  number of exercises in that section / round
//   label  phase label: 'Aufwärmen' | 'Runde 1 von 2' | 'Pause' | 'Cool-down'
//   name   display name of `id`
//   after  (rest only) id of the exercise that was just done
//
// The clock is timestamp based (performance.now()), so it never drifts, pauses exactly and
// catches up after the tab was in the background. `?speed=N` runs it N times faster.

import { createFigure } from './figure.js';
import { store } from './store.js';
import { unlockAudio, setSoundEnabled, playCue, suspendAudio } from './audio.js';

const PRE_ROLL_MS = 5000;        // "Mach dich bereit" (not part of the 10 minutes)
const PREV_RESTART_MS = 3000;    // "Zurück" later than this into an exercise restarts it
const SWITCH_BANNER_MS = 2400;
const LIVE_GAP_MS = 1500;        // a longer gap between ticks = catch-up (no stale beeps)

let active = null;        // only one player at a time
let detachActive = null;  // tears the active player down silently; true if its history entry is current

const REST_HINTS = [
  'Tief durchatmen – du machst das super.',
  'Kurz ausschütteln und locker werden.',
  'Schultern runter, Kiefer locker.',
  'Ein Schluck Wasser? Gute Idee.',
  'Po kurz entspannen – gleich wird er wieder warm.',
];

const FINISH_LINES = [
  'Dein Po hat sich gerade Applaus verdient.',
  'Knackpo-Level: eine Stufe höher.',
  'Stark! Dein Po bedankt sich.',
  'Heute wieder ein Stückchen knackiger.',
  'So sieht Durchziehen aus. Respekt!',
  'Zehn Minuten nur für dich – und deinen Po.',
];

const ICON = {
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>',
  soundOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.4l4.6 4V5.5l-4.6 4z" fill="currentColor"/><path d="M15.6 9.2a4 4 0 010 5.6M18.3 6.6a7.6 7.6 0 010 10.8"/></svg>',
  soundOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.4l4.6 4V5.5l-4.6 4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.8" width="4.3" height="14.4" rx="1.4"/><rect x="13.7" y="4.8" width="4.3" height="14.4" rx="1.4"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.2 5.3v13.4a1 1 0 001.53.85l10.4-6.7a1 1 0 000-1.7L9.73 4.45A1 1 0 008.2 5.3z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5.5" width="2.8" height="13" rx="1.2"/><path d="M18.2 6.3v11.4a.9.9 0 01-1.4.75l-8.3-5.7a.9.9 0 010-1.5l8.3-5.7a.9.9 0 011.4.75z"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="16.2" y="5.5" width="2.8" height="13" rx="1.2"/><path d="M5.8 6.3v11.4a.9.9 0 001.4.75l8.3-5.7a.9.9 0 000-1.5L7.2 5.55a.9.9 0 00-1.4.75z"/></svg>',
  swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/></svg>',
  band: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><ellipse cx="12" cy="12" rx="9" ry="5.2"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2 8.8-9.4"/></svg>',
};

// ---------------------------------------------------------------- helpers

function prettify(id) {
  if (!id) return 'Übung';
  const s = String(id).replace(/[-_]+/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function exInfo(exercises, id) {
  const ex = (id && exercises && exercises[id]) || {};
  return {
    id,
    name: ex.name || prettify(id),
    alias: ex.alias && ex.alias !== ex.name ? ex.alias : '',
    position: ex.position || '',
    sides: Number(ex.sides) === 2 ? 2 : 1,
    alternating: Boolean(ex.alternating),
    cues: Array.isArray(ex.cues) ? ex.cues.filter(Boolean).slice(0, 3) : [],
    band: ex.band || null,
  };
}

function isPose(p) {
  return Boolean(p && Array.isArray(p.frames) && p.frames.length > 0 &&
    p.frames.every((f) => f && Array.isArray(f.head) && Array.isArray(f.hip)));
}

// Crop the 200x120 pose viewBox to what the pose actually uses, so floor exercises
// (which only occupy the lower part) are drawn bigger. Main stage keeps the full width
// (mat stays whole); thumbnails crop tightly on both axes.
const VB_MIN_H = 72;
function fitView(svg, pose, tight = false) {
  let top = 120;
  let left = 200;
  let right = 0;
  for (const f of pose.frames) {
    for (const k of Object.keys(f)) {
      const pt = f[k];
      if (!Array.isArray(pt)) continue;
      const r = k === 'head' ? 9.5 : 5.5;
      top = Math.min(top, pt[1] - r);
      left = Math.min(left, pt[0] - r);
      right = Math.max(right, pt[0] + r);
    }
  }
  for (const pr of pose.props || []) {
    if (pr.type === 'box') {
      top = Math.min(top, pr.y);
      left = Math.min(left, pr.x);
      right = Math.max(right, pr.x + pr.w);
    } else if (pr.type === 'wall') {
      left = Math.min(left, pr.x - 3);
      right = Math.max(right, pr.x + 3);
    }
  }
  const y = Math.max(0, Math.min(top - 10, 120 - VB_MIN_H));
  let x = 0;
  let w = 200;
  if (right > left) {
    // main stage: crop the sides too (min 150 wide) so the figure reads from the mat, 2 m away
    w = Math.min(200, Math.max(tight ? 110 : 150, right - left + (tight ? 16 : 30)));
    x = Math.min(200 - w, Math.max(0, (left + right) / 2 - w / 2));
  }
  svg.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${(120 - y).toFixed(1)}`);
  // keep the mat's rounded ends inside the cropped view
  const mat = svg.querySelector('.fig-mat');
  if (mat) { mat.setAttribute('x1', (x + 7).toFixed(1)); mat.setAttribute('x2', (x + w - 7).toFixed(1)); }
}

function readSpeed() {
  try {
    const v = parseFloat(new URLSearchParams(location.search).get('speed'));
    if (Number.isFinite(v) && v > 0) return Math.min(1000, Math.max(0.05, v));
  } catch (_) { /* ignore */ }
  return 1;
}

const prefersReducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function fmtClock(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const fmtCount = (sec) => (sec >= 100 ? fmtClock(sec) : String(Math.max(0, sec)));

function buzz(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (_) { /* ignore */ }
}

function h(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}

// ---------------------------------------------------------------- timeline

export function buildTimeline(plan, exercises = {}) {
  const num = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const item = (w) => (typeof w === 'string' ? { id: w, sec: 0 } : w || {});
  const warm = Array.isArray(plan && plan.warmup) ? plan.warmup.map(item) : [];
  const cool = Array.isArray(plan && plan.cooldown) ? plan.cooldown.map(item) : [];
  const main = (plan && plan.main) || {};
  const list = Array.isArray(main.exercises) ? main.exercises.filter(Boolean) : [];
  const rounds = list.length ? Math.floor(num(main.rounds)) : 0;
  const work = num(main.work);
  const rest = num(main.rest);
  const nameOf = (id) => exInfo(exercises, id).name;

  const steps = [];
  warm.forEach((w, i) => steps.push({
    kind: 'warmup', id: w.id, sec: num(w.sec), round: 0, rounds, index: i, count: warm.length,
    label: 'Aufwärmen', name: nameOf(w.id),
  }));
  for (let r = 1; r <= rounds; r++) {
    list.forEach((id, i) => {
      const label = rounds > 1 ? `Runde ${r} von ${rounds}` : 'Hauptteil';
      steps.push({ kind: 'work', id, sec: work, round: r, rounds, index: i, count: list.length, label, name: nameOf(id) });
      steps.push({ kind: 'rest', id: null, after: id, sec: rest, round: r, rounds, index: i, count: list.length, label: 'Pause', name: '' });
    });
  }
  cool.forEach((c, i) => steps.push({
    kind: 'cooldown', id: c.id, sec: num(c.sec), round: 0, rounds, index: i, count: cool.length,
    label: 'Cool-down', name: nameOf(c.id),
  }));

  const out = steps.filter((s) => s.sec > 0);
  // a rest shows the exercise that comes next
  let nextId = null;
  for (let i = out.length - 1; i >= 0; i--) {
    if (out[i].kind === 'rest') {
      out[i].id = nextId;
      out[i].name = nextId ? nameOf(nextId) : '';
    } else {
      nextId = out[i].id;
    }
  }
  return out;
}

// ---------------------------------------------------------------- confetti

function startConfetti(canvas, colors) {
  const g = canvas.getContext('2d');
  if (!g) return { stop() {}, resize() {} };
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  let W = 0;
  let H = 0;
  let raf = 0;
  let last = 0;
  let born = 0;
  const parts = [];

  function resize() {
    const r = canvas.getBoundingClientRect();
    W = r.width;
    H = r.height;
    canvas.width = Math.max(1, Math.round(W * dpr));
    canvas.height = Math.max(1, Math.round(H * dpr));
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burst(x, y, angle, spread, n, power, peaches = 0) {
    for (let i = 0; i < n; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = power * (0.5 + Math.random() * 0.65);
      parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        w: 6 + Math.random() * 6, h: 9 + Math.random() * 8,
        rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.35,
        tilt: Math.random() * Math.PI * 2, vt: 0.06 + Math.random() * 0.12,
        color: colors[(Math.random() * colors.length) | 0],
        shape: i < peaches ? 'peach' : (Math.random() < 0.28 ? 'dot' : 'rect'),
      });
    }
  }

  function frame(now) {
    raf = 0;
    if (!canvas.isConnected) return;
    const dt = last ? Math.min(3, (now - last) / 16.67) : 1;
    last = now;
    g.clearRect(0, 0, W, H);
    let alive = 0;
    for (const p of parts) {
      p.vx *= Math.pow(0.986, dt);
      p.vy = p.vy * Math.pow(0.986, dt) + 0.22 * dt;
      if (p.vy > 4.2) p.vy = 4.2 + (p.vy - 4.2) * 0.9; // flutter: terminal velocity
      p.x += (p.vx + Math.sin(p.tilt) * 0.6) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.tilt += p.vt * dt;
      if (p.y > H + 40) continue;
      alive++;
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      if (p.shape === 'peach') {
        g.font = '22px "Noto Color Emoji", "Apple Color Emoji", sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('🍑', 0, 0);
      } else {
        g.fillStyle = p.color;
        if (p.shape === 'dot') {
          g.beginPath();
          g.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
          g.fill();
        } else {
          g.scale(1, Math.cos(p.tilt));
          g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
      }
      g.restore();
    }
    if (alive > 0 || now - born < 1200) raf = requestAnimationFrame(frame);
    else g.clearRect(0, 0, W, H);
  }

  resize();
  const power = Math.max(16, Math.min(26, H * 0.026));
  burst(-10, H * 0.78, -Math.PI / 3, 0.9, 80, power, 3);
  burst(W + 10, H * 0.78, -Math.PI * 2 / 3, 0.9, 80, power, 3);
  born = performance.now();
  raf = requestAnimationFrame(frame);
  // a second, softer rain from the top
  const rainTimer = setTimeout(() => {
    for (let i = 0; i < 6; i++) burst(W * (0.1 + i * 0.16), -20, Math.PI / 2, 1.2, 10, 3, i === 2 ? 1 : 0);
    if (!raf && canvas.isConnected) raf = requestAnimationFrame(frame);
  }, 650);

  return {
    resize,
    stop() {
      clearTimeout(rainTimer);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      parts.length = 0;
    },
  };
}

// ---------------------------------------------------------------- player

export function openPlayer({ plan, exercises = {}, poses = {}, band = false, sound, onComplete, onFinish, onClose } = {}) {
  // a second open replaces the first and takes over its history entry (no async history.back race)
  const adoptHistory = active && detachActive ? detachActive() : false;

  const steps = buildTimeline(plan, exercises);
  const starts = [];
  let total = 0;
  for (const s of steps) { starts.push(total); total += s.sec * 1000; }
  const speed = readSpeed();
  const reduced = prefersReducedMotion();
  const pid = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  const prevFocus = document.activeElement;
  const openHash = location.hash;

  let soundOn = sound === undefined ? Boolean(store.setting('sound', true)) : Boolean(sound);
  setSoundEnabled(soundOn);

  // ---- state
  let closed = false;
  let finished = false;
  let paused = false;
  let anchorReal = performance.now();
  let anchorVirt = -PRE_ROLL_MS;
  let lastTickReal = anchorReal;
  let cur = -2;           // shown step index, -1 = pre-roll
  let curSides = 1;
  let sideShown = 1;
  let curHalf = null;     // one-sided step whose cue says "Halbzeit: …" (e.g. hip circles change direction)
  let halfShown = false;
  let lastRem = -1;
  let lastLeft = -1;
  let raf = 0;
  let intervalId = 0;
  let historyArmed = false;
  let confirmOpen = false;
  let pausedBeforeConfirm = false;
  let fig = null;
  let wake = null;
  let confetti = null;
  let sideChip = null;
  const timeouts = new Set();
  const offs = [];

  const later = (fn, ms) => {
    const id = setTimeout(() => { timeouts.delete(id); fn(); }, ms);
    timeouts.add(id);
    return id;
  };
  const listen = (target, type, fn, opts) => {
    target.addEventListener(type, fn, opts);
    offs.push(() => target.removeEventListener(type, fn, opts));
  };

  // ---- DOM
  const root = h('div', 'pl');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'Workout');
  root.dataset.kind = 'pre';
  const segs = steps.map((s) => `<span class="pl-seg pl-seg--${s.kind}" style="flex-grow:${s.sec}"><i></i></span>`).join('');
  root.innerHTML = `
    <div class="pl-glow pl-glow--gold" aria-hidden="true"></div>
    <div class="pl-glow pl-glow--berry" aria-hidden="true"></div>
    <div class="pl-glow pl-glow--pine" aria-hidden="true"></div>
    <div class="pl-inner">
      <header class="pl-top">
        <button class="pl-icon-btn pl-close" type="button" aria-label="Workout beenden">${ICON.close}</button>
        <div class="pl-pill"><span class="pl-pill-dot" aria-hidden="true"></span><span class="pl-pill-text"></span></div>
        <button class="pl-icon-btn pl-mute" type="button"></button>
      </header>
      <div class="pl-progress">
        <div class="pl-bar" aria-hidden="true">${segs}</div>
        <div class="pl-meta"><span class="pl-meta-day"></span><span class="pl-meta-left"></span></div>
      </div>
      <div class="pl-main">
        <div class="pl-head">
          <p class="pl-kicker"></p>
          <h2 class="pl-name"></h2>
          <div class="pl-sub"></div>
        </div>
        <div class="pl-stage">
          <div class="pl-fig"></div>
          <div class="pl-ph" hidden><span class="pl-ph-icon" aria-hidden="true">🍑</span><span class="pl-ph-text"></span></div>
          <div class="pl-switch" aria-hidden="true">${ICON.swap}<span>Seitenwechsel!</span></div>
          <div class="pl-paused" aria-hidden="true"><span>${ICON.pause}Pausiert</span></div>
        </div>
        <div class="pl-timer">
          <svg class="pl-ring" viewBox="0 0 100 100" aria-hidden="true">
            <circle class="pl-ring-track" cx="50" cy="50" r="45"/>
            <circle class="pl-ring-fill" cx="50" cy="50" r="45" pathLength="100"/>
          </svg>
          <div class="pl-count" aria-hidden="true"><span class="pl-num">5</span><span class="pl-unit">Sek.</span></div>
        </div>
        <div class="pl-info">
          <ul class="pl-cues"></ul>
          <p class="pl-hint" hidden></p>
          <p class="pl-band" hidden>${ICON.band}<span></span></p>
        </div>
      </div>
      <div class="pl-next">
        <div class="pl-next-text"><span class="pl-next-label">Als Nächstes</span><span class="pl-next-name"></span></div>
        <div class="pl-next-fig" aria-hidden="true"></div>
      </div>
      <nav class="pl-controls" aria-label="Steuerung">
        <button class="pl-ctl pl-prev" type="button"><span class="pl-ctl-ico">${ICON.prev}</span><span class="pl-ctl-label">Zurück</span></button>
        <button class="pl-ctl pl-toggle" type="button"><span class="pl-ctl-ico"></span><span class="pl-ctl-label"></span></button>
        <button class="pl-ctl pl-skip" type="button"><span class="pl-ctl-ico">${ICON.next}</span><span class="pl-ctl-label">Überspringen</span></button>
      </nav>
    </div>
    <div class="pl-confirm" hidden>
      <div class="pl-sheet" role="alertdialog" aria-modal="true" aria-labelledby="pl-confirm-title-${pid}" aria-describedby="pl-confirm-text-${pid}">
        <h3 class="pl-sheet-title" id="pl-confirm-title-${pid}">Workout abbrechen?</h3>
        <p class="pl-sheet-text" id="pl-confirm-text-${pid}">Kein Stress – du kannst jederzeit neu starten. Der Tag zählt aber erst, wenn du einmal durch bist.</p>
        <div class="pl-sheet-actions">
          <button class="pl-btn pl-btn--primary pl-resume" type="button">Weitermachen</button>
          <button class="pl-btn pl-btn--ghost pl-quit" type="button">Ja, abbrechen</button>
        </div>
      </div>
    </div>
    <section class="pl-finish" hidden aria-labelledby="pl-finish-title-${pid}">
      <div class="pl-finish-inner">
        <div class="pl-finish-hero">
          <div class="pl-badge" aria-hidden="true"><span class="pl-badge-rays"></span><span class="pl-badge-core">${ICON.check}</span></div>
          <h2 class="pl-finish-title" id="pl-finish-title-${pid}">Geschafft!</h2>
          <p class="pl-finish-sub">10 Minuten für deinen Po 🍑</p>
          <p class="pl-finish-line"></p>
          <ul class="pl-stats"></ul>
        </div>
        <p class="pl-finish-hint">Dein Anhänger für den Baum wartet schon 🎄</p>
        <button class="pl-btn pl-btn--gift pl-gift" type="button"><span>Geschenk auspacken 🎁</span></button>
      </div>
      <canvas class="pl-confetti" aria-hidden="true"></canvas>
    </section>
    <div class="pl-sr" aria-live="polite" aria-atomic="true"></div>`;

  const q = (sel) => root.querySelector(sel);
  const el = {
    close: q('.pl-close'), mute: q('.pl-mute'), pill: q('.pl-pill-text'),
    day: q('.pl-meta-day'), left: q('.pl-meta-left'),
    main: q('.pl-main'), kicker: q('.pl-kicker'), name: q('.pl-name'), sub: q('.pl-sub'),
    stage: q('.pl-stage'), fig: q('.pl-fig'), ph: q('.pl-ph'), phText: q('.pl-ph-text'), sw: q('.pl-switch'),
    swText: q('.pl-switch span'),
    ringFill: q('.pl-ring-fill'), num: q('.pl-num'), unit: q('.pl-unit'),
    cues: q('.pl-cues'), hint: q('.pl-hint'), band: q('.pl-band'), bandText: q('.pl-band span'),
    next: q('.pl-next'), nextLabel: q('.pl-next-label'), nextName: q('.pl-next-name'), nextFig: q('.pl-next-fig'),
    prev: q('.pl-prev'), toggle: q('.pl-toggle'), toggleIco: q('.pl-toggle .pl-ctl-ico'),
    toggleLabel: q('.pl-toggle .pl-ctl-label'), skip: q('.pl-skip'),
    confirm: q('.pl-confirm'), resume: q('.pl-resume'), quit: q('.pl-quit'),
    finish: q('.pl-finish'), finishLine: q('.pl-finish-line'), stats: q('.pl-stats'),
    gift: q('.pl-gift'), canvas: q('.pl-confetti'), sr: q('.pl-sr'),
  };
  const segFills = [...root.querySelectorAll('.pl-seg > i')];

  const day = plan && plan.day;
  el.day.textContent = [day ? `Tag ${day}` : '', plan && plan.title ? plan.title : ''].filter(Boolean).join(' · ');

  // ---- small renderers
  const announce = (text) => { el.sr.textContent = text; };

  function renderMute() {
    el.mute.innerHTML = soundOn ? ICON.soundOn : ICON.soundOff;
    el.mute.setAttribute('aria-label', soundOn ? 'Ton ausschalten' : 'Ton einschalten');
    el.mute.setAttribute('aria-pressed', String(!soundOn));
    el.mute.classList.toggle('is-off', !soundOn);
  }

  function renderToggle() {
    el.toggleIco.innerHTML = paused ? ICON.play : ICON.pause;
    // "Anhalten", not "Pause": during a rest step the phase itself is called "Pause"
    el.toggleLabel.textContent = paused ? 'Weiter' : 'Anhalten';
    el.toggle.setAttribute('aria-label', paused ? 'Weiter' : 'Anhalten');
  }

  function chip(text, extra = '') {
    return h('span', `pl-chip ${extra}`.trim(), text);
  }

  function showPose(id, ex) {
    const pose = id && poses ? poses[id] : null;
    let ok = false;
    if (isPose(pose)) {
      try {
        if (!fig) {
          fig = createFigure(pose, { animate: false, label: ex.name });
          el.fig.append(fig.el);
        } else {
          fig.stop();
          fig.setPose(pose);
          fig.el.setAttribute('aria-label', ex.name);
        }
        fitView(fig.el, pose);
        fig.el.setAttribute('preserveAspectRatio', 'xMidYMax meet'); // mat sits on the card floor
        ok = true;
      } catch (e) {
        console.warn('[player] could not draw pose', id, e);
      }
    }
    el.fig.hidden = !ok;
    el.ph.hidden = ok;
    if (ok) {
      if (!paused && !finished) fig.play();
    } else {
      if (fig) fig.stop();
      el.phText.textContent = ex.position || 'Gleich geht’s los';
    }
  }

  function miniFigure(id) {
    el.nextFig.replaceChildren();
    const pose = id && poses ? poses[id] : null;
    if (!isPose(pose)) {
      el.nextFig.append(h('span', 'pl-next-ph', '🍑'));
      return;
    }
    try {
      const mini = createFigure(pose, { animate: false, label: '' });
      mini.el.setAttribute('aria-hidden', 'true');
      fitView(mini.el, pose, true);
      el.nextFig.append(mini.el);
    } catch (_) {
      el.nextFig.replaceChildren(h('span', 'pl-next-ph', '🍑'));
    }
  }

  const nextExerciseAfter = (i) => {
    for (let j = i + 1; j < steps.length; j++) if (steps[j].kind !== 'rest') return j;
    return -1;
  };

  function flashBanner(text) {
    el.swText.textContent = text;
    el.sw.classList.remove('is-on');
    void el.sw.offsetWidth; // restart the CSS animation
    el.sw.classList.add('is-on');
    later(() => el.sw.classList.remove('is-on'), SWITCH_BANNER_MS);
  }

  // halfway through a one-sided step with a "Halbzeit: …" cue: same beep + banner, no mirroring
  function showHalf(live) {
    halfShown = true;
    if (!live) return;
    flashBanner(`${curHalf}!`);
    playCue('switch');
    buzz([50, 40, 50]);
    announce(`Halbzeit! ${curHalf}.`);
  }

  function setSide(side, live) {
    sideShown = side;
    root.dataset.side = String(side);
    if (sideChip) sideChip.textContent = side === 2 ? 'Andere Seite' : 'Erste Seite';
    el.fig.classList.toggle('is-flipped', side === 2);
    if (side === 2 && live) {
      flashBanner('Seitenwechsel!');
      if (sideChip && !reduced) {
        sideChip.animate([{ transform: 'scale(1.25)' }, { transform: 'scale(1)' }],
          { duration: 500, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });
      }
      playCue('switch');
      buzz([50, 40, 50, 40, 50]);
      announce('Seitenwechsel! Jetzt die andere Seite.');
    }
  }

  // ---- step rendering
  function enter(idx, mode) {
    const live = mode !== 'silent';
    cur = idx;
    lastRem = -1;
    const pre = idx < 0;
    const step = pre ? null : steps[idx];
    const kind = pre ? 'pre' : step.kind;
    const showId = pre ? (steps[0] ? steps[0].id : null) : step.id;
    const ex = exInfo(exercises, showId);
    curSides = !pre && kind !== 'rest' && ex.sides === 2 ? 2 : 1;
    const halfCue = !pre && kind !== 'rest' && curSides === 1 ? ex.cues.find((c) => /^Halbzeit\b/i.test(c)) : null;
    curHalf = halfCue ? (halfCue.replace(/^Halbzeit\s*[:–-]?\s*/i, '').trim() || 'Wechseln') : null;
    halfShown = false;

    root.dataset.kind = kind;
    el.pill.textContent = pre ? 'Gleich geht’s los' : step.label;
    el.unit.textContent = kind === 'rest' ? 'Pause' : 'Sek.'; // readable from the mat: this is a rest

    // headline
    if (pre) el.kicker.textContent = 'Mach dich bereit';
    else if (kind === 'rest') el.kicker.textContent = step.id ? 'Pause – gleich geht’s weiter' : 'Pause – fast geschafft';
    else el.kicker.textContent = `Übung ${step.index + 1} von ${step.count}`;
    el.name.textContent = showId ? ex.name : 'Gleich geschafft!';

    const sub = [];
    sideChip = null;
    if (kind === 'rest' || pre) {
      if (showId) sub.push(chip(pre ? 'Erste Übung' : 'Als Nächstes', 'pl-chip--k'));
      if (ex.position) sub.push(chip(ex.position));
      if (ex.sides === 2) sub.push(chip('beide Seiten'));
      else if (ex.alternating) sub.push(chip('abwechselnd'));
    } else {
      if (ex.alias) sub.push(h('span', 'pl-alias', ex.alias));
      if (ex.sides === 2) { sideChip = chip('Erste Seite', 'pl-chip--k pl-chip--side'); sub.push(sideChip); }
      else if (ex.alternating) sub.push(chip('abwechselnd', 'pl-chip--k'));
    }
    el.sub.replaceChildren(...sub);

    // pictogram (rest shows the upcoming exercise)
    el.sw.classList.remove('is-on');
    el.fig.style.transition = 'none';
    el.fig.classList.remove('is-flipped');
    void el.fig.offsetWidth;
    el.fig.style.transition = '';
    root.dataset.side = '1';
    sideShown = 1;
    if (showId) showPose(showId, ex);
    else {
      if (fig) fig.stop();
      el.fig.hidden = true;
      el.ph.hidden = false;
      el.phText.textContent = 'Fast geschafft';
    }

    // cues / hints / band
    const showBand = Boolean(band && ex.band && showId);
    // with the Miniband line on screen, two cues are plenty (keeps the pictogram big)
    const cues = kind === 'rest' ? [] : ex.cues.slice(0, showBand ? 2 : 3);
    el.cues.replaceChildren(...cues.map((c) => h('li', '', c)));
    el.cues.hidden = cues.length === 0;
    if (kind === 'rest') {
      const toCool = step.id && steps[idx + 1] && steps[idx + 1].kind === 'cooldown';
      el.hint.textContent = !step.id ? 'Gleich hast du es geschafft!'
        : toCool ? 'Gleich wird gedehnt – das hast du dir verdient.'
          : REST_HINTS[(step.round * 3 + step.index) % REST_HINTS.length];
      el.hint.hidden = false;
    } else {
      el.hint.hidden = true;
    }
    if (showBand) {
      el.bandText.textContent = `${kind === 'rest' ? 'Miniband bereit? ' : 'Mit Miniband: '}${ex.band}`;
      el.band.hidden = false;
    } else {
      el.band.hidden = true;
    }

    // "Als Nächstes"
    if (kind === 'rest') {
      el.next.hidden = true;
    } else {
      const j = nextExerciseAfter(pre ? 0 : idx);
      el.next.hidden = false;
      if (pre && steps.length === 0) el.next.hidden = true;
      if (j >= 0) {
        el.nextLabel.textContent = 'Als Nächstes';
        el.nextName.textContent = exInfo(exercises, steps[j].id).name;
        miniFigure(steps[j].id);
        el.next.classList.remove('is-goal');
      } else {
        el.nextLabel.textContent = 'Danach';
        el.nextName.textContent = 'Ziel erreicht 🎉';
        el.nextFig.replaceChildren(h('span', 'pl-next-ph', '🏁'));
        el.next.classList.add('is-goal');
      }
    }

    // progress segments
    segFills.forEach((f, k) => { f.style.transform = `scaleX(${k < idx ? 1 : 0})`; });
    el.prev.disabled = pre;

    if (live && !reduced) {
      el.main.animate(
        [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
        { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }

    const secs = pre ? PRE_ROLL_MS / 1000 : step.sec;
    if (pre) announce(`Mach dich bereit: ${ex.name}.`);
    else if (kind === 'rest') announce(`Pause, ${secs} Sekunden.${step.id ? ` Gleich: ${ex.name}.` : ''}`);
    else announce(`${step.label}: ${ex.name}, ${secs} Sekunden.`);

    if (live && !pre) {
      playCue(kind === 'rest' ? 'rest' : 'go');
      if (mode === 'natural') buzz(kind === 'rest' ? 120 : [70, 50, 70]);
    }
  }

  function update(v, live) {
    const pre = cur < 0;
    const start = pre ? -PRE_ROLL_MS : starts[cur];
    const dur = pre ? PRE_ROLL_MS : steps[cur].sec * 1000;
    const done = Math.min(dur, Math.max(0, v - start));
    const rem = Math.max(0, Math.ceil((dur - done) / 1000 - 1e-9));
    el.ringFill.style.strokeDashoffset = String((done / dur) * 100);
    if (rem !== lastRem) {
      const first = lastRem === -1;
      lastRem = rem;
      el.num.textContent = fmtCount(rem);
      const final = rem <= 3 && dur > 3500;
      root.classList.toggle('is-final', final);
      if (!first && final && rem >= 1) {
        if (live) playCue('tick');
        if (!reduced) {
          el.num.animate([{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }],
            { duration: 340, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });
        }
      }
    }
    if (!pre) {
      segFills[cur].style.transform = `scaleX(${(done / dur).toFixed(4)})`;
      if (curSides === 2) {
        const side = done >= dur / 2 ? 2 : 1;
        if (side !== sideShown) setSide(side, live);
      } else if (curHalf && !halfShown && done >= dur / 2) {
        showHalf(live);
      }
    }
    const left = Math.ceil((total - Math.max(0, v)) / 1000 - 1e-9);
    if (left !== lastLeft) {
      lastLeft = left;
      el.left.textContent = `noch ${fmtClock(left)}`;
    }
  }

  // ---- clock
  const virt = () => (paused ? anchorVirt : anchorVirt + (performance.now() - anchorReal) * speed);

  function seek(v) {
    anchorVirt = v;
    anchorReal = performance.now();
    lastTickReal = anchorReal;
  }

  function indexAt(v) {
    if (v < 0) return -1;
    let i = 0;
    while (i + 1 < steps.length && starts[i + 1] <= v) i++;
    return i;
  }

  function tick() {
    if (closed || finished || paused) return;
    const nowReal = performance.now();
    const live = nowReal - lastTickReal < LIVE_GAP_MS;
    lastTickReal = nowReal;
    const v = virt();
    if (v >= total) { finish(); return; }
    const idx = indexAt(v);
    if (idx !== cur) enter(idx, live ? 'natural' : 'silent');
    update(v, live);
  }

  function frame() {
    raf = 0;
    tick();
    if (!closed && !finished && !paused) raf = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (!raf) raf = requestAnimationFrame(frame);
    // backup when rAF is throttled (background tab): transitions still happen
    if (!intervalId) intervalId = setInterval(tick, 250);
  }

  function stopLoop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (intervalId) clearInterval(intervalId);
    intervalId = 0;
  }

  // ---- controls
  function pause() {
    if (paused || finished || closed) return;
    anchorVirt = virt();
    paused = true;
    stopLoop();
    root.classList.add('is-paused');
    if (fig) fig.stop();
    renderToggle();
    announce('Pausiert.');
  }

  function resume() {
    if (!paused || finished || closed) return;
    paused = false;
    anchorReal = performance.now();
    lastTickReal = anchorReal;
    root.classList.remove('is-paused');
    if (fig && !el.fig.hidden) fig.play();
    renderToggle();
    acquireWake();
    startLoop();
    announce('Weiter geht’s.');
  }

  function skip() {
    if (closed || finished) return;
    const t = indexAt(virt()) + 1;
    if (t >= steps.length) { seek(total); finish(); return; }
    seek(starts[t]);
    enter(t, 'user');
    update(starts[t], true);
  }

  function prev() {
    if (closed || finished) return;
    const v = virt();
    const i = indexAt(v);
    if (i < 0) {
      seek(-PRE_ROLL_MS);
      enter(-1, 'user');
      update(-PRE_ROLL_MS, true);
      return;
    }
    let t = i;
    const intoReal = (v - starts[i]) / speed;
    if (steps[i].kind === 'rest' || intoReal <= PREV_RESTART_MS) {
      let j = i - 1;
      while (j >= 0 && steps[j].kind === 'rest') j--;
      if (j >= 0) t = j;
    }
    seek(starts[t]);
    enter(t, 'user');
    update(starts[t], true);
  }

  function finish() {
    if (finished || closed) return;
    finished = true;
    if (typeof onComplete === 'function') {
      try { onComplete(); } catch (e) { console.error(e); }
    }
    stopLoop();
    paused = false;
    root.classList.remove('is-paused', 'is-final');
    if (fig) fig.stop();
    segFills.forEach((f) => { f.style.transform = 'scaleX(1)'; });
    el.left.textContent = 'noch 0:00';
    closeConfirm(false);
    root.dataset.kind = 'finish';

    const exCount = steps.filter((s) => s.kind !== 'rest').length;
    const rounds = steps.length ? steps[0].rounds : 0;
    const stats = [[fmtClock(total / 1000), 'Minuten'], [String(exCount), 'Übungen']];
    if (day) stats.push([`${day}.`, 'Türchen']);
    else if (rounds) stats.push([String(rounds), 'Runden']);
    el.stats.replaceChildren(...stats.map(([b, s]) => {
      const li = h('li', 'pl-stat');
      li.append(h('b', '', b), h('span', '', s));
      return li;
    }));
    el.finishLine.textContent = FINISH_LINES[(Number(day) || 0) % FINISH_LINES.length];

    el.finish.hidden = false;
    if (!reduced) {
      el.finish.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
      const colors = ['--berry', '--berry-2', '--gold', '--gold-2', '--pine', '--pine-2']
        .map((v) => getComputedStyle(root).getPropertyValue(v).trim()).filter(Boolean);
      colors.push('#ffffff');
      later(() => { if (!closed) confetti = startConfetti(el.canvas, colors); }, 120);
    }
    later(() => { if (!closed) el.gift.focus({ preventScroll: true }); }, 60);
    playCue('finish');
    buzz([100, 60, 100, 60, 260]);
    announce('Geschafft! 10 Minuten für deinen Po.');
    releaseWake();
  }

  // ---- confirm sheet
  function openConfirm() {
    if (confirmOpen || closed || finished) return;
    confirmOpen = true;
    pausedBeforeConfirm = paused;
    pause();
    el.confirm.hidden = false;
    if (!reduced) {
      el.confirm.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
      q('.pl-sheet').animate([{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 340, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
    el.resume.focus({ preventScroll: true });
  }

  function closeConfirm(resumeAfter) {
    if (!confirmOpen) return;
    confirmOpen = false;
    el.confirm.hidden = true;
    if (resumeAfter && !pausedBeforeConfirm) resume();
    if (!closed && !finished) el.toggle.focus({ preventScroll: true });
  }

  // the ✕ button / Escape: nothing to lose during the pre-roll, so leave directly
  function requestClose() {
    if (closed) return;
    if (finished) { exit('finish'); return; }
    if (cur < 0 && !confirmOpen) { exit('close'); return; }
    openConfirm();
  }

  // ---- history (Android back gesture)
  function armHistory(replace = false) {
    if (historyArmed || closed) return;
    try {
      if (replace) history.replaceState({ player: 1, pid }, '');
      else history.pushState({ player: 1, pid }, '');
      historyArmed = true;
    } catch (_) { /* ignore */ }
  }

  function unwindHistory() {
    const ours = historyArmed && history.state && history.state.pid === pid;
    historyArmed = false;
    if (!ours) return Promise.resolve();
    return new Promise((resolve) => {
      let t = 0;
      const done = () => {
        window.removeEventListener('popstate', done);
        clearTimeout(t);
        resolve();
      };
      window.addEventListener('popstate', done);
      t = setTimeout(done, 600);
      history.back();
    });
  }

  function onPopState(e) {
    if (closed) return;
    if (e.state && e.state.pid === pid) { historyArmed = true; return; }
    historyArmed = false;
    if (finished) { exit('finish'); return; }
    if (cur < 0) { exit('close'); return; }
    // keep the sheet; "Weitermachen" (a real tap) re-arms the history entry
    if (!confirmOpen) openConfirm();
  }

  function onHashChange() {
    if (closed || location.hash === openHash) return;
    exit(finished ? 'finish' : 'close');
  }

  // ---- wake lock
  async function acquireWake() {
    if (closed || finished || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    if (wake && !wake.released) return;
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (closed || finished) { lock.release().catch(() => {}); return; }
      wake = lock;
    } catch (_) { /* denied / unsupported: fine */ }
  }

  function releaseWake() {
    const lock = wake;
    wake = null;
    if (lock && !lock.released) lock.release().catch(() => {});
  }

  // ---- lifecycle
  function shutdown() {
    if (closed) return false;
    closed = true;
    stopLoop();
    for (const id of timeouts) clearTimeout(id);
    timeouts.clear();
    for (const off of offs.splice(0)) off();
    if (fig) fig.stop();
    if (confetti) confetti.stop();
    releaseWake();
    suspendAudio();
    if (active === handle) { active = null; detachActive = null; }
    return true;
  }

  function removeDom() {
    if (root.isConnected) root.remove();
    if (!document.querySelector('.pl')) document.documentElement.classList.remove('pl-open');
    if (prevFocus && prevFocus.isConnected && typeof prevFocus.focus === 'function' &&
        (document.activeElement === document.body || !document.activeElement)) {
      try { prevFocus.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
    }
  }

  // user-initiated close: restore history, call back, then fade out over the next screen
  function exit(kind) {
    if (!shutdown()) return;
    root.classList.add('is-leaving');
    const cb = kind === 'finish' ? onFinish : onClose;
    unwindHistory().then(() => {
      if (typeof cb === 'function') {
        try { cb(); } catch (e) { console.error(e); }
      }
      if (!root.isConnected) return;
      if (reduced) { removeDom(); return; }
      let gone = false;
      const remove = () => { if (!gone) { gone = true; removeDom(); } };
      try {
        root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'forwards' })
          .finished.then(remove, remove);
      } catch (_) { remove(); }
      setTimeout(remove, 400);
    });
  }

  const handle = {
    close() {
      const first = shutdown();
      removeDom();
      if (first) unwindHistory();
    },
    // extras (handy for the shell & tests)
    pause,
    resume,
    skip,
    prev,
    get state() {
      return {
        step: cur, kind: root.dataset.kind, paused, finished, closed,
        virtualMs: virt(), totalMs: total, speed, side: sideShown, steps: steps.length,
      };
    },
  };

  // ---- wire events
  listen(el.close, 'click', requestClose);
  listen(el.mute, 'click', () => {
    soundOn = !soundOn;
    setSoundEnabled(soundOn);
    try { store.setSetting('sound', soundOn); } catch (_) { /* ignore */ }
    renderMute();
    if (soundOn) playCue('tick');
  });
  listen(el.toggle, 'click', () => { if (paused) resume(); else pause(); });
  listen(el.skip, 'click', skip);
  listen(el.prev, 'click', prev);
  listen(el.resume, 'click', () => { armHistory(); closeConfirm(true); });
  listen(el.quit, 'click', () => exit('close'));
  listen(el.confirm, 'click', (e) => {
    if (e.target === el.confirm) { armHistory(); closeConfirm(true); }
  });
  listen(el.gift, 'click', () => exit('finish'));
  listen(root, 'pointerdown', () => { if (soundOn) unlockAudio(); }, { passive: true });
  listen(window, 'popstate', onPopState);
  listen(window, 'hashchange', onHashChange);
  listen(window, 'resize', () => { if (confetti) confetti.resize(); });
  listen(document, 'visibilitychange', () => {
    if (document.visibilityState !== 'visible' || closed) return;
    acquireWake();
    if (soundOn) unlockAudio();
    tick(); // catch up right away
  });
  listen(document, 'keydown', (e) => {
    if (closed || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (confirmOpen) {
      if (e.key === 'Escape') { e.preventDefault(); armHistory(); closeConfirm(true); }
      return;
    }
    if (finished) return;
    const onButton = e.target && e.target.closest && e.target.closest('button');
    if (e.key === 'Escape') { e.preventDefault(); requestClose(); }
    else if ((e.key === ' ' || e.key === 'k') && !onButton) { e.preventDefault(); if (paused) resume(); else pause(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); skip(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  });

  // ---- go
  renderMute();
  renderToggle();
  document.documentElement.classList.add('pl-open');
  document.body.append(root);
  if (!reduced) {
    root.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }],
      { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
  }
  active = handle;
  detachActive = () => {
    const ours = historyArmed && history.state && history.state.pid === pid;
    shutdown();
    removeDom();
    historyArmed = false;
    return Boolean(ours);
  };
  if (soundOn) unlockAudio();
  armHistory(adoptHistory);
  acquireWake();
  enter(-1, 'silent');
  update(-PRE_ROLL_MS, false);
  el.toggle.focus({ preventScroll: true });
  startLoop();
  return handle;
}
