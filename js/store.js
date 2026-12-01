// Progress + settings persistence (localStorage with in-memory fallback).
// State shape:
// {
//   v: 1,
//   done: { [day]: isoTimestamp },          // workout finished (or marked done)
//   ornaments: { [day]: { x, y } | true },  // ornament earned; {x,y} = placement on tree, normalized 0..1
//   best: { [day]: number },                // best score in the daily game
//   settings: { band: false, sound: true }
// }

const KEY = 'po-advent-2026';
const listeners = new Set();
let memory = null;
let synced = true; // false after a failed write: memory is then the only up-to-date copy

function blank() {
  return { v: 1, done: {}, ornaments: {}, best: {}, settings: { band: false, sound: true } };
}

const plainObj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// valid JSON with odd fields (e.g. {"done":null}) must never break every page
function normalize(parsed) {
  const p = plainObj(parsed);
  return {
    ...blank(),
    ...p,
    done: { ...plainObj(p.done) },
    ornaments: { ...plainObj(p.ornaments) },
    best: { ...plainObj(p.best) },
    settings: { ...blank().settings, ...plainObj(p.settings) },
  };
}

// fresh = re-read localStorage, so a write never overwrites what another tab saved meanwhile
function load(fresh = false) {
  if (memory && !(fresh && synced)) return memory;
  let state = blank();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = normalize(JSON.parse(raw));
  } catch (_) {
    if (memory) return memory; // storage unreadable: keep what we have
    /* storage unavailable or corrupt: start fresh */
  }
  memory = state;
  return memory;
}

function notify(external = false) {
  for (const fn of [...listeners]) {
    try { fn(memory, { external }); } catch (e) { console.error(e); }
  }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(memory)); synced = true; } catch (_) { synced = false; }
  notify();
}

// another tab / the installed app saved progress: pick it up and let the UI refresh
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if ((e.key !== KEY && e.key !== null) || !synced) return;
    memory = null;
    load();
    notify(true);
  });
}

const sortNum = (arr) => arr.map(Number).sort((a, b) => a - b);

export const store = {
  get() { return load(); },

  isDone(day) { return Boolean(load().done[day]); },
  markDone(day) {
    const s = load(true);
    if (!s.done[day]) { s.done[day] = new Date().toISOString(); save(); }
  },
  doneDays() { return sortNum(Object.keys(load().done)); },

  hasOrnament(day) { return Boolean(load().ornaments[day]); },
  earnOrnament(day) {
    const s = load(true);
    if (!s.ornaments[day]) { s.ornaments[day] = true; save(); }
  },
  earnedOrnaments() { return sortNum(Object.keys(load().ornaments)); },
  getPlacement(day) {
    const o = load().ornaments[day];
    return o && typeof o === 'object' ? { x: o.x, y: o.y } : null;
  },
  setPlacement(day, { x, y }) {
    const s = load(true);
    s.ornaments[day] = { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) };
    save();
  },

  getBest(day) { return load().best[day] || 0; },
  setBest(day, score) {
    const s = load(true);
    if (score > (s.best[day] || 0)) { s.best[day] = score; save(); }
  },

  setting(key, fallback) {
    const v = load().settings[key];
    return v === undefined ? fallback : v;
  },
  setSetting(key, value) { load(true).settings[key] = value; save(); },

  // fn(state, { external }) — external = the change came from another tab
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

  // dev/testing helper
  reset() { memory = blank(); save(); },
};
