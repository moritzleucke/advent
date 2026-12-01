// App shell: hash router, calendar, day view, prize + tree route wiring.
import { store } from './store.js';
import { createFigure } from './figure.js';
import { CONFIG } from './config.js';
import {
  YEAR, now, isPreview, isUnlocked, todayDay, msUntilUnlock, daysUntil, unlockDate, splitDuration,
} from './dates.js';
import { EXERCISES } from './data/exercises.js';
import { PROGRAM } from './data/program.js';
import { POSES } from './data/poses.js';

/* ------------------------------------------------------------------ *
 * helpers
 * ------------------------------------------------------------------ */
const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const vibrate = (p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) { /* ignore */ } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fmtDateIntl = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
// "Sonntag, 20. Dezember" — keep "20. Dezember" together on one line
const fmtDate = { format: (d) => fmtDateIntl.format(d).replace(/(\d+\.) /, '$1\u00a0') };
const plural = (n, one, many) => (n === 1 ? one : many);

function lazy(load) {
  let p = null;
  return () => (p ||= load().catch((err) => { p = null; throw err; }));
}
// Heavy modules are only fetched when they are needed (keeps first paint fast).
const loadPlayer = lazy(() => import('./player.js'));
const loadGame = lazy(() => import('./game.js'));
const loadOrnaments = lazy(() => import('./data/ornaments.js'));

const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.5a5 5 0 0 0-5 5V10h-.5A2.5 2.5 0 0 0 4 12.5v7A2.5 2.5 0 0 0 6.5 22h11a2.5 2.5 0 0 0 2.5-2.5v-7a2.5 2.5 0 0 0-2.5-2.5H17V7.5a5 5 0 0 0-5-5zm-3 5a3 3 0 0 1 6 0V10H9z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>',
  yt: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4.5" fill="currentColor"/><path d="M10 9.2v5.6l4.8-2.8z" fill="var(--surface)"/></svg>',
};

// small decorative door motifs (24x24)
const DECO = {
  star: '<path fill="currentColor" d="M12 2.6l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17l-5.6 3 1.1-6.3L2.9 9.3l6.3-.9z"/>',
  sparkle: '<path fill="currentColor" d="M12 1.5c.7 5 2.6 7.6 8.5 10.5-5.9 1.2-7.8 3.9-8.5 10.5-.7-6.6-2.6-9.3-8.5-10.5C9.4 9.1 11.3 6.5 12 1.5z"/><circle fill="currentColor" cx="20" cy="4" r="1.6"/><circle fill="currentColor" cx="4.5" cy="19.5" r="1.2"/>',
  snow: '<g fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 2.5v19M3.8 7.25l16.4 9.5M3.8 16.75l16.4-9.5"/><path d="M9.3 4.2L12 6.6l2.7-2.4M9.3 19.8L12 17.4l2.7 2.4M4.3 11.2l3.4 1-.9 3.5M19.7 12.8l-3.4-1 .9-3.5M4.6 9l3.2-1.2.6-3.3M19.4 15l-3.2 1.2-.6 3.3"/></g>',
  holly: '<path class="c-leaf" d="M11.6 13.2c-1.8-2.6-5-3.4-8.2-2.4 1 1 .6 2.5 1.7 3.2 1 .7 2.4-.2 3.4.6.9.9.6 2.4 1.4 3.2 1.2-1.6 2-2.9 1.7-4.6z"/><path class="c-leaf" d="M12.4 13.2c1.8-2.6 5-3.4 8.2-2.4-1 1-.6 2.5-1.7 3.2-1 .7-2.4-.2-3.4.6-.9.9-.6 2.4-1.4 3.2-1.2-1.6-2-2.9-1.7-4.6z"/><circle class="c-berry" cx="12" cy="11" r="2"/><circle class="c-berry" cx="9.6" cy="8.9" r="1.8"/><circle class="c-berry" cx="14.4" cy="8.9" r="1.8"/>',
  bell: '<path fill="currentColor" d="M12 2.8a1.4 1.4 0 0 1 1.4 1.4v.6a6 6 0 0 1 4.6 5.9v3.6l1.9 2.8H4.1L6 14.3v-3.6a6 6 0 0 1 4.6-5.9v-.6A1.4 1.4 0 0 1 12 2.8zM9.8 18.4h4.4a2.2 2.2 0 0 1-4.4 0z"/>',
  cane: '<path d="M9 21.5V9a4 4 0 0 1 8 0v1.5" fill="none" class="c-cane" stroke-width="3.6" stroke-linecap="round"/><path d="M9 21.5V9a4 4 0 0 1 8 0v1.5" fill="none" class="snow-stroke" stroke-width="3.6" stroke-dasharray="2.2 2.6"/>',
  heart: '<path fill="currentColor" d="M12 20.8s-8-4.8-8-10.6A4.5 4.5 0 0 1 12 7.3a4.5 4.5 0 0 1 8 2.9c0 5.8-8 10.6-8 10.6z"/>',
  peach: '<path fill="currentColor" d="M12 7.6c-2.3-1.7-7-1.1-7 4.3 0 4.4 3.4 8.4 7 8.4s7-4 7-8.4c0-5.4-4.7-6-7-4.3z"/><path class="c-leaf" d="M12.2 7.1c.8-2.2 3-3.6 5.6-3.1-1 2.2-3.2 3.5-5.6 3.1z"/><path d="M12 8.6c-1 2.6-1 6.4 0 10" fill="none" class="snow-stroke" stroke-width="1.1" opacity=".55"/>',
  tree: '<path fill="currentColor" d="M12 2l4.6 6.2h-2.3L18.6 14h-2.5l4.2 5.6H3.7L7.9 14H5.4l4.3-5.8H7.4z"/><rect fill="currentColor" x="10.7" y="19.4" width="2.6" height="3" rx=".6"/>',
  moon: '<path fill="currentColor" d="M15.8 3a8.8 8.8 0 1 0 5.4 14.6A7.3 7.3 0 0 1 15.8 3z"/><circle fill="currentColor" cx="19.5" cy="6.5" r="1.1"/>',
  gift: '<path fill="currentColor" d="M3.5 9.5h17v3h-17zM5 12.5h14V21H5z"/><path class="snow-stroke" stroke-width="2.2" d="M12 9.5V21"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M12 9.3C10.2 5.6 6.6 5.9 7.4 8c.5 1.3 4.6 1.3 4.6 1.3zm0 0c1.8-3.7 5.4-3.4 4.6-1.3-.5 1.3-4.6 1.3-4.6 1.3z"/>',
  boot: '<path class="c-snow" d="M7 2.5h9.2a1 1 0 0 1 1 1v2.6H6V3.5a1 1 0 0 1 1-1z"/><path fill="currentColor" d="M6.6 6.1h10.1v7.1c0 .9.6 1.6 1.4 1.8l2.2.6c1.4.4 2.2 1.6 2.2 3v1.1a1.6 1.6 0 0 1-1.6 1.6H7.4a1.8 1.8 0 0 1-1.8-1.8v-3.7l1-1.5z"/><circle class="c-snow" cx="12.4" cy="1.9" r="1.4"/>',
};

const PEACH_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <defs><radialGradient id="pchg" cx="38%" cy="35%" r="70%"><stop offset="0" style="stop-color:color-mix(in oklab, var(--gold-2) 70%, var(--snow))"/><stop offset=".55" style="stop-color:color-mix(in oklab, var(--berry-2) 45%, var(--gold-2))"/><stop offset="1" style="stop-color:var(--berry-2)"/></radialGradient></defs>
  <path d="M32 19c-6.5-5-18-3-18 11 0 12 9 22 18 22s18-10 18-22c0-14-11.5-16-18-11z" fill="url(#pchg)"/>
  <path d="M32 21c-2.6 7-2.6 17 0 27" fill="none" style="stroke:var(--berry)" stroke-width="2" stroke-linecap="round" opacity=".35"/>
  <path d="M32.6 18.2c2-6 7.8-9.4 14.6-8.2-2.6 5.8-8.4 9.2-14.6 8.2z" style="fill:var(--pine-2)"/>
  <path d="M32 19.5c-.4-3 .1-5.6 1.6-8" fill="none" style="stroke:var(--fig-prop)" stroke-width="2.2" stroke-linecap="round"/>
</svg>`;

const GIFT_SVG = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <rect x="12" y="28" width="40" height="28" rx="3" style="fill:var(--berry-2)"/>
  <rect x="9" y="21" width="46" height="10" rx="3" style="fill:var(--berry)"/>
  <rect x="28.5" y="21" width="7" height="35" style="fill:var(--gold-2)"/>
  <path d="M32 21c-5-9-14-8-12-2.5 1.3 3.5 12 2.5 12 2.5zm0 0c5-9 14-8 12-2.5-1.3 3.5-12 2.5-12 2.5z" fill="none" style="stroke:var(--gold-2)" stroke-width="3.2" stroke-linejoin="round"/>
</svg>`;

const STAR_BIG = '<svg class="xl-star" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.8l3 6.3 6.9 1-5 4.8 1.2 6.8L12 17.5l-6.1 3.2 1.2-6.8-5-4.8 6.9-1z"/></svg>';

/* ------------------------------------------------------------------ *
 * toast + sheet
 * ------------------------------------------------------------------ */
let toastTimer = 0;
function toast(msg, ms = 2600) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

function openSheet({ title, text, confirm, cancel = 'Abbrechen', onConfirm }) {
  const back = document.createElement('div');
  back.className = 'sheet-backdrop';
  back.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <h2 id="sheet-title">${esc(title)}</h2>
      <p>${esc(text)}</p>
      <button type="button" class="btn btn-pine btn-big" data-act="ok">${esc(confirm)}</button>
      <button type="button" class="linkbtn" data-act="cancel">${esc(cancel)}</button>
    </div>`;
  const close = () => { back.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  back.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'ok') { close(); onConfirm(); } else if (act === 'cancel' || e.target === back) close();
  });
  document.addEventListener('keydown', onKey);
  document.body.append(back);
  back.querySelector('[data-act="ok"]').focus({ preventScroll: true });
  return close;
}

/* ------------------------------------------------------------------ *
 * router
 * ------------------------------------------------------------------ */
let current = null;           // { name, ctx }
let calendarScroll = null;    // restore when coming back to the calendar
let navIdx = -1;              // position in our own history stack (for smart back buttons)
const hashAt = [];
let firstRender = true;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

function parseRoute() {
  let h = location.hash.replace(/^#/, '');
  try { h = decodeURIComponent(h); } catch (_) { /* keep raw */ }
  if (h === '' || h === '/') return { name: 'calendar' };
  let m = h.match(/^\/tag\/(\d{1,2})\/?$/);
  if (m && +m[1] >= 1 && +m[1] <= 24) return { name: 'day', day: +m[1] };
  m = h.match(/^\/tag\/(\d{1,2})\/geschenk\/?$/);
  if (m && +m[1] >= 1 && +m[1] <= 24) return { name: 'prize', day: +m[1] };
  if (/^\/baum\/?$/.test(h)) return { name: 'tree' };
  return null;
}

const normHash = (h) => (!h || h === '#' ? '#/' : h);

function trackHistory() {
  const st = history.state;
  if (st && typeof st.idx === 'number') navIdx = st.idx;
  else {
    navIdx += 1;
    try { history.replaceState({ ...(st && typeof st === 'object' ? st : {}), idx: navIdx }, ''); } catch (_) { /* ignore */ }
  }
  hashAt[navIdx] = normHash(location.hash);
  hashAt.length = navIdx + 1;
}

/** Go "up" to `parent`: use the real back stack when the previous entry is exactly that page. */
function goBack(parent) {
  if (navIdx > 0 && hashAt[navIdx - 1] === normHash(parent)) history.back();
  else location.hash = parent;
}

function navigate(hash) {
  if (normHash(location.hash) === normHash(hash)) render();
  else location.hash = hash;
}

function makeCtx(route) {
  const ctx = {
    route,
    cleanup: [],
    alive: () => current && current.ctx === ctx,
    interval(fn, ms) { const id = setInterval(fn, ms); ctx.cleanup.push(() => clearInterval(id)); return id; },
    timeout(fn, ms) { const id = setTimeout(fn, ms); ctx.cleanup.push(() => clearTimeout(id)); return id; },
    on(target, ev, fn, opts) { target.addEventListener(ev, fn, opts); ctx.cleanup.push(() => target.removeEventListener(ev, fn, opts)); },
  };
  return ctx;
}

function teardown() {
  if (!current) return;
  if (current.name === 'calendar') calendarScroll = window.scrollY;
  for (const fn of current.ctx.cleanup.splice(0)) {
    try { fn(); } catch (e) { console.error(e); }
  }
  document.body.classList.remove('has-actionbar');
}

let renderCount = 0;
function render() {
  renderCount += 1;
  const route = parseRoute();
  if (!route) { location.replace('#/'); return; }
  trackHistory();
  const prevName = current?.name;
  teardown();
  const ctx = makeCtx(route);
  current = { name: route.name, ctx };

  const view = document.createElement('main');
  view.className = `view view-${route.name}`;
  app.replaceChildren(view);

  try {
    if (route.name === 'calendar') renderCalendar(view, ctx);
    else if (route.name === 'day') renderDay(view, ctx, route.day);
    else if (route.name === 'prize') renderPrize(view, ctx, route.day);
    else if (route.name === 'tree') renderTree(view, ctx);
  } catch (err) {
    console.error(err);
    view.innerHTML = oopsHTML('Da ist etwas schiefgelaufen', 'Lad die Seite einfach neu – dein Fortschritt ist gespeichert.');
  }

  // back on the calendar (or the calendar refreshed itself at midnight): keep her place
  const restore = route.name === 'calendar' && prevName && calendarScroll != null;
  window.scrollTo({ top: restore ? calendarScroll : 0, left: 0, behavior: 'instant' });
  if (!firstRender) view.querySelector('h1')?.focus({ preventScroll: true });
  firstRender = false;
}

function setTitle(t) { document.title = t ? `${t} · ${CONFIG.title}` : CONFIG.title; }

function topbarHTML(label, title = '') {
  return `<nav class="topbar">
    <a class="back" href="#" data-back>${ICON.back}<span>${esc(label)}</span></a>
    ${title ? `<h1 class="topbar-title" tabindex="-1">${esc(title)}</h1>` : ''}
  </nav>`;
}
function wireBack(view, parent) {
  view.querySelector('[data-back]')?.addEventListener('click', (e) => { e.preventDefault(); goBack(parent); });
}

function oopsHTML(title, text, retry = false) {
  return `<div class="card oops"><h2 tabindex="-1">${esc(title)}</h2><p>${esc(text)}</p>
    ${retry ? '<button type="button" class="btn btn-primary" data-retry>Nochmal versuchen</button>' : '<a class="btn btn-ghost" href="#/">Zum Kalender</a>'}</div>`;
}

/* ------------------------------------------------------------------ *
 * calendar
 * ------------------------------------------------------------------ */
// fixed "shuffled" classic layout: 4 columns x 7 rows. [day, col, row, skin, pos, deco, tilt]
// door 24 = 2x2 double door, door 6 (Nikolaus) = tall door.
const LAYOUT = [
  [14, 1, 1, 'paper', 'tl', 'holly', -4],
  [3, 2, 1, 'mint', 'c', 'peach', 3],
  [19, 3, 1, 'berry', 'br', 'star', -3],
  [10, 4, 1, 'paper-pine', 'tl', 'sparkle', 2],
  [9, 1, 2, 'rose', 'br', 'cane', 4],
  [22, 2, 2, 'paper-pine', 'c', 'moon', -2],
  [1, 3, 2, 'gold', 'tl', 'star', -5],
  [6, 4, 2, 'berry', 'tall', 'boot', 0],
  [17, 1, 3, 'paper-pine', 'c', 'sparkle', 4],
  [24, 2, 3, 'xl', 'xl', 'star', 0],
  [4, 1, 4, 'berry', 'tl', 'bell', 3],
  [12, 4, 4, 'mint', 'br', 'gift', -3],
  [20, 1, 5, 'gold', 'c', 'cane', -2],
  [7, 2, 5, 'paper', 'br', 'heart', 4],
  [15, 3, 5, 'pine', 'tl', 'snow', -3],
  [11, 4, 5, 'paper', 'c', 'moon', 2],
  [2, 1, 6, 'mint', 'br', 'snow', -4],
  [23, 2, 6, 'berry', 'c', 'gift', 2],
  [5, 3, 6, 'paper-pine', 'tl', 'holly', -2],
  [18, 4, 6, 'gold', 'br', 'heart', 3],
  [16, 1, 7, 'paper', 'c', 'bell', -3],
  [8, 2, 7, 'rose', 'tl', 'tree', 2],
  [13, 3, 7, 'mint', 'br', 'peach', -4],
  [21, 4, 7, 'berry', 'tl', 'tree', 3],
];

const BURST = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2 + 0.3;
  const r = 34 + (i % 3) * 10;
  return `<i style="--dx:${Math.round(Math.cos(a) * r)}px;--dy:${Math.round(Math.sin(a) * r)}px"></i>`;
}).join('');

function decoSVG(name, pos) {
  const p = pos === 'tl' ? 'br' : pos === 'br' ? 'tl' : 'tc';
  return `<svg class="door-deco deco-${p}" viewBox="0 0 24 24" aria-hidden="true">${DECO[name] || DECO.star}</svg>`;
}

function leafHTML(skin, pos, day, deco, tilt) {
  return `<span class="door-leaf"><span class="door-face skin-${skin} pos-${pos === 'tall' ? 'tall' : pos}">
      <span class="door-num" style="--tilt:${tilt}deg">${day}</span>
      ${pos === 'tall'
        ? `<svg class="door-deco" viewBox="0 0 24 24" aria-hidden="true">${DECO[deco]}</svg><span class="door-label">Nikolaus</span>`
        : decoSVG(deco, pos)}
      <svg class="door-lock" viewBox="0 0 24 24" aria-hidden="true">${ICON.lock.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>
      <span class="door-knob"></span>
    </span><span class="door-back"></span></span>`;
}

function xlLeafHTML(side) {
  return `<span class="door-leaf leaf-${side}"><span class="door-face skin-24">
      <span class="xl-art">${STAR_BIG}<span class="xl-num">24</span><span class="xl-label">Heiligabend</span>
        <svg class="xl-lock" viewBox="0 0 24 24" aria-hidden="true">${ICON.lock.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></span>
    </span><span class="door-back"></span></span>`;
}

function buildDoor([day, col, row, skin, pos, deco, tilt]) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'door';
  btn.dataset.day = day;
  if (pos === 'xl') {
    btn.classList.add('door-xl');
    btn.style.gridArea = `${row} / ${col} / span 2 / span 2`;
  } else if (pos === 'tall') {
    btn.classList.add('door-tall');
    btn.style.gridArea = `${row} / ${col} / span 2 / span 1`;
  } else {
    btn.style.gridArea = `${row} / ${col}`;
  }
  btn.innerHTML = `
    <span class="door-hole"><span class="door-prize"></span><span class="door-check">${ICON.check}</span></span>
    ${pos === 'xl' ? xlLeafHTML('l') + xlLeafHTML('r') : leafHTML(skin, pos, day, deco, tilt)}
    <span class="door-tag">Heute</span>
    <span class="door-burst" aria-hidden="true">${BURST}</span>`;
  return btn;
}

function doorStatus(day) {
  const done = store.isDone(day);
  const unlocked = done || isUnlocked(day);
  return { done, unlocked, locked: !unlocked, today: day === todayDay() };
}

function applyDoorState(btn) {
  const day = +btn.dataset.day;
  const s = doorStatus(day);
  btn.classList.toggle('is-locked', s.locked);
  btn.classList.toggle('is-done', s.done);
  btn.classList.toggle('is-ajar', s.unlocked && !s.done);
  btn.classList.toggle('is-today', s.today);
  let label = `Türchen ${day}`;
  if (s.done) label += store.hasOrnament(day) ? ', erledigt' : ', erledigt – Geschenk wartet';
  else if (s.today) label += ', heute – öffnen';
  else if (s.unlocked) label += ', offen';
  else label += ', noch verschlossen';
  btn.setAttribute('aria-label', label);

  const prize = btn.querySelector('.door-prize');
  const want = s.done ? (store.hasOrnament(day) ? 'ornament' : 'gift') : 'peach';
  if (prize.dataset.kind !== want) {
    prize.dataset.kind = want;
    prize.innerHTML = want === 'gift' ? GIFT_SVG : want === 'peach' ? PEACH_SVG.replace(/pchg/g, `pchg${day}`) : '';
  }
  return s;
}

async function fillOrnaments(doors, ctx) {
  const targets = doors.filter((b) => b.querySelector('.door-prize').dataset.kind === 'ornament'
    && !b.querySelector('.door-prize').dataset.filled);
  if (!targets.length) return;
  let mod = null;
  try { mod = await loadOrnaments(); } catch (err) { console.warn('Ornamente nicht geladen:', err); }
  if (!ctx.alive()) return;
  for (const b of targets) {
    const prize = b.querySelector('.door-prize');
    let svg = '';
    try { svg = mod ? mod.ornamentSVG(+b.dataset.day) : ''; } catch (_) { svg = ''; }
    prize.innerHTML = svg || '<span class="fallback-check" aria-hidden="true">✓</span>';
    prize.dataset.filled = '1';
  }
}

function greeting() {
  const h = now().getHours();
  const n = esc(CONFIG.name);
  if (h >= 5 && h < 11) return `Guten Morgen, ${n} ☀️`;
  if (h >= 11 && h < 17) return `Hallo, ${n} 👋`;
  if (h >= 17 && h < 22) return `Guten Abend, ${n} ✨`;
  return `Noch wach, ${n}? 🌙`;
}

function garlandSVG() {
  const W = 412;
  const pts = [];
  // two swags: quadratic curves (0,4)->(206,4) control (103,34) and (206,4)->(412,4)
  const q = (p0, c, p1, t) => (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * c + t * t * p1;
  const cls = ['b1', 'b2', 'b3'];
  let k = 0;
  for (const [x0, x1] of [[0, 206], [206, 412]]) {
    for (const t of [0.12, 0.27, 0.42, 0.58, 0.73, 0.88]) {
      const x = q(x0, (x0 + x1) / 2, x1, t);
      const y = q(4, 30, 4, t);
      const slope = (1 - t) * (30 - 4) * 2 + t * (4 - 30) * 2; // dy/dt
      const ang = Math.atan2(slope, x1 - x0) * (180 / Math.PI) * 0.6;
      pts.push(`<g class="bulb ${cls[k++ % 3]}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${ang.toFixed(1)})"><rect x="-2.6" y="-1" width="5.2" height="4" rx="1"/><ellipse cx="0" cy="8.5" rx="4.6" ry="6.2"/></g>`);
    }
  }
  return `<svg class="garland" viewBox="0 0 ${W} 40" aria-hidden="true">
    <path class="wire" d="M0 4 Q103 30 206 4 Q309 30 412 4"/>${pts.join('')}</svg>`;
}

// 23 ornament spots on the mini tree (day 24 = the star)
const MINI_SPOTS = [[60, 33], [51, 47], [69, 47], [43, 57], [60, 57], [77, 57], [48, 69], [72, 69], [38, 80], [60, 80],
  [82, 80], [30, 89], [50, 90], [70, 90], [90, 89], [40, 101], [60, 102], [80, 101], [28, 112], [48, 113], [68, 113], [88, 112], [60, 121]];
function miniTreeSVG(earned) {
  const has = new Set(earned);
  const orns = MINI_SPOTS.map(([x, y], i) => (has.has(i + 1)
    ? `<circle class="o o${i % 4}" cx="${x}" cy="${y}" r="4.2"/>` : '')).join('');
  return `<svg class="mini-tree" viewBox="0 0 120 140" aria-hidden="true">
    <rect class="trunk" x="52" y="122" width="16" height="14" rx="2"/>
    <path class="t1" d="M60 66 108 124 H12 Z"/>
    <path class="t2" d="M60 40 98 92 H22 Z"/>
    <path class="t1" d="M60 18 88 60 H32 Z"/>
    ${orns}
    <path class="star ${has.has(24) ? 'lit' : ''}" d="M60 3l3.4 7 7.6 1.1-5.5 5.3 1.3 7.6L60 20.4l-6.8 3.6 1.3-7.6-5.5-5.3 7.6-1.1z"/>
  </svg>`;
}

function treeHint(n, hasTop = false) {
  if (n === 0) return 'Nach deinem ersten Workout gibt’s den ersten Anhänger.';
  if (n < 6) return `Noch ${6 - n} bis zur Lichterkette ✨`;
  if (n < 12) return `Noch ${12 - n} bis zum Schneefall ❄️`;
  if (n < 18) return `Noch ${18 - n} bis zu den Geschenken 🎁`;
  if (n < 24) return hasTop ? `Noch ${24 - n} bis zum vollen Baum 🎄` : `Noch ${24 - n} bis zum Stern ⭐`;
  return 'Komplett! Frohe Weihnachten 🎄';
}

function countdownHTML() {
  const box = (k, l) => `<div class="cd-box"><b data-k="${k}">–</b><small data-l="${k}">${l}</small></div>`;
  return `<div class="countdown" role="timer">${box('d', 'Tage')}${box('h', 'Std.')}${box('m', 'Min.')}${box('s', 'Sek.')}</div>`;
}
function runCountdown(root, ctx, targetMs, onZero) {
  const els = {};
  for (const k of 'dhms') els[k] = root.querySelector(`[data-k="${k}"]`);
  const dl = root.querySelector('[data-l="d"]');
  let fired = false;
  const tick = () => {
    const ms = targetMs();
    const p = splitDuration(ms);
    els.d.textContent = p.d;
    if (dl) dl.textContent = plural(p.d, 'Tag', 'Tage');
    els.h.textContent = String(p.h).padStart(2, '0');
    els.m.textContent = String(p.m).padStart(2, '0');
    els.s.textContent = String(p.s).padStart(2, '0');
    if (ms <= 0 && !fired) { fired = true; onZero(); }
  };
  tick();
  ctx.interval(tick, 1000);
}

function statusHTML(today) {
  const done = store.doneDays().filter((d) => d >= 1 && d <= 24);
  const doneSet = new Set(done);
  const dots = Array.from({ length: 24 }, (_, i) => {
    const d = i + 1;
    const c = ['dot'];
    if (doneSet.has(d)) c.push('is-done');
    else if (isUnlocked(d)) c.push('is-open');
    if (d === today) c.push('is-today');
    return `<span class="${c.join(' ')}"></span>`;
  }).join('');
  const count = `<div class="status-count">${done.length}<span style="font-size:.6em;opacity:.6">/24</span><small>geschafft</small></div>`;

  if (today === 0 && !isPreview()) {
    return `<section class="card status status-pre" aria-label="Countdown">
      <div class="status-top"><div><h2>Bald geht’s los! 🎄</h2>
      <p>Am 1. Dezember öffnet sich dein erstes Türchen. Noch:</p></div></div>
      ${countdownHTML()}
    </section>`;
  }
  if (today >= 25) {
    return `<section class="card status">
      <div class="status-top"><div><h2>Frohe Weihnachten! 🎄</h2>
      <p>${done.length === 24 ? 'Alle 24 geschafft – du bist der Wahnsinn! 🍑' : 'Alle Türchen sind offen – du kannst jederzeit nachholen.'}</p></div>${count}</div>
      <div class="dots" aria-hidden="true">${dots}</div>
    </section>`;
  }
  const missed = Array.from({ length: Math.max(0, (today || 24) - 1) }, (_, i) => i + 1).filter((d) => !doneSet.has(d)).length;
  let title; let text; let go = '';
  if (today === 0) { // preview before December
    title = 'Vorschau-Modus 👀'; text = 'Alle Türchen sind zum Testen offen.';
  } else if (!doneSet.has(today)) {
    title = `Heute ist Tag ${today} ✨`;
    text = 'Dein Türchen leuchtet schon für dich – und nach dem Workout wartet ein Geschenk. 🎁';
    go = `<button type="button" class="status-go" data-go="open">Türchen ${today} öffnen<span class="go-ico">${ICON.play}</span></button>`;
  } else if (!store.hasOrnament(today)) {
    title = 'Workout geschafft! 💪';
    text = 'Dein Geschenk wartet noch darauf, ausgepackt zu werden.';
    go = `<button type="button" class="status-go" data-go="gift">Geschenk auspacken 🎁<span class="go-ico">${ICON.next}</span></button>`;
  } else {
    title = 'Heute geschafft – stark! 💪';
    text = today < 24 ? `Morgen wartet Türchen ${today + 1} auf dich.` : 'Und jetzt: Frohe Weihnachten! 🎄';
  }
  if (missed > 0 && today > 0) text += ` ${missed === 1 ? 'Ein älteres Türchen ist' : `${missed} ältere Türchen sind`} noch offen – kein Stress, nachholen geht jederzeit.`;
  return `<section class="card status">
    <div class="status-top"><div><h2>${title}</h2><p>${text}</p></div>${count}</div>
    <div class="dots" aria-hidden="true">${dots}</div>
    ${go}
  </section>`;
}

function renderCalendar(view, ctx) {
  setTitle('');
  const today = todayDay();
  const earned = store.earnedOrnaments().filter((d) => d >= 1 && d <= 24);
  const from = CONFIG.from ? ` · ${esc(CONFIG.from)}` : '';

  view.innerHTML = `
    <header class="cal-head">
      ${garlandSVG()}
      <p class="greet">${greeting()}</p>
      <h1 class="cal-title" tabindex="-1">${esc(CONFIG.title)}</h1>
      <p class="cal-sub">${esc(CONFIG.subtitle)}</p>
    </header>
    ${statusHTML(today)}
    <section class="board" aria-label="Die 24 Türchen">
      <div class="doors-wrap"><div class="doors"></div></div>
    </section>
    <a class="card tree-card" href="#/baum">
      ${miniTreeSVG(earned)}
      <div>
        <h2>Dein Weihnachtsbaum</h2>
        <p class="tc-count"><b>${earned.length}</b> / 24 Anhänger</p>
        <div class="progress" aria-hidden="true"><i style="width:${(earned.length / 24) * 100}%"></i></div>
        <p class="tc-hint">${treeHint(earned.length, earned.includes(24))}</p>
      </div>
      <svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>
    </a>
    <section class="card settings" aria-label="Einstellungen">
      <h2 class="card-title">Einstellungen</h2>
      ${switchHTML('band', 'Miniband-Varianten', 'Zeigt dir bei jeder passenden Übung die Version mit Band.')}
      ${switchHTML('sound', 'Töne beim Workout', 'Piepser für Countdown & Seitenwechsel.')}
    </section>
    <details class="card howto">
      <summary>So funktioniert’s ${ICON.down}</summary>
      <ol class="steps">
        <li><b>Türchen öffnen.</b> Jeden Tag ab Mitternacht geht ein neues auf. Verpasste kannst du jederzeit nachholen.</li>
        <li><b>10 Minuten Po-Power.</b> Aufwärmen, Hauptteil, Cool-down – der Timer sagt dir alles an, du machst einfach mit.</li>
        <li><b>Geschenk auspacken.</b> Gewinn das kleine Fangspiel und häng deinen neuen Anhänger an deinen Baum.</li>
        <li><b>Heiligabend.</b> Am 24. kommt der Stern auf die Spitze. 🌟</li>
      </ol>
      <p class="howto-note">💡 Leg dir eine Matte oder ein Handtuch hin und stell dein Handy so, dass du den Bildschirm siehst. Hör auf deinen Körper: Wenn etwas zwickt, nimm die leichtere Variante oder mach kurz Pause.</p>
      <p class="howto-note">📱 Als App: Im Chrome-Menü <b>⋮</b> auf „Zum Startbildschirm hinzufügen“ tippen – dann ist dein Kalender immer nur einen Tipp entfernt.</p>
    </details>
    <p class="foot">Mit <span class="heart">♥</span> gemacht für ${esc(CONFIG.name)}${from}</p>`;

  // doors
  const grid = view.querySelector('.doors');
  const doors = LAYOUT.map(buildDoor);
  grid.append(...doors);
  doors.forEach(applyDoorState);
  fillOrnaments(doors, ctx);

  let opening = false;
  let lastLockedTap = 0;
  const openDoor = (btn) => {
    if (opening) return;
    const day = +btn.dataset.day;
    if (reducedMotion()) { navigate(`#/tag/${day}`); return; }
    opening = true;
    btn.classList.add('is-opening');
    vibrate(12);
    ctx.timeout(() => navigate(`#/tag/${day}`), 760);
  };
  grid.addEventListener('click', (e) => {
    const btn = e.target.closest('.door');
    if (!btn || opening) return;
    const day = +btn.dataset.day;
    const s = doorStatus(day);
    if (s.locked) {
      btn.classList.remove('shake');
      void btn.offsetWidth;
      btn.classList.add('shake');
      vibrate([8, 40, 8]);
      const d = daysUntil(day);
      const again = lastLockedTap === day;
      lastLockedTap = day;
      if (d <= 1) toast(again ? 'Nur noch einmal schlafen! 😴' : 'Morgen ist es so weit! 🌙');
      else toast(again ? `Immer noch zu 😄 Noch ${d} Tage!` : `Noch ${d} Tage Geduld 😉`);
      return;
    }
    lastLockedTap = 0;
    if (s.done) {
      btn.classList.add('wiggle');
      ctx.timeout(() => navigate(`#/tag/${day}`), reducedMotion() ? 0 : 160);
      return;
    }
    openDoor(btn);
  });
  grid.addEventListener('animationend', (e) => {
    if (e.animationName === 'shake' || e.animationName === 'wiggle') e.target.classList.remove('shake', 'wiggle');
  });

  // status card actions
  view.querySelector('[data-go="open"]')?.addEventListener('click', async () => {
    const btn = grid.querySelector(`.door[data-day="${today}"]`);
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const visible = r.top >= 60 && r.bottom <= window.innerHeight - 20;
    if (!visible) {
      btn.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'center' });
      await Promise.race([new Promise((res) => window.addEventListener('scrollend', res, { once: true })), wait(900)]);
      await wait(120);
    }
    if (ctx.alive()) openDoor(btn);
  });
  view.querySelector('[data-go="gift"]')?.addEventListener('click', () => navigate(`#/tag/${today}/geschenk`));

  // countdown before December
  const cd = view.querySelector('.status-pre .countdown');
  if (cd) runCountdown(cd, ctx, () => msUntilUnlock(1), () => ctx.timeout(render, 600));

  wireSwitches(view, ctx);

  // live refresh: next unlock at midnight, or when coming back to the tab on a new day
  const renderedToday = today;
  const next = today >= 1 && today < 24 ? today + 1 : today === 0 ? 1 : 0;
  if (next) {
    // real time until the next door opens (msUntilUnlock() is 0 in preview mode, so don't use it here)
    const ms = unlockDate(next).getTime() - now().getTime();
    if (ms > 0) ctx.timeout(() => { if (ctx.alive()) render(); }, Math.min(ms + 800, 6 * 3600 * 1000));
  }
  ctx.on(document, 'visibilitychange', () => {
    if (document.visibilityState === 'visible' && todayDay() !== renderedToday) render();
  });
  // progress saved in another tab (or the installed app): show it here too
  ctx.cleanup.push(store.subscribe((_, info) => { if (info && info.external && ctx.alive()) render(); }));
}

function switchHTML(key, label, sub) {
  const on = Boolean(store.setting(key, key === 'sound'));
  return `<button type="button" class="switch-row" role="switch" aria-checked="${on}" data-setting="${key}">
    <span class="sw-text"><b>${esc(label)}</b><small>${esc(sub)}</small></span><span class="sw" aria-hidden="true"></span>
  </button>`;
}
function wireSwitches(root, ctx, onChange) {
  const sync = () => root.querySelectorAll('[data-setting]').forEach((el) => {
    el.setAttribute('aria-checked', String(Boolean(store.setting(el.dataset.setting, el.dataset.setting === 'sound'))));
  });
  root.querySelectorAll('[data-setting]').forEach((el) => el.addEventListener('click', () => {
    const key = el.dataset.setting;
    const val = !store.setting(key, key === 'sound');
    store.setSetting(key, val);
    vibrate(6);
    if (onChange) onChange(key, val);
  }));
  ctx.cleanup.push(store.subscribe(() => { sync(); }));
}

/* ------------------------------------------------------------------ *
 * day view
 * ------------------------------------------------------------------ */
function planInfo(plan) {
  const ids = [
    ...(plan.warmup || []).map((w) => w.id),
    ...((plan.main && plan.main.exercises) || []),
    ...(plan.cooldown || []).map((c) => c.id),
  ];
  const positions = [];
  let floor = false; let wall = false; let box = false; let band = false;
  for (const id of ids) {
    const ex = EXERCISES[id];
    if (ex && ex.position && !positions.includes(ex.position)) positions.push(ex.position);
    if (ex && ex.position && ex.position !== 'Stand') floor = true;
    if (ex && ex.band) band = true;
    for (const p of (POSES[id] && POSES[id].props) || []) {
      if (p.type === 'wall') wall = true;
      if (p.type === 'box') box = true;
    }
  }
  const gear = [];
  if (floor) gear.push('Matte');
  if (wall) gear.push('Wand');
  if (box) gear.push('Sofa');
  return { positions, gear, band };
}

const secSum = (arr) => (arr || []).reduce((s, x) => s + (Number(x.sec) || 0), 0);
const minLabel = (sec) => (sec % 60 === 0 ? `${sec / 60} Min` : `${(sec / 60).toFixed(1).replace('.', ',')} Min`);

function exerciseCard(id, { badge, index = 0 }) {
  const ex = EXERCISES[id] || { name: id, alias: '', how: '', cues: [], easier: '', band: null, yt: id };
  const badges = [`<span class="badge badge-time">${esc(badge)}</span>`];
  if (ex.sides === 2) badges.push('<span class="badge badge-side">beide Seiten</span>');
  if (ex.alternating) badges.push('<span class="badge badge-side">abwechselnd</span>');
  if (ex.band) badges.push('<span class="badge badge-band">+ Band</span>');
  const yt = `https://www.youtube.com/results?search_query=${encodeURIComponent(ex.yt || ex.alias || ex.name)}`;
  const cues = (ex.cues || []).map((c) => `<li>${esc(c)}</li>`).join('');
  return `<details class="ex" data-ex="${esc(id)}">
    <summary>
      <div class="ex-fig">${index ? `<span class="ex-num">${index}</span>` : ''}</div>
      <div class="ex-txt">
        <h3>${esc(ex.name)}</h3>
        ${ex.alias && ex.alias !== ex.name ? `<p class="ex-alias">${esc(ex.alias)}</p>` : ''}
        <p class="ex-badges">${badges.join('')}</p>
      </div>
      <svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
    </summary>
    <div class="ex-body">
      ${ex.how ? `<p class="ex-how">${esc(ex.how)}</p>` : ''}
      ${cues ? `<ul class="cues">${cues}</ul>` : ''}
      ${ex.easier ? `<p class="ex-var"><b>Leichter:</b> ${esc(ex.easier)}</p>` : ''}
      ${ex.band ? `<p class="ex-var band"><b>Mit Miniband:</b> ${esc(ex.band)}</p>` : ''}
      <a class="yt" href="${esc(yt)}" target="_blank" rel="noopener noreferrer">${ICON.yt}Video-Anleitung ↗</a>
    </div>
  </details>`;
}

// Zoom the 200x120 pose viewBox onto what the pose actually uses (over all frames), keeping the
// card's 200:120 aspect and the mat at the bottom — floor exercises get ~1.3–1.6x bigger.
function cropView(svg, pose) {
  const RATIO = 200 / 120;
  const BOTTOM = 118;
  let top = 114; let left = 200; let right = 0;
  for (const f of pose.frames) {
    for (const [k, pt] of Object.entries(f)) {
      if (!Array.isArray(pt)) continue;
      const r = k === 'head' ? 10 : 5;
      top = Math.min(top, pt[1] - r);
      left = Math.min(left, pt[0] - r);
      right = Math.max(right, pt[0] + r);
    }
  }
  for (const p of pose.props || []) {
    if (p.type === 'box') {
      top = Math.min(top, p.y - 2); left = Math.min(left, p.x - 2); right = Math.max(right, p.x + p.w + 2);
    } else if (p.type === 'wall') {
      left = Math.min(left, p.x - 4); right = Math.max(right, p.x + 4);
    }
  }
  if (!(right > left)) return;
  const w = Math.min(200, Math.max(124, right - left + 18, (BOTTOM - top + 6) * RATIO));
  const h = w / RATIO;
  const x = Math.min(200 - w, Math.max(0, (left + right) / 2 - w / 2));
  svg.setAttribute('viewBox', `${x.toFixed(1)} ${(BOTTOM - h).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
  const mat = svg.querySelector('.fig-mat');
  if (mat) { mat.setAttribute('x1', (x + 6).toFixed(1)); mat.setAttribute('x2', (x + w - 6).toFixed(1)); }
}

function mountFigures(root, ctx) {
  const figs = [];
  for (const card of root.querySelectorAll('.ex')) {
    const id = card.dataset.ex;
    const box = card.querySelector('.ex-fig');
    const pose = POSES[id];
    if (!pose || !pose.frames || !pose.frames.length) {
      box.insertAdjacentHTML('beforeend', '<span class="no-fig" aria-hidden="true">🍑</span>');
      continue;
    }
    try {
      const fig = createFigure(pose, { animate: false, label: (EXERCISES[id] && EXERCISES[id].name) || id });
      try { cropView(fig.el, pose); } catch (_) { /* keep the full view */ }
      box.append(fig.el);
      fig.el._fig = fig;
      figs.push(fig);
    } catch (err) {
      console.error('Figur', id, err);
    }
  }
  if (!figs.length) return;
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const fig = e.target._fig;
        if (e.isIntersecting) fig.play(); else fig.stop();
      }
    }, { rootMargin: '40px 0px' });
    figs.forEach((f) => io.observe(f.el));
    ctx.cleanup.push(() => io.disconnect());
  } else {
    figs.forEach((f) => f.play());
  }
  ctx.cleanup.push(() => figs.forEach((f) => f.stop()));
}

function renderLocked(view, ctx, day) {
  setTitle(`Tag ${day}`);
  const date = fmtDate.format(unlockDate(day));
  const d = daysUntil(day);
  const spec = LAYOUT.find((l) => l[0] === day) || [day, 1, 1, 'berry', 'c', 'star', 0];
  view.innerHTML = `${topbarHTML('Kalender')}
    <section class="locked">
      <div class="locked-art"></div>
      <h1 tabindex="-1">Psst … noch nicht! 🤫</h1>
      <p class="lead">Türchen ${day} öffnet sich ${d === 1 ? '<b>morgen</b>' : `am <b>${esc(date)}</b>`}.<br>Bis dahin bleibt’s eine Überraschung.</p>
      ${countdownHTML()}
      <p class="tease">🍑 Kleiner Spoiler: Es dauert genau 10 Minuten – und dein Po wird’s dir danken.</p>
      <a class="btn btn-primary btn-big btn-block" href="#/" data-back>Zurück zum Kalender</a>
    </section>`;
  const art = view.querySelector('.locked-art');
  const door = buildDoor(day === 24 ? spec : [day, 1, 1, spec[3], spec[4] === 'tall' ? 'c' : spec[4], spec[5], spec[6]]);
  door.style.gridArea = '';
  door.style.setProperty('--cell', day === 24 ? '86px' : '148px');
  if (day === 24) art.classList.add('is-xl');
  door.tabIndex = -1;
  door.setAttribute('aria-hidden', 'true');
  door.classList.add('is-locked');
  door.addEventListener('click', () => {
    door.classList.remove('shake'); void door.offsetWidth; door.classList.add('shake'); vibrate([8, 40, 8]);
  });
  door.addEventListener('animationend', () => door.classList.remove('shake'));
  art.append(door);
  view.querySelectorAll('[data-back]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); goBack('#/'); }));
  runCountdown(view.querySelector('.countdown'), ctx, () => msUntilUnlock(day), () => ctx.timeout(render, 700));
}

function renderDay(view, ctx, day, { hint = false } = {}) {
  if (!isUnlocked(day) && !store.isDone(day)) { renderLocked(view, ctx, day); return; }
  const plan = PROGRAM[day - 1];
  if (!plan) {
    setTitle(`Tag ${day}`);
    view.innerHTML = `${topbarHTML('Kalender')}${oopsHTML('Hier fehlt noch was', 'Für diesen Tag ist (noch) kein Workout hinterlegt.')}`;
    wireBack(view, '#/');
    return;
  }
  setTitle(`Tag ${day}: ${plan.title}`);
  const done = store.isDone(day);
  const earned = store.hasOrnament(day);
  const info = planInfo(plan);
  const bandOn = Boolean(store.setting('band', false));
  const note = (CONFIG.notes && CONFIG.notes[day]) || '';
  const from = CONFIG.from || '';
  const main = plan.main || { rounds: 0, work: 0, rest: 0, exercises: [] };
  const mainSec = (main.rounds || 0) * (main.exercises || []).length * ((main.work || 0) + (main.rest || 0));
  const prev = day > 1 ? day - 1 : 0;
  const next = day < 24 ? day + 1 : 0;

  const GEAR_ICON = { Matte: '🧘', Wand: '🧱', Sofa: '🛋️' };
  const chips = [
    `<li class="chip chip-time">${ICON.clock}10:00 Min</li>`,
    ...info.gear.map((g) => `<li class="chip">${GEAR_ICON[g] || ''} ${esc(g)}</li>`),
  ].join('');
  const positions = info.positions.length
    ? `<p class="hero-pos"><span>Positionen</span>${info.positions.map(esc).join('<i aria-hidden="true">·</i>')}</p>` : '';

  view.innerHTML = `${topbarHTML('Kalender')}
    ${hint ? '<div class="hint-banner" role="status"><span class="emo">😉</span><span>Erst schwitzen, dann auspacken! Mach das Workout – danach wartet dein Geschenk.</span></div>' : ''}
    <header class="hero">
      <div class="hero-top">
        <span class="hero-day skin-${day === 24 ? '24' : ((LAYOUT.find((l) => l[0] === day) || [])[3] || 'paper')}"><small>Tag</small><b>${day}</b></span>
        <span class="hero-date">${esc(fmtDate.format(unlockDate(day)))}
          ${done ? `<br><span class="done-pill">${ICON.check.replace('<svg', '<svg width="13" height="13"')} Erledigt</span>` : ''}</span>
      </div>
      <h1 class="hero-title" tabindex="-1">${esc(plan.title)}</h1>
      <p class="hero-focus">${esc(plan.focus)}</p>
      <ul class="hero-meta" aria-label="Überblick">${chips}</ul>
      ${positions}
    </header>
    ${done ? `<section class="done-card">
        <div class="done-orn">${earned ? '' : GIFT_SVG}</div>
        <div><h2>Erledigt – stark, ${esc(CONFIG.name)}! 💪</h2>
        <p class="done-text">${earned ? 'Dein Anhänger hängt schon am Baum. Lust auf noch eine Runde Fangspiel?' : 'Dein Geschenk wartet schon auf dich. 🎁'}</p></div>
      </section>` : ''}
    <p class="intro">${esc(plan.intro)}</p>
    ${note ? `<figure class="note"><p class="note-text">${esc(note)}</p>${from ? `<p class="note-from">– ${esc(from)}</p>` : ''}</figure>` : ''}
    <section class="plan ${bandOn ? 'show-band' : ''}" aria-label="Dein Plan">
      ${info.band ? `<div class="band-toggle">${switchHTML('band', 'Miniband-Varianten zeigen', 'Für alle, die’s etwas knackiger mögen.')}</div>` : ''}
      <div class="plan-sec warmup">
        <div class="plan-head"><h2><span class="sec-ico" aria-hidden="true">🔥</span>Aufwärmen</h2><span class="sec-time">${minLabel(secSum(plan.warmup))}</span></div>
        <div class="ex-list">${(plan.warmup || []).map((w) => exerciseCard(w.id, { badge: `${w.sec} s` })).join('')}</div>
      </div>
      <div class="plan-sec main">
        <div class="plan-head"><h2><span class="sec-ico" aria-hidden="true">🍑</span>Hauptteil</h2><span class="sec-time">${minLabel(mainSec)}</span></div>
        <p class="plan-sub"><b>${main.rounds} ${plural(main.rounds, 'Runde', 'Runden')}</b> · je ${main.work} s Übung + ${main.rest} s Pause</p>
        <div class="ex-list">${(main.exercises || []).map((id, i) => exerciseCard(id, { badge: `${main.work} s`, index: i + 1 })).join('')}</div>
        ${main.rounds > 1 ? `<p class="rest-note">dann das Ganze ${main.rounds === 2 ? 'nochmal' : `noch ${main.rounds - 1}×`}</p>` : ''}
      </div>
      <div class="plan-sec cooldown">
        <div class="plan-head"><h2><span class="sec-ico" aria-hidden="true">🌿</span>Cool-down</h2><span class="sec-time">${minLabel(secSum(plan.cooldown))}</span></div>
        <div class="ex-list">${(plan.cooldown || []).map((c) => exerciseCard(c.id, { badge: `${c.sec} s` })).join('')}</div>
      </div>
    </section>
    ${plan.tip ? `<aside class="tip"><span class="tip-ico" aria-hidden="true">💡</span><div><h3>Tipp des Tages</h3><p>${esc(plan.tip)}</p></div></aside>` : ''}
    ${day === 24 && CONFIG.finalMessage ? `<section class="finale-letter"><h2>Frohe Weihnachten, ${esc(CONFIG.name)}! 🎄</h2><p>${esc(CONFIG.finalMessage)}</p>${from ? `<p class="note-from">– ${esc(from)}</p>` : ''}</section>` : ''}
    <nav class="daynav" aria-label="Andere Tage">
      ${prev ? `<a href="#/tag/${prev}">${ICON.back}Tag ${prev}</a>` : '<span class="spacer"></span>'}
      ${next ? (isUnlocked(next) || store.isDone(next)
        ? `<a href="#/tag/${next}">Tag ${next}${ICON.next}</a>`
        : `<a class="is-locked" href="#/tag/${next}" aria-label="Tag ${next}, noch verschlossen">Tag ${next}<svg viewBox="0 0 24 24" aria-hidden="true">${ICON.lock.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg></a>`)
        : '<span class="spacer"></span>'}
    </nav>`;
  wireBack(view, '#/');

  // open across midnight: unlock the "Tag N+1" link in place (no re-render — a running workout must survive)
  const lockedNext = view.querySelector('.daynav a.is-locked');
  if (lockedNext) {
    const ms = unlockDate(next).getTime() - now().getTime();
    if (ms > 0 && ms < 2 * 86400000) {
      ctx.timeout(() => {
        lockedNext.classList.remove('is-locked');
        lockedNext.removeAttribute('aria-label');
        lockedNext.innerHTML = `Tag ${next}${ICON.next}`;
      }, ms + 500);
    }
  }

  // ornament on the done card
  if (done && earned) {
    const holder = view.querySelector('.done-orn');
    loadOrnaments().then((m) => {
      if (!ctx.alive()) return;
      holder.innerHTML = m.ornamentSVG(day) || `<span class="big-check">${ICON.check}</span>`;
      const o = m.ORNAMENTS && m.ORNAMENTS[day - 1];
      const txt = view.querySelector('.done-text');
      if (o && o.name && txt) txt.textContent = `Dein Anhänger „${o.name}“ hängt schon am Baum. Lust auf noch eine Runde Fangspiel?`;
    }).catch(() => { if (ctx.alive()) holder.innerHTML = `<span class="big-check">${ICON.check}</span>`; });
  }

  mountFigures(view, ctx);
  const planEl = view.querySelector('.plan');
  wireSwitches(view, ctx);
  ctx.cleanup.push(store.subscribe(() => planEl.classList.toggle('show-band', Boolean(store.setting('band', false)))));

  // sticky action bar (outside the animated view so `position: fixed` is relative to the viewport)
  const bar = document.createElement('div');
  bar.className = 'actionbar';
  if (!done) {
    bar.innerHTML = `<div class="actionbar-inner">
      <p class="actionbar-note">🎁 Danach wartet dein Geschenk</p>
      <button type="button" class="btn btn-primary btn-big" data-act="start"><span class="shine"></span><span class="lbl">Workout starten</span><span class="play-ico">${ICON.play}</span></button>
      <button type="button" class="linkbtn" data-act="mark">Schon woanders erledigt? Als erledigt markieren</button>
    </div>`;
  } else {
    bar.innerHTML = `<div class="actionbar-inner">
      ${earned
        ? '<button type="button" class="btn btn-gold btn-big" data-act="play">Nochmal spielen 🎮</button>'
        : '<button type="button" class="btn btn-primary btn-big" data-act="gift"><span class="shine"></span>Geschenk auspacken 🎁</button>'}
      <button type="button" class="linkbtn" data-act="again">Nochmal trainieren</button>
    </div>`;
  }
  app.append(bar);
  document.body.classList.add('has-actionbar');
  ctx.cleanup.push(() => bar.remove());

  let player = null;
  ctx.cleanup.push(() => { if (player && player.isOpen) { try { player.handle.close(); } catch (_) { /* ignore */ } } });

  // warm up the player while she reads the plan, so "Workout starten" opens instantly
  ctx.timeout(() => {
    const warm = () => { if (ctx.alive()) loadPlayer().catch(() => { /* retried on tap */ }); };
    if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 3000 }); else warm();
  }, 1200);

  const start = async (btn) => {
    if (btn.classList.contains('is-loading')) return;
    btn.classList.add('is-loading');
    const lbl = btn.querySelector('.lbl');
    const old = btn.innerHTML;
    if (lbl) lbl.textContent = 'Einen Moment …';
    let mod;
    try {
      mod = await loadPlayer();
    } catch (err) {
      console.error(err);
      btn.classList.remove('is-loading');
      btn.innerHTML = old;
      toast('Hoppla, das Workout lädt gerade nicht. Prüf kurz dein Internet und versuch’s nochmal. 🙈', 3800);
      return;
    }
    btn.classList.remove('is-loading');
    btn.innerHTML = old;
    if (!ctx.alive()) return;
    const state = { isOpen: true, handle: null };
    player = state;
    try {
      state.handle = mod.openPlayer({
        plan,
        exercises: EXERCISES,
        poses: POSES,
        band: Boolean(store.setting('band', false)),
        sound: Boolean(store.setting('sound', true)),
        // saved as soon as the last step ends — not only when she taps the gift button
        onComplete: () => store.markDone(day),
        onFinish: () => {
          state.isOpen = false;
          store.markDone(day);
          // the player has already unwound its own history entry at this point
          navigate(`#/tag/${day}/geschenk`);
        },
        onClose: () => { state.isOpen = false; },
      });
    } catch (err) {
      console.error(err);
      state.isOpen = false;
      toast('Hoppla, da hat etwas nicht geklappt. Versuch’s gleich nochmal.', 3500);
    }
  };

  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'start' || act === 'again') start(btn);
    else if (act === 'gift' || act === 'play') navigate(`#/tag/${day}/geschenk`);
    else if (act === 'mark') {
      const close = openSheet({
        title: 'Schon erledigt? 💪',
        text: `Super! Dann trag ich Tag ${day} als geschafft ein – und dein Geschenk wartet auf dich.`,
        confirm: 'Ja, als erledigt markieren',
        onConfirm: () => {
          store.markDone(day);
          vibrate(20);
          toast('Eingetragen! Dein Geschenk wartet 🎁');
          render();
        },
      });
      ctx.cleanup.push(close);
    }
  });
}

/* ------------------------------------------------------------------ *
 * prize + tree
 * ------------------------------------------------------------------ */
function loadingHTML(text) {
  return `<div class="load-state"><div class="spinner"></div>${esc(text)}</div>`;
}

function renderPrize(view, ctx, day) {
  if (!store.isDone(day)) {
    // locked → day view (shows the countdown); unlocked but not done → day view with a hint
    try { history.replaceState(history.state, '', `#/tag/${day}`); } catch (_) { /* ignore */ }
    hashAt[navIdx] = `#/tag/${day}`;
    current.name = 'day';
    renderDay(view, ctx, day, { hint: isUnlocked(day) });
    return;
  }
  setTitle(`Geschenk · Tag ${day}`);
  view.innerHTML = `${topbarHTML(`Tag ${day}`, 'Dein Geschenk 🎁')}<div class="game-host">${loadingHTML('Dein Geschenk wird eingepackt …')}</div>`;
  wireBack(view, `#/tag/${day}`);
  const host = view.querySelector('.game-host');
  const mount = async () => {
    try {
      const m = await loadGame();
      if (!ctx.alive()) return;
      host.replaceChildren();
      const inst = m.mountDailyGame(host, { day, onDone: () => {} });
      ctx.cleanup.push(() => { try { inst && inst.destroy && inst.destroy(); } catch (e) { console.error(e); } });
    } catch (err) {
      console.error(err);
      if (!ctx.alive()) return;
      host.innerHTML = oopsHTML('Das Geschenk klemmt 🎁', 'Es lädt gerade nicht. Prüf kurz dein Internet und versuch’s nochmal.', true);
      host.querySelector('[data-retry]')?.addEventListener('click', () => { host.innerHTML = loadingHTML('Neuer Versuch …'); mount(); });
    }
  };
  mount();
}

function renderTree(view, ctx) {
  setTitle('Dein Baum');
  view.innerHTML = `${topbarHTML('Kalender', 'Dein Weihnachtsbaum 🎄')}
    <div class="tree-host">${loadingHTML('Der Baum wird aufgestellt …')}</div>`;
  wireBack(view, '#/');
  const host = view.querySelector('.tree-host');
  const mount = async () => {
    try {
      const m = await loadGame();
      if (!ctx.alive()) return;
      host.replaceChildren();
      const inst = m.mountTree(host, { editable: true });
      ctx.cleanup.push(() => { try { inst && inst.destroy && inst.destroy(); } catch (e) { console.error(e); } });
    } catch (err) {
      console.error(err);
      if (!ctx.alive()) return;
      host.innerHTML = oopsHTML('Der Baum versteckt sich 🎄', 'Er lädt gerade nicht. Prüf kurz dein Internet und versuch’s nochmal.', true);
      host.querySelector('[data-retry]')?.addEventListener('click', () => { host.innerHTML = loadingHTML('Neuer Versuch …'); mount(); });
    }
  };
  mount();
}

/* ------------------------------------------------------------------ *
 * boot
 * ------------------------------------------------------------------ */
window.addEventListener('hashchange', render);

// A reload while the workout player or the catch round was open leaves their extra history
// entry behind (same URL as the page below it): step back over it, so the first back press works.
(() => {
  const st = history.state;
  if (!st || typeof st !== 'object' || !(st.player || st.game)) return;
  const { player, pid, game, idx, ...rest } = st;
  try { history.replaceState(rest, ''); } catch (_) { return; }
  const onPop = () => { window.removeEventListener('popstate', onPop); trackHistory(); };
  window.addEventListener('popstate', onPop);
  history.back();
})();
render();

// expose a tiny debug handle for automated tests (harmless)
window.__app = { render, store, YEAR, get renders() { return renderCount; } };
