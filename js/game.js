// Growing prize game: the daily catch round (canvas) + the Christmas tree scene (SVG/HTML).
//   mountDailyGame(container, { day, onDone }) -> { destroy() }
//   mountTree(container, { highlightDay, editable }) -> { destroy() }
// ?dev=1 exposes window.__game = { win(), state() } while a daily game is mounted.

import { store } from './store.js';
import { CONFIG } from './config.js';
import { ORNAMENTS, ornamentSVG } from './data/ornaments.js';
import { todayDay } from './dates.js';

const TARGET = 12;
const NAME = (CONFIG && CONFIG.name) || 'Helena';

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDev = () => new URLSearchParams(location.search).get('dev') === '1';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const R = (n) => Math.round(n * 10) / 10;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function h(tag, cls, html) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (html != null) n.innerHTML = html;
  return n;
}

function vibrate(p) {
  try { if (navigator.vibrate) navigator.vibrate(p); } catch (_) { /* ignore */ }
}

/* ================================================================== tree geometry
   Scene viewBox 400 x 520. Placements are stored normalized (0..1) within BOX. */
const VB_W = 400;
const VB_H = 520;
const BOX = { x: 40, y: 58, w: 320, h: 387 };
const TIERS = [ // apex y, bottom y, half width at bottom, scallops — top to bottom
  { a: 58, b: 150, w: 60, n: 3 },
  { a: 100, b: 226, w: 92, n: 4 },
  { a: 160, b: 302, w: 118, n: 5 },
  { a: 224, b: 376, w: 141, n: 6 },
  { a: 288, b: 446, w: 162, n: 7 },
];
const STAR_AT = [200, 47];
const ORN_U = 42;  // ornament size in scene units
const STAR_U = 86; // star topper size

function hwAt(y) {
  let hw = 0;
  for (const t of TIERS) {
    if (y < t.a || y > t.b + 6) continue;
    hw = Math.max(hw, t.w * Math.min(1, (y - t.a) / (t.b - t.a)));
  }
  return hw;
}

function clampTree(x, y) {
  const cy = clamp(y, 106, 416);
  const hw = Math.max(0, hwAt(cy) - 13);
  return [clamp(x, 200 - hw, 200 + hw), cy];
}

const toNorm = ([x, y]) => ({ x: (x - BOX.x) / BOX.w, y: (y - BOX.y) / BOX.h });
const toScene = ({ x, y }) => [BOX.x + x * BOX.w, BOX.y + y * BOX.h];

let CANDS = null;
function candidates() {
  if (CANDS) return CANDS;
  CANDS = [];
  let row = 0;
  for (let y = 118; y <= 414; y += 37, row++) {
    const hw = hwAt(y) - 17;
    const off = row % 2 ? 22 : 0;
    for (let k = -8; k <= 8; k++) {
      const x = 200 + k * 44 + off;
      if (Math.abs(x - 200) <= hw) CANDS.push([x, y]);
    }
    if (hw < 22 && !CANDS.some((c) => c[1] === y)) CANDS.push([200, y]);
  }
  return CANDS;
}

// positions (scene units) for every earned ornament except the star
function layout(earned) {
  const pos = new Map();
  const taken = [];
  for (const d of earned) {
    if (d === 24) continue;
    const p = store.getPlacement(d);
    if (p) {
      const s = clampTree(...toScene(p));
      pos.set(d, s);
      taken.push(s);
    }
  }
  const cands = candidates();
  for (const d of earned) {
    if (d === 24 || pos.has(d)) continue;
    let best = cands[0];
    let bestScore = -Infinity;
    for (const c of cands) {
      let m = 140;
      for (const t of taken) m = Math.min(m, Math.hypot(c[0] - t[0], c[1] - t[1]));
      const score = Math.min(m, 92) - 0.06 * Math.hypot(c[0] - 200, c[1] - 300);
      if (score > bestScore) { bestScore = score; best = c; }
    }
    pos.set(d, best);
    taken.push(best);
  }
  return pos;
}

/* ================================================================== scene illustration */
function tierPath(t) {
  const { a, b, w, n } = t;
  const hgt = b - a;
  let d = `M200 ${a} C${R(200 + w * 0.2)} ${R(a + hgt * 0.4)} ${R(200 + w * 0.68)} ${R(b - hgt * 0.2)} ${200 + w} ${b}`;
  const seg = (2 * w) / n;
  for (let i = 0; i < n; i++) {
    const x0 = 200 + w - i * seg;
    d += ` Q${R(x0 - seg / 2)} ${R(b + seg * 0.3)} ${R(x0 - seg)} ${b}`;
  }
  d += ` C${R(200 - w * 0.68)} ${R(b - hgt * 0.2)} ${R(200 - w * 0.2)} ${R(a + hgt * 0.4)} 200 ${a}Z`;
  return d;
}

function frost(t) {
  const { b, w, n } = t;
  const seg = (2 * w) / n;
  let out = '';
  for (let i = 0; i < n; i++) {
    const x0 = 200 + w - i * seg;
    const lit = 0.25 + 0.55 * (i / (n - 1 || 1));
    out += `<path d="M${R(x0 - seg * 0.08)} ${b - 2.2} Q${R(x0 - seg / 2)} ${R(b + seg * 0.3 - 2.6)} ${R(x0 - seg * 0.92)} ${b - 2.2}" opacity="${R(lit * 10) / 10}"/>`;
  }
  return out;
}

const BULB_COLORS = ['#ffd76a', '#ff6b7d', '#9fe0ff', '#fff3c8', '#b6f28a'];

function garlands(u) {
  const rows = [[126, 140], [196, 214], [270, 290], [346, 366], [414, 432]];
  const rnd = rng(24);
  let wires = '';
  let bulbs = '';
  let ci = 0;
  for (const [yl, yr] of rows) {
    const xl = 200 - hwAt(yl) * 0.9;
    const xr = 200 + hwAt(yr) * 0.9;
    const sag = (xr - xl) * 0.16;
    const cx = (xl + xr) / 2;
    const cy = (yl + yr) / 2 + sag;
    wires += `<path d="M${R(xl)} ${yl} Q${R(cx)} ${R(cy)} ${R(xr)} ${yr}"/>`;
    const count = Math.max(3, Math.round((xr - xl) / 27));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = (1 - t) ** 2 * xl + 2 * (1 - t) * t * cx + t * t * xr;
      const y = (1 - t) ** 2 * yl + 2 * (1 - t) * t * cy + t * t * yr + 2.4;
      const c = ci++ % BULB_COLORS.length;
      const dur = (1.6 + rnd() * 2.2).toFixed(2);
      const del = (-rnd() * 4).toFixed(2);
      bulbs += `<g class="g-bulb" style="animation-duration:${dur}s;animation-delay:${del}s"><circle cx="${R(x)}" cy="${R(y)}" r="9" fill="url(#${u}b${c})"/><circle cx="${R(x)}" cy="${R(y)}" r="2.9" fill="${BULB_COLORS[c]}"/><circle cx="${R(x - 0.9)}" cy="${R(y - 0.9)}" r=".9" fill="#fff" opacity=".85"/></g>`;
    }
  }
  const defs = BULB_COLORS.map((c, i) => `<radialGradient id="${u}b${i}"><stop offset="0" stop-color="${c}" stop-opacity=".85"/><stop offset=".35" stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('');
  return { defs, body: `<g class="g-wire" fill="none">${wires}</g><g class="g-bulbs">${bulbs}</g>` };
}

function giftBox(x, y, w, hh, body, shade, ribbon) {
  const cx = x + w / 2;
  return `<g>
<rect x="${x}" y="${y}" width="${w}" height="${hh}" rx="2.5" fill="${body}"/>
<rect x="${R(x + w * 0.62)}" y="${y}" width="${R(w * 0.38)}" height="${hh}" rx="2" fill="${shade}" opacity=".35"/>
<rect x="${x - 2}" y="${y - 3}" width="${w + 4}" height="9" rx="2.5" fill="${body}"/>
<rect x="${x - 2}" y="${y + 3}" width="${w + 4}" height="3" fill="${shade}" opacity=".3"/>
<rect x="${R(cx - 3)}" y="${y - 3}" width="6" height="${hh + 3}" fill="${ribbon}"/>
<path d="M${cx} ${y - 3} C${cx - 4} ${y - 13} ${cx - 15} ${y - 12} ${cx - 12} ${y - 5} C${cx - 10} ${y - 1} ${cx - 4} ${y - 2} ${cx} ${y - 3}Z M${cx} ${y - 3} C${cx + 4} ${y - 13} ${cx + 15} ${y - 12} ${cx + 12} ${y - 5} C${cx + 10} ${y - 1} ${cx + 4} ${y - 2} ${cx} ${y - 3}Z" fill="${ribbon}"/>
<circle cx="${cx}" cy="${y - 3}" r="2.6" fill="${ribbon}"/>
<path d="M${x + 3} ${y + 9} V${y + hh - 4}" stroke="#fff" stroke-width="1.4" opacity=".25" stroke-linecap="round"/>
</g>`;
}

function sceneMarkup(u, { lights, presents, star, finale }) {
  const rnd = rng(7);
  let stars = '';
  for (let i = 0; i < 52; i++) {
    const x = R(rnd() * 400);
    const y = R(4 + rnd() * rnd() * 340);
    const r = R(0.6 + rnd() * 1.25);
    if (rnd() < 0.45) {
      stars += `<circle cx="${x}" cy="${y}" r="${r}" class="g-tw" style="animation-delay:${(-rnd() * 4).toFixed(2)}s;animation-duration:${(2 + rnd() * 3).toFixed(2)}s"/>`;
    } else {
      stars += `<circle cx="${x}" cy="${y}" r="${r}" opacity="${(0.35 + rnd() * 0.5).toFixed(2)}"/>`;
    }
  }
  const tiersBack = [...TIERS].reverse();
  const tiers = tiersBack.map((t) => {
    const d = tierPath(t);
    return `<path d="${d}" fill="url(#${u}tr)"/><path d="${d}" fill="url(#${u}ts)"/>
<g class="g-frost" fill="none" stroke-width="2.4" stroke-linecap="round">${frost(t)}</g>`;
  }).join('');
  // a few lit needle strokes on the moon-lit (left) side
  const needles = TIERS.map((t) => {
    const y1 = t.b - 14, x1 = 200 - t.w * 0.62;
    return `<path d="M${R(x1)} ${y1} q10 -6 22 -6 M${R(x1 + 16)} ${y1 - 18} q8 -5 18 -5"/>`;
  }).join('');
  const g = lights ? garlands(u) : { defs: '', body: '' };
  const gifts = presents ? `<g class="g-presents">
${giftBox(104, 432, 48, 38, '#c92a45', '#5a0a1a', '#f2c75a')}
${giftBox(154, 448, 30, 25, '#e7b43f', '#6e450b', '#c92a45')}
${giftBox(220, 438, 42, 35, '#f4ede2', '#7a6a58', '#2f8a57')}
${giftBox(264, 452, 30, 21, '#2f7d55', '#0f3424', '#e8475c')}
</g>` : '';
  const shoot = finale ? `<g class="g-shoot"><path d="M0 0 L-46 -14" stroke="url(#${u}sh)" stroke-width="2.2" stroke-linecap="round"/><circle r="2.2" fill="#fff"/></g>` : '';
  return `<svg class="g-scene-svg" viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="${u}sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="470">
<stop offset="0" style="stop-color:var(--g-sky-1)"/><stop offset=".45" style="stop-color:var(--g-sky-2)"/><stop offset=".8" style="stop-color:var(--g-sky-3)"/><stop offset="1" style="stop-color:var(--g-sky-4)"/></linearGradient>
<radialGradient id="${u}mg"><stop offset="0" style="stop-color:var(--g-moon)" stop-opacity=".35"/><stop offset="1" style="stop-color:var(--g-moon)" stop-opacity="0"/></radialGradient>
<linearGradient id="${u}tr" gradientUnits="userSpaceOnUse" x1="40" y1="0" x2="360" y2="0">
<stop offset="0" style="stop-color:var(--g-tree-1)"/><stop offset=".55" style="stop-color:var(--g-tree-2)"/><stop offset="1" style="stop-color:var(--g-tree-3)"/></linearGradient>
<linearGradient id="${u}ts" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03140b" stop-opacity=".42"/><stop offset=".5" stop-color="#03140b" stop-opacity="0"/></linearGradient>
<linearGradient id="${u}tk" x1="0" x2="1"><stop offset="0" stop-color="#4a2a14"/><stop offset=".4" stop-color="#7a4a26"/><stop offset="1" stop-color="#3a200e"/></linearGradient>
<radialGradient id="${u}sg"><stop offset="0" stop-color="#fff2a8" stop-opacity=".9"/><stop offset=".35" stop-color="#ffd24a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient>
<radialGradient id="${u}wg"><stop offset="0" stop-color="#ffcf6b" stop-opacity=".8"/><stop offset="1" stop-color="#ffcf6b" stop-opacity="0"/></radialGradient>
<linearGradient id="${u}sh" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="${u}mm"><circle cx="326" cy="84" r="22" fill="#fff"/><circle cx="335" cy="77" r="18.5" fill="#000"/></mask>
${g.defs}
</defs>
<rect width="${VB_W}" height="${VB_H}" fill="url(#${u}sky)"/>
<g class="g-stars" fill="var(--g-star)">${stars}</g>
<circle cx="326" cy="84" r="64" fill="url(#${u}mg)"/>
<circle cx="326" cy="84" r="21" style="fill:var(--g-moon)" mask="url(#${u}mm)"/>
${shoot}
<path d="M0 396 C62 372 122 380 172 393 C232 408 300 370 400 384 V520 H0Z" style="fill:var(--g-hill-far)"/>
<g style="fill:var(--g-far-tree)"><path d="M104 392 l7 -19 l7 19Z M118 395 l6 -15 l6 15Z M292 383 l7 -20 l7 20Z M308 382 l6 -15 l6 15Z M352 380 l7 -18 l7 18Z"/></g>
<g><circle cx="58" cy="380" r="16" fill="url(#${u}wg)"/>
<path d="M44 386 V375 L58 365 L72 375 V386Z" style="fill:var(--g-cabin)"/>
<path d="M41 377 L58 362.6 L75 377" fill="none" style="stroke:var(--g-snow)" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>
<rect x="54" y="375" width="7" height="6" fill="#ffd36b"/></g>
<path d="M0 440 C82 426 150 446 200 445 C262 444 322 424 400 434 V520 H0Z" style="fill:var(--g-snow)"/>
<path d="M0 478 C110 466 290 486 400 470 V520 H0Z" style="fill:var(--g-snow-shade)" opacity=".55"/>
<ellipse cx="200" cy="455" rx="154" ry="12" fill="#06121c" opacity=".22"/>
<rect x="186" y="418" width="28" height="44" rx="3" fill="url(#${u}tk)"/>
${tiers}
<g class="g-needles" fill="none" stroke-width="1.6" stroke-linecap="round">${needles}</g>
${g.body}
${gifts}
${star ? `<circle class="g-star-glow" cx="${STAR_AT[0]}" cy="${STAR_AT[1]}" r="74" fill="url(#${u}sg)"/>` : ''}
</svg>`;
}

function snowLayer(n, seed) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) {
    const s = (1.6 + r() * 3.4).toFixed(1);
    const d = (7 + r() * 8).toFixed(1);
    out += `<i style="left:${(r() * 100).toFixed(1)}%;--s:${s}px;--d:${d}s;--dl:${(-r() * d).toFixed(1)}s;--dx:${((r() - 0.5) * 36).toFixed(0)}px;--o:${(0.5 + r() * 0.45).toFixed(2)}"></i>`;
  }
  return out;
}

/* ================================================================== tree scene component */
let sceneUid = 0;

function createScene({ editable = false, highlightDay = null, placingDay = null } = {}) {
  const u = `gs${++sceneUid}-`;
  const earned = store.earnedOrnaments();
  const count = earned.length;
  const opts = {
    lights: count >= 6,
    snow: count >= 12,
    presents: count >= 18,
    star: earned.includes(24),
    finale: count >= 24,
  };
  const pos = layout(earned);
  // remember default spots of never-placed ornaments, so they never jump around later
  for (const d of earned) {
    if (d !== 24 && d !== placingDay && !store.getPlacement(d) && pos.has(d)) store.setPlacement(d, toNorm(pos.get(d)));
  }

  const el = h('div', 'g-scene');
  if (opts.finale) el.classList.add('is-finale');
  el.innerHTML = sceneMarkup(u, opts);
  if (opts.snow) el.append(h('div', 'g-snow g-snow--back', snowLayer(22, 3)));
  const layer = h('div', 'g-orns');
  el.append(layer);
  if (opts.snow) el.append(h('div', 'g-snow g-snow--front', snowLayer(16, 9)));
  if (count === 0) {
    el.append(h('div', 'g-empty', '<b>Noch ganz schön nackig hier&nbsp;🙈</b><span>Hinter jedem Türchen wartet ein Anhänger – mach dein Workout und gewinn ihn!</span>'));
  }

  let locked = !editable && !placingDay;
  const nodes = new Map();

  function setPos(node, [x, y]) {
    node.style.left = `${(x / VB_W) * 100}%`;
    node.style.top = `${(y / VB_H) * 100}%`;
  }

  const swayRnd = rng(42);
  for (const d of earned) {
    const o = ORNAMENTS[d - 1];
    if (!o) continue;
    const isStar = d === 24;
    const node = h('button', `g-orn${isStar ? ' g-orn--star' : ''}`);
    node.type = 'button';
    node.dataset.day = d;
    node.setAttribute('aria-label', `${o.name}, Tag ${d}`);
    node.style.setProperty('--sw-d', `${(2.6 + swayRnd() * 1.8).toFixed(2)}s`);
    node.style.setProperty('--sw-dl', `${(-swayRnd() * 3).toFixed(2)}s`);
    node.innerHTML = `<span class="g-orn-sway">${ornamentSVG(d, { loop: !isStar })}</span>`;
    setPos(node, isStar ? STAR_AT : pos.get(d));
    if (d === highlightDay) node.classList.add('is-new');
    if (d === placingDay) node.classList.add('is-pending');
    layer.append(node);
    nodes.set(d, node);
  }

  let hint = null;
  if (placingDay && placingDay !== 24 && nodes.has(placingDay)) {
    hint = h('div', 'g-drag-hint', 'Zieh mich! <span aria-hidden="true">👆</span>');
    const p = pos.get(placingDay);
    hint.style.left = `${(p[0] / VB_W) * 100}%`;
    hint.style.top = `${((p[1] - ORN_U * 0.62) / VB_H) * 100}%`;
    el.append(hint);
  }

  // ---- tooltip
  let tip = null;
  let tipDay = null;
  function hideTip() {
    if (tip) tip.remove();
    tip = null;
    tipDay = null;
  }
  function showTip(day) {
    hideTip();
    const o = ORNAMENTS[day - 1];
    const node = nodes.get(day);
    if (!o || !node) return;
    tip = h('div', 'g-tip', `<div class="g-tip-orn">${ornamentSVG(day)}</div><div class="g-tip-txt"><b>${o.name}</b><small>Tag ${day}</small><span>${o.line}</span></div>`);
    tip.setAttribute('role', 'status');
    el.append(tip);
    tipDay = day;
    const sr = el.getBoundingClientRect();
    const nr = node.getBoundingClientRect();
    const cx = nr.left + nr.width / 2 - sr.left;
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    let top = nr.top - sr.top - th - 10;
    let below = false;
    if (top < 6) { top = nr.bottom - sr.top + 10; below = true; }
    const left = clamp(cx - tw / 2, 6, sr.width - tw - 6);
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
    tip.style.setProperty('--ax', `${clamp(cx - left, 16, tw - 16)}px`);
    tip.classList.toggle('is-below', below);
  }

  // ---- drag & drop
  let drag = null;
  let suppressClick = false;
  let pending = placingDay && placingDay !== 24 ? pos.get(placingDay) : null;

  const canDrag = (day) => !locked && day !== 24 && (placingDay ? day === placingDay : editable);

  // keep a little breathing room between ornaments: find the nearest free spot on the tree
  function nudge(day, p) {
    const MIN = 31;
    const free = (q) => {
      let m = Infinity;
      for (const [d, o] of pos) if (d !== day) m = Math.min(m, Math.hypot(q[0] - o[0], q[1] - o[1]));
      return m;
    };
    if (free(p) >= MIN) return p;
    let best = p;
    let bestFree = free(p);
    for (let r = 8; r <= 96; r += 8) {
      let found = null;
      let foundDist = Infinity;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const q = clampTree(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r);
        const f = free(q);
        if (f > bestFree) { bestFree = f; best = q; }
        const dist = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (f >= MIN && dist < foundDist) { found = q; foundDist = dist; }
      }
      if (found) return found;
    }
    return best;
  }

  function onDown(e) {
    const node = e.target.closest('.g-orn');
    if (!node || (drag && drag.moved)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const day = Number(node.dataset.day);
    const can = canDrag(day);
    drag = {
      id: e.pointerId, node, day, can, x0: e.clientX, y0: e.clientY, moved: false,
      rect: el.getBoundingClientRect(), start: pos.get(day), cur: pos.get(day), type: e.pointerType,
    };
    if (can) {
      try { node.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      e.preventDefault();
    }
  }

  function onMove(e) {
    if (!drag || e.pointerId !== drag.id || !drag.can) return;
    const dx = e.clientX - drag.x0;
    const dy = e.clientY - drag.y0;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 7) return;
      drag.moved = true;
      hideTip();
      drag.node.classList.remove('is-dropped', 'is-new');
      drag.node.classList.add('is-drag', 'is-lifting');
      setTimeout(() => drag && drag.node.classList.remove('is-lifting'), 160);
      if (hint) { hint.remove(); hint = null; }
    }
    const k = VB_W / drag.rect.width;
    const lift = drag.type === 'touch' ? 34 : 0;
    const p = clampTree(drag.start[0] + dx * k, drag.start[1] + (dy - lift) * k);
    drag.cur = p;
    setPos(drag.node, p);
  }

  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!d.moved) return; // click handler shows the tooltip
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    const p = nudge(d.day, d.cur);
    pos.set(d.day, p);
    setPos(d.node, p);
    d.node.classList.remove('is-drag', 'is-lifting');
    d.node.classList.remove('is-dropped');
    void d.node.offsetWidth;
    d.node.classList.add('is-dropped');
    vibrate(8);
    if (placingDay) pending = p;
    else if (editable) store.setPlacement(d.day, toNorm(p));
  }

  function onClick(e) {
    const node = e.target.closest('.g-orn');
    if (!node) return;
    if (suppressClick) { suppressClick = false; return; }
    const day = Number(node.dataset.day);
    if (tipDay === day) hideTip();
    else showTip(day);
  }

  function onKey(e) {
    const node = e.target.closest('.g-orn');
    if (!node) return;
    const day = Number(node.dataset.day);
    if (e.key === 'Escape') { hideTip(); return; }
    const dirs = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] };
    if (!dirs[e.key] || !canDrag(day)) return;
    e.preventDefault();
    hideTip();
    const cur = pos.get(day);
    const p = clampTree(cur[0] + dirs[e.key][0], cur[1] + dirs[e.key][1]);
    pos.set(day, p);
    setPos(node, p);
    if (placingDay) pending = p;
    else if (editable) store.setPlacement(day, toNorm(p));
  }

  function onDocDown(e) {
    if (tip && !e.target.closest('.g-tip') && !e.target.closest('.g-orn')) hideTip();
  }

  layer.addEventListener('pointerdown', onDown);
  layer.addEventListener('pointermove', onMove);
  layer.addEventListener('pointerup', onUp);
  layer.addEventListener('pointercancel', onUp);
  layer.addEventListener('lostpointercapture', onUp);
  layer.addEventListener('click', onClick);
  layer.addEventListener('keydown', onKey);
  document.addEventListener('pointerdown', onDocDown, true);

  return {
    el,
    count,
    opts,
    pending: () => pending,
    lock() {
      locked = true;
      el.classList.add('is-locked');
      for (const n of nodes.values()) n.classList.remove('is-pending');
      if (hint) { hint.remove(); hint = null; }
    },
    celebrate(day) {
      const node = nodes.get(day);
      if (!node) return;
      node.classList.remove('is-dropped', 'is-pending');
      node.classList.add('is-hung', 'is-new');
      const burst = h('div', 'g-burst');
      burst.style.left = node.style.left;
      burst.style.top = node.style.top;
      for (let i = 0; i < 10; i++) {
        const s = h('i');
        s.style.setProperty('--a', `${i * 36}deg`);
        burst.append(s);
      }
      el.append(burst);
      setTimeout(() => burst.remove(), 1200);
    },
    destroy() {
      hideTip();
      document.removeEventListener('pointerdown', onDocDown, true);
      el.remove();
    },
  };
}

/* ================================================================== mountTree */
function nextGoal(count, hasStar) {
  const n = (k) => `Noch ${k - count} Anhänger`;
  if (count < 6) return `${n(6)}, dann gehen die Lichter an ✨`;
  if (count < 12) return `${n(12)}, dann fängt es an zu schneien ❄️`;
  if (count < 18) return `${n(18)}, dann liegen Geschenke unterm Baum 🎁`;
  if (count < 24) return hasStar ? `${n(24)}, dann ist dein Baum komplett 🎄` : `${n(24)}, dann kommt der Stern auf die Spitze ⭐`;
  return 'Alle 24 Anhänger – dein Baum ist komplett! 🎄';
}

function finaleBanner() {
  return h('div', 'g-finale', `<span class="g-finale-spark" aria-hidden="true">✨</span>
<p class="g-finale-title">Frohe Weihnachten, ${NAME}!</p>
<p class="g-finale-sub">24 Tage · 240 Minuten · 1 Knackpo 🍑</p>`);
}

export function mountTree(container, { highlightDay = null, editable = true } = {}) {
  const root = h('section', 'g-tree');
  const scene = createScene({ editable, highlightDay });
  const { count } = scene;
  const hasStar = scene.opts.star;
  const miles = [
    [6, '✨', 'Lichter'], [12, '❄️', 'Schnee'], [18, '🎁', 'Geschenke'], [24, '⭐', 'Stern'],
  ].map(([k, ico, label]) => {
    const on = k === 24 ? hasStar : count >= k;
    return `<li class="${on ? 'is-on' : ''}"><span aria-hidden="true">${ico}</span><b>${label}</b><small>${k === 24 ? 'Tag 24' : `ab ${k}`}</small></li>`;
  }).join('');
  const head = h('div', 'g-tree-head', `<p class="g-count"><b>${count}</b><span>/ 24 Anhänger</span></p>
<p class="g-next">${nextGoal(count, hasStar)}</p>`);
  root.append(head);
  if (count >= 24) root.append(finaleBanner());
  root.append(scene.el);
  root.append(h('ol', 'g-miles', miles));
  if (count > 0) {
    root.append(h('p', 'g-tree-tip', editable
      ? 'Tipp auf einen Anhänger, um ihn dir anzusehen – oder zieh ihn an eine neue Stelle.'
      : 'Tipp auf einen Anhänger, um ihn dir anzusehen.'));
  }
  container.append(root);
  return {
    destroy() {
      scene.destroy();
      root.remove();
    },
  };
}

/* ================================================================== daily game: twists & sprites */
const TWISTS = {
  wobble: { icon: '〰️', name: 'Wackelig', desc: 'Heute tanzen die Teile beim Fallen hin und her.' },
  wind: { icon: '🌬️', name: 'Windig', desc: 'Ein frischer Wind weht – alles fliegt ein bisschen schräg.' },
  double: { icon: '✌️', name: 'Doppelpack', desc: 'Manchmal kommen sie zu zweit. Doppelt hält besser!' },
  gold: { icon: '✨', name: 'Goldregen', desc: 'Heute fallen extra viele Goldsterne – die zählen doppelt.' },
  ice: { icon: '⛸️', name: 'Glatteis', desc: 'Huch, glatt! Dein Korb rutscht ein kleines bisschen nach.' },
  big: { icon: '🔍', name: 'XXL-Tag', desc: 'Heute ist alles extra groß – leichter wird’s nicht!' },
  starfall: { icon: '💛', name: 'Herzregen-Finale', desc: 'Letzter Tag! Statt Goldsternen regnet es heute goldene Herzen – die zählen doppelt.' },
};
const SCHEDULE = [null,
  null, null, 'wobble', null, 'big', 'wind', null, 'double', 'gold', null, 'ice', 'wobble',
  null, 'wind', 'double', null, 'gold', 'wobble', 'ice', 'wind', 'double', null, 'gold', 'starfall'];

function params(day) {
  const k = (day - 1) / 23;
  const tw = SCHEDULE[day] || null;
  const p = {
    twist: tw,
    fall: 3.6 - 0.6 * k,         // seconds from top to basket
    interval: 1.5 - 0.25 * k,    // seconds between spawns
    coal: 0.28 + 0.08 * k,
    bonus: 0.07,
    size: 1,
    stiff: 520,
    zeta: 1,
  };
  if (tw === 'big') { p.size = 1.3; p.fall *= 1.12; }
  if (tw === 'gold') p.bonus = 0.16;
  if (tw === 'starfall') { p.bonus = 0.18; p.coal = 0.3; }
  if (tw === 'ice') { p.stiff = 130; p.zeta = 0.42; }
  if (tw === 'wind' || tw === 'wobble') p.fall *= 1.06;
  return p;
}

const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';

const BONUS_STAR_SVG = (() => {
  const cx = 50, cy = 52, ro = 44, ri = 19;
  const P = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? ri : ro;
    P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  let f = '';
  for (let i = 0; i < 10; i++) {
    const a = P[i], b = P[(i + 1) % 10];
    f += `<path d="M${cx} ${cy}L${R(a[0])} ${R(a[1])}L${R(b[0])} ${R(b[1])}Z" fill="${i % 2 ? '#e2a21c' : '#ffe27a'}"/>`;
  }
  const o = P.map((p, i) => `${i ? 'L' : 'M'}${R(p[0])} ${R(p[1])}`).join('') + 'Z';
  return `<svg ${SVG_NS} viewBox="0 0 100 100"><path d="${o}" fill="none" stroke="#8a5408" stroke-width="4" stroke-linejoin="round"/>${f}<path d="${o}" fill="none" stroke="#fff6c8" stroke-width="1.2" stroke-linejoin="round" opacity=".8"/><path d="M50 40 Q50 52 62 52 Q50 52 50 64 Q50 52 38 52 Q50 52 50 40Z" fill="#fff"/></svg>`;
})();

const BONUS_HEART_SVG = `<svg ${SVG_NS} viewBox="0 0 100 100"><defs><radialGradient id="gheart-g" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fff4c4"/><stop offset=".5" stop-color="#f5c84f"/><stop offset="1" stop-color="#b47a10"/></radialGradient></defs>
<path d="M50 88 C36 77 10 62 10 38 C10 24 20 14 32 14 C40 14 46 18 50 26 C54 18 60 14 68 14 C80 14 90 24 90 38 C90 62 64 77 50 88Z" fill="url(#gheart-g)" stroke="#8a5408" stroke-width="3.4" stroke-linejoin="round"/>
<ellipse cx="30" cy="34" rx="9" ry="5.6" transform="rotate(-35 30 34)" fill="#fff" opacity=".65"/><path d="M70 30 Q70 40 80 40 Q70 40 70 50 Q70 40 60 40 Q70 40 70 30Z" fill="#fff"/></svg>`;

const COAL_SVG = `<svg ${SVG_NS} viewBox="0 0 100 100"><defs><radialGradient id="gcoal-g" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#6e6e7c"/><stop offset=".5" stop-color="#34343f"/><stop offset="1" stop-color="#15151b"/></radialGradient></defs>
<path d="M20 46 L34 24 L58 18 L80 30 L86 56 L74 80 L46 86 L22 72Z" fill="url(#gcoal-g)" stroke="#d6dcea" stroke-width="4" stroke-linejoin="round"/>
<path d="M34 24 L46 40 L58 18 M46 40 L80 30 M46 40 L22 72 M46 40 L60 56 L86 56 M60 56 L74 80" fill="none" stroke="#8a8a9a" stroke-width="1.6" opacity=".55"/>
<path d="M30 64 L38 70 L44 66 M66 72 L70 66" fill="none" stroke="#ff7a3d" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>
<path d="M36 42 L46 47 M64 42 L54 47" stroke="#f2f4fa" stroke-width="3.2" stroke-linecap="round"/>
<circle cx="42" cy="51" r="3.4" fill="#f2f4fa"/><circle cx="58" cy="51" r="3.4" fill="#f2f4fa"/>
<path d="M42 64 Q50 58 58 64" fill="none" stroke="#f2f4fa" stroke-width="3" stroke-linecap="round"/></svg>`;

const BASKET_BACK_SVG = `<svg ${SVG_NS} viewBox="0 0 140 100"><path d="M8 27 Q70 6 132 27 Q70 44 8 27Z" fill="#4a2a12"/><path d="M14 27 Q70 10 126 27" fill="none" stroke="#2e1808" stroke-width="2" opacity=".6"/></svg>`;

const BASKET_FRONT_SVG = (() => {
  let weave = '';
  for (let r = 0; r < 4; r++) {
    const y = 40 + r * 12;
    weave += `<path d="M${16 + r * 2} ${y} Q70 ${y + 15 - r * 0.6} ${124 - r * 2} ${y}" fill="none" stroke="#7a4518" stroke-width="1.6" opacity=".55"/>`;
  }
  let ticks = '';
  for (let i = 0; i < 11; i++) {
    const x = 22 + i * 9.6;
    ticks += `<path d="M${R(x)} 38 L${R(x + (x - 70) * -0.08)} 90" stroke="#8a5420" stroke-width="1.2" opacity=".35"/>`;
  }
  return `<svg ${SVG_NS} viewBox="0 0 140 100"><defs>
<linearGradient id="wk" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e3a862"/><stop offset=".6" stop-color="#c2803e"/><stop offset="1" stop-color="#8e5524"/></linearGradient>
<linearGradient id="wks" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#2a1205" stop-opacity=".12"/><stop offset="1" stop-color="#2a1205" stop-opacity=".3"/></linearGradient>
<linearGradient id="rim" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e9b072"/><stop offset="1" stop-color="#9a5e28"/></linearGradient>
<linearGradient id="bw" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#f0566c"/><stop offset="1" stop-color="#a8132f"/></linearGradient></defs>
<path d="M9 28 Q70 48 131 28 L119 86 Q70 101 21 86Z" fill="url(#wk)" stroke="#6a3a14" stroke-width="1.4" stroke-linejoin="round"/>
${weave}${ticks}
<path d="M9 28 Q70 48 131 28 L119 86 Q70 101 21 86Z" fill="url(#wks)"/>
<path d="M7 27 Q70 48 133 27" fill="none" stroke="#6a3a14" stroke-width="11" stroke-linecap="round"/>
<path d="M7 27 Q70 48 133 27" fill="none" stroke="url(#rim)" stroke-width="8.4" stroke-linecap="round"/>
<path d="M7 27 Q70 48 133 27" fill="none" stroke="#7a4518" stroke-width="8.4" stroke-dasharray="3 5" stroke-linecap="butt" opacity=".45"/>
<path d="M14 26 Q40 35 62 37" fill="none" stroke="#fff" stroke-width="1.6" opacity=".35" stroke-linecap="round"/>
<g transform="translate(70 52)">
<path d="M-2 2 L-10 20 L-5.4 18.4 L-3.4 22.6 L2.4 3.6Z M2 2 L10.4 19.4 L5.6 18.2 L3.8 22.2 L-1.8 3.6Z" fill="url(#bw)" stroke="#7a0c22" stroke-width=".7"/>
<path d="M-1 0 C-6 -10 -20 -11 -19.4 -1.6 C-18.8 5.4 -7 5 -1 0Z M1 0 C6 -10 20 -11 19.4 -1.6 C18.8 5.4 7 5 1 0Z" fill="url(#bw)" stroke="#7a0c22" stroke-width=".7"/>
<rect x="-3.8" y="-4.4" width="7.6" height="8.6" rx="2.8" fill="#a8132f" stroke="#7a0c22" stroke-width=".7"/>
<path d="M-15 -4.6 C-12 -7.6 -8 -7.4 -5.4 -4.4" stroke="#fff" stroke-width="1.2" fill="none" opacity=".5" stroke-linecap="round"/></g>
<g transform="translate(30 50) rotate(-12)"><path d="M0 0 C3 -4 5 -2 7 -5 C8 -2 11 -3 13 -5 C13 -2 16 -1 19 0 C16 1 13 2 13 5 C11 3 8 2 7 5 C5 2 3 4 0 0Z" fill="#2f8a57" stroke="#174f2b" stroke-width=".6"/>
<circle cx="0" cy="1" r="3" fill="#e0192f"/><circle cx="4" cy="3" r="2.6" fill="#c41228"/></g>
</svg>`;
})();

const GIFT_SVG = `<svg viewBox="0 0 120 120" class="g-gift-svg" aria-hidden="true" focusable="false">
<ellipse cx="60" cy="111" rx="40" ry="5" fill="currentColor" opacity=".12"/>
<g class="g-gift-body">
<rect x="22" y="54" width="76" height="54" rx="6" fill="#c92a45"/>
<rect x="68" y="54" width="30" height="54" rx="5" fill="#7a0c22" opacity=".28"/>
<g fill="#fff" opacity=".22"><circle cx="32" cy="66" r="2"/><circle cx="42" cy="80" r="2"/><circle cx="32" cy="94" r="2"/><circle cx="78" cy="68" r="2"/><circle cx="88" cy="84" r="2"/><circle cx="78" cy="98" r="2"/></g>
<rect x="52" y="54" width="16" height="54" fill="#f2c75a"/><rect x="62" y="54" width="6" height="54" fill="#c48d22" opacity=".5"/></g>
<g class="g-gift-lid">
<rect x="16" y="40" width="88" height="18" rx="5" fill="#e0405a"/>
<rect x="16" y="52" width="88" height="6" rx="3" fill="#7a0c22" opacity=".25"/>
<rect x="51" y="40" width="18" height="18" fill="#ffd97a"/>
<path d="M60 40 C52 24 30 22 32 34 C34 44 50 43 60 40Z M60 40 C68 24 90 22 88 34 C86 44 70 43 60 40Z" fill="#ffd97a" stroke="#c48d22" stroke-width="1.2"/>
<path d="M60 40 C54 31 42 29 40 34 M60 40 C66 31 78 29 80 34" stroke="#c48d22" stroke-width="1.6" fill="none" opacity=".6"/>
<rect x="55" y="35" width="10" height="9" rx="3" fill="#f2c75a" stroke="#c48d22" stroke-width="1"/></g>
<g class="g-gift-tag"><path d="M88 66 L106 72 L104 92 L86 88Z" fill="#fff6e6" stroke="#b8a58a" stroke-width="1.2" stroke-linejoin="round"/>
<text x="95.5" y="85" text-anchor="middle" font-family="Fraunces, Georgia, serif" font-weight="800" font-size="15" fill="#c92a45" transform="rotate(8 95.5 80)">?</text></g>
<path d="M14 26 Q14 32 20 32 Q14 32 14 38 Q14 32 8 32 Q14 32 14 26Z M104 18 Q104 22 108 22 Q104 22 104 26 Q104 22 100 22 Q104 22 104 18Z" fill="#e0b450"/>
</svg>`;

function svgImage(svg, px) {
  return new Promise((resolve) => {
    const img = new Image();
    const sized = svg.replace('<svg ', `<svg width="${px}" height="${px}" `);
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized)}`;
  });
}

async function raster(svg, w, hgt = w) {
  const px = Math.max(8, Math.round(w));
  const ph = Math.max(8, Math.round(hgt));
  const img = await svgImage(svg.replace(/viewBox="0 0 140 100"/, 'viewBox="0 0 140 100" preserveAspectRatio="none"'), Math.max(px, ph));
  const c = document.createElement('canvas');
  c.width = px;
  c.height = ph;
  if (img) {
    try { c.getContext('2d').drawImage(img, 0, 0, px, ph); } catch (_) { /* ignore */ }
  }
  return c;
}

function glowSprite(px, color) {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(255,210,74,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, px, px);
  return c;
}

/* ================================================================== sound (tiny WebAudio synth) */
function createSfx() {
  let ac = null;
  let out = null;
  const enabled = () => store.setting('sound', true);
  function ctx() {
    if (!enabled()) return null;
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
        out = ac.createGain();
        out.gain.value = 0.55;
        out.connect(ac.destination);
      }
      if (ac.state === 'suspended') ac.resume();
    } catch (_) { return null; }
    return ac;
  }
  function tone(freq, at, dur, { type = 'sine', gain = 0.18, to = null } = {}) {
    const a = ctx();
    if (!a) return;
    const t0 = a.currentTime + at;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(out);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  const SCALE = [784, 880, 988, 1175, 1319, 1568];
  return {
    unlock() { ctx(); },
    catch(streak) {
      const f = SCALE[Math.min(streak, SCALE.length - 1)];
      tone(f, 0, 0.16, { type: 'triangle', gain: 0.16 });
      tone(f * 2, 0, 0.1, { gain: 0.05 });
    },
    bonus() { tone(1175, 0, 0.12, { type: 'triangle', gain: 0.15 }); tone(1568, 0.07, 0.2, { type: 'triangle', gain: 0.15 }); tone(2093, 0.14, 0.25, { gain: 0.08 }); },
    coal() { tone(180, 0, 0.22, { type: 'triangle', gain: 0.22, to: 70 }); tone(90, 0, 0.18, { type: 'sine', gain: 0.15, to: 50 }); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.4, { type: 'triangle', gain: 0.15 })); tone(1568, 0.5, 0.6, { gain: 0.08 }); },
    close() { try { if (ac) ac.close(); } catch (_) { /* ignore */ } ac = null; },
  };
}

/* ================================================================== the catch round */
const PILE = [[0, -0.02], [-0.2, 0.02], [0.2, 0.02], [-0.36, 0.06], [0.36, 0.06], [-0.1, -0.12], [0.1, -0.12],
  [-0.27, -0.07], [0.27, -0.07], [0, -0.22], [-0.17, -0.2], [0.17, -0.2]];

function createRound({ day, replay, onWin, onFinish, onQuit, instantWin = false }) {
  const P = params(day);
  const sfx = createSfx();
  sfx.unlock();

  const stage = h('div', 'g-stage');
  stage.setAttribute('role', 'dialog');
  stage.setAttribute('aria-modal', 'true');
  stage.setAttribute('aria-label', 'Fangspiel');
  stage.innerHTML = `<div class="g-play"><canvas class="g-bg"></canvas><canvas class="g-fg"></canvas></div>
<div class="g-hud">
  <div class="g-progress" aria-live="polite"><span class="g-pips">${'<i></i>'.repeat(TARGET)}</span><span class="g-score"><b>0</b>/${TARGET}</span></div>
  <button type="button" class="g-hud-btn" data-act="pause" aria-label="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg></button>
</div>
<div class="g-banner" aria-live="polite"></div>
<div class="g-finger"><span aria-hidden="true">👆</span> Zieh den Korb hin und her</div>
<div class="g-safe-probe"></div>
<div class="g-sheet" hidden><div class="g-sheet-card">
  <p class="g-sheet-title">Kurze Pause ☕</p>
  <p class="g-sheet-txt"></p>
  <button type="button" class="g-btn g-btn--primary g-btn--big" data-act="resume">Weiterspielen</button>
  <div class="g-sheet-row">
    <button type="button" class="g-btn g-btn--soft" data-act="sound"></button>
    <button type="button" class="g-btn g-btn--soft" data-act="quit">Aufhören</button>
  </div>
</div></div>
<div class="g-reveal" hidden></div>`;
  document.body.append(stage);

  const play = stage.querySelector('.g-play');
  const bgC = stage.querySelector('.g-bg');
  const fgC = stage.querySelector('.g-fg');
  const fg = fgC.getContext('2d');
  const pips = [...stage.querySelectorAll('.g-pips i')];
  const scoreEl = stage.querySelector('.g-score b');
  const banner = stage.querySelector('.g-banner');
  const finger = stage.querySelector('.g-finger');
  const sheet = stage.querySelector('.g-sheet');
  const reveal = stage.querySelector('.g-reveal');
  const soundBtn = stage.querySelector('[data-act="sound"]');

  const css = getComputedStyle(document.documentElement);
  const tok = (n, f) => (css.getPropertyValue(n).trim() || f);
  const CONFETTI = [tok('--berry-2', '#d23c55'), tok('--gold-2', '#e0b450'), tok('--pine-2', '#2f6b50'), '#ffffff', '#9fe0ff', '#ff8fae'];

  const S = {
    W: 0, H: 0, pw: 0, ox: 0, dpr: 1, safeTop: 0, safeBottom: 0, hudH: 64,
    size: 50, bw: 130, bh: 93, groundY: 0, mouthY: 0, spawnY: 0,
    items: [], parts: [], floats: [], flakes: [],
    basket: { x: 0, tx: 0, vx: 0, squash: 0, flash: 0 },
    score: 0, spawned: 0, nextSpawn: 0.9, t: 0, streak: 0, coalRun: 0, lastGoodX: null,
    running: false, paused: false, won: false, wind: 0, pileAnim: 0, touched: false,
  };
  const sprites = { good: null, bonus: null, coal: null, back: null, front: null, mini: null, glow: null };
  let raf = 0;
  let last = 0;
  let destroyed = false;
  let bannerTimer = 0;
  let pendingWin = instantWin;
  const timers = new Set();
  const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; };

  function measure() {
    const r = stage.getBoundingClientRect();
    S.W = Math.max(280, r.width);
    S.H = Math.max(420, r.height);
    S.dpr = Math.min(3, window.devicePixelRatio || 1);
    const probe = stage.querySelector('.g-safe-probe');
    const ps = getComputedStyle(probe);
    S.safeTop = parseFloat(ps.paddingTop) || 0;
    S.safeBottom = parseFloat(ps.paddingBottom) || 0;
    const hud = stage.querySelector('.g-hud');
    S.hudH = hud.getBoundingClientRect().height || 64;
    S.pw = Math.min(S.W, 600);          // playfield width (centered on wide screens)
    S.ox = (S.W - S.pw) / 2;
    S.size = clamp(S.pw * 0.125, 44, 62) * P.size;
    S.bw = clamp(S.pw * 0.31, 112, 156);
    S.bh = S.bw * (100 / 140);
    S.groundY = S.H - S.safeBottom - Math.max(88, S.H * 0.11);
    S.basketTop = S.groundY + 6 - S.bh;
    S.mouthY = S.basketTop + S.bh * 0.3;
    S.spawnY = S.hudH * 0.55 - S.size * 0.5;
    for (const c of [bgC, fgC]) {
      c.width = Math.round(S.W * S.dpr);
      c.height = Math.round(S.H * S.dpr);
    }
    finger.style.top = `${S.groundY + 18}px`;
  }

  async function loadSprites() {
    const d = S.dpr;
    const sz = Math.round(S.size * d);
    const goodSvg = ornamentSVG(day);
    const [good, bonus, coal, back, front, mini] = await Promise.all([
      raster(goodSvg, sz),
      raster(day === 24 ? BONUS_HEART_SVG : BONUS_STAR_SVG, Math.round(sz * 0.92)),
      raster(COAL_SVG, Math.round(sz * 0.86)),
      raster(BASKET_BACK_SVG, Math.round(S.bw * d), Math.round(S.bh * d)),
      raster(BASKET_FRONT_SVG, Math.round(S.bw * d), Math.round(S.bh * d)),
      raster(goodSvg, Math.round(sz * 0.6)),
    ]);
    Object.assign(sprites, { good, bonus, coal, back, front, mini, glow: glowSprite(Math.round(sz * 2), 'rgba(255,226,122,0.75)') });
  }

  function drawBackground() {
    const g = bgC.getContext('2d');
    const { W, H, dpr } = S;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const st = getComputedStyle(stage);
    const v = (n, f) => st.getPropertyValue(n).trim() || f;
    const sky = g.createLinearGradient(0, 0, 0, S.groundY);
    sky.addColorStop(0, v('--g-sky-1', '#1b2a4a'));
    sky.addColorStop(0.5, v('--g-sky-2', '#34507f'));
    sky.addColorStop(0.85, v('--g-sky-3', '#8a7aa0'));
    sky.addColorStop(1, v('--g-sky-4', '#e9b08a'));
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    const rnd = rng(11 + day);
    g.fillStyle = v('--g-star', '#fff');
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = 0.3 + rnd() * 0.6;
      g.beginPath();
      g.arc(rnd() * W, rnd() * rnd() * S.groundY * 0.85, 0.5 + rnd() * 1.2, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    // moon
    const mx = W * 0.8, my = S.hudH + 46;
    const mg = g.createRadialGradient(mx, my, 0, mx, my, 70);
    mg.addColorStop(0, 'rgba(255,244,214,0.3)');
    mg.addColorStop(1, 'rgba(255,244,214,0)');
    g.fillStyle = mg;
    g.fillRect(mx - 70, my - 70, 140, 140);
    // crescent: cut on a small offscreen canvas, then composite
    const mc = document.createElement('canvas');
    mc.width = mc.height = Math.ceil(40 * dpr);
    const m = mc.getContext('2d');
    m.scale(dpr, dpr);
    m.fillStyle = v('--g-moon', '#fff4d6');
    m.beginPath(); m.arc(20, 20, 18, 0, Math.PI * 2); m.fill();
    m.globalCompositeOperation = 'destination-out';
    m.beginPath(); m.arc(28, 14, 16, 0, Math.PI * 2); m.fill();
    g.drawImage(mc, mx - 20, my - 20, 40, 40);
    // far hills + little trees
    const gy = S.groundY;
    g.fillStyle = v('--g-hill-far', '#c9d6ea');
    g.beginPath();
    g.moveTo(0, gy - 46);
    g.bezierCurveTo(W * 0.2, gy - 78, W * 0.42, gy - 50, W * 0.58, gy - 44);
    g.bezierCurveTo(W * 0.76, gy - 38, W * 0.88, gy - 72, W, gy - 58);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    g.fillStyle = v('--g-far-tree', '#5d7395');
    const tree = (x, y, s) => { g.beginPath(); g.moveTo(x, y - s * 2.6); g.lineTo(x + s, y); g.lineTo(x - s, y); g.closePath(); g.fill(); };
    tree(W * 0.12, gy - 60, 8); tree(W * 0.17, gy - 56, 6); tree(W * 0.84, gy - 58, 9); tree(W * 0.9, gy - 60, 6); tree(W * 0.5, gy - 46, 5);
    // ground snow
    g.fillStyle = v('--g-snow', '#f4f7fb');
    g.beginPath();
    g.moveTo(0, gy - 8);
    g.bezierCurveTo(W * 0.3, gy - 22, W * 0.62, gy + 4, W, gy - 14);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    g.fillStyle = v('--g-snow-shade', '#d5e0ee');
    g.globalAlpha = 0.6;
    g.beginPath();
    g.moveTo(0, gy + 30);
    g.bezierCurveTo(W * 0.35, gy + 18, W * 0.7, gy + 40, W, gy + 26);
    g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    g.globalAlpha = 1;
  }

  function initFlakes() {
    const rnd = rng(5);
    S.flakes = [];
    const n = Math.round(S.W / 9);
    for (let i = 0; i < n; i++) {
      S.flakes.push({ x: rnd() * S.W, y: rnd() * S.H, r: 0.8 + rnd() * 2, v: 14 + rnd() * 26, ph: rnd() * 6.28, o: 0.35 + rnd() * 0.5 });
    }
  }

  // ---- input: the basket follows the finger horizontally
  let activePointer = null;
  function pointerX(e) {
    const r = stage.getBoundingClientRect();
    return e.clientX - r.left;
  }
  function onDown(e) {
    if (e.target.closest('button, .g-sheet, .g-reveal')) return;
    if (!S.running || S.paused) return;
    activePointer = e.pointerId;
    try { stage.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    S.basket.tx = pointerX(e);
    firstTouch();
    e.preventDefault();
  }
  function onMove(e) {
    if (activePointer !== null && e.pointerId !== activePointer) return;
    if (e.pointerType !== 'mouse' && activePointer === null) return;
    if (!S.running || S.paused) return;
    const nx = pointerX(e);
    if (e.pointerType !== 'mouse' || Math.abs(nx - S.basket.x) > 30) firstTouch();
    S.basket.tx = nx;
  }
  function onUp(e) {
    if (e.pointerId === activePointer) activePointer = null;
  }
  function firstTouch() {
    if (S.touched) return;
    S.touched = true;
    finger.classList.add('is-gone');
  }
  const keys = new Set();
  function onKey(e) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      if (e.type === 'keydown') keys.add(e.key); else keys.delete(e.key);
      e.preventDefault();
      firstTouch();
    } else if (e.type === 'keydown' && (e.key === 'Escape' || e.key === 'p')) {
      if (S.running && !S.won) setPaused(!S.paused);
    }
  }
  function onVis() {
    if (document.visibilityState === 'hidden' && S.running && !S.won) setPaused(true);
  }
  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(relayout, 120);
  }
  function relayout() {
    if (destroyed) return;
    const oox = S.ox, opw = S.pw;
    measure();
    const k = S.pw / (opw || S.pw);
    const map = (x) => S.ox + (x - oox) * k;
    for (const it of S.items) { it.x = map(it.x); it.x0 = map(it.x0); }
    S.basket.x = map(S.basket.x); S.basket.tx = map(S.basket.tx);
    drawBackground();
    initFlakes();
    // measure() cleared the canvas: redraw right away if no frame loop is running (paused)
    if (!raf) draw();
    loadSprites().then(() => { if (!destroyed && !raf) draw(); });
  }

  // ---- UI helpers
  function setScore(n, delta) {
    S.score = Math.max(0, n);
    scoreEl.textContent = String(Math.min(S.score, TARGET));
    pips.forEach((p, i) => p.classList.toggle('is-on', i < S.score));
    if (delta > 0) {
      const p = pips[Math.min(S.score, TARGET) - 1];
      if (p) { p.classList.remove('is-pop'); void p.offsetWidth; p.classList.add('is-pop'); }
    }
  }
  function say(text, kind = '') {
    banner.textContent = text;
    banner.className = `g-banner is-on ${kind}`;
    clearTimeout(bannerTimer);
    bannerTimer = later(() => { banner.className = 'g-banner'; }, 1200);
  }
  function updateSoundBtn() {
    const on = store.setting('sound', true);
    soundBtn.textContent = on ? '🔊 Ton: an' : '🔇 Ton: aus';
    soundBtn.setAttribute('aria-pressed', String(on));
  }

  function setPaused(p) {
    if (S.won || destroyed) return;
    S.paused = p;
    sheet.hidden = !p;
    stage.classList.toggle('is-paused', p);
    if (p) {
      cancelAnimationFrame(raf);
      raf = 0;
      updateSoundBtn();
      const n = Math.min(S.score, TARGET);
      sheet.querySelector('.g-sheet-txt').innerHTML = n > 0
        ? `Du hast schon <b>${n}</b> von ${TARGET}. Kein Stress – hier tickt keine Uhr.`
        : 'Kein Stress – hier tickt keine Uhr. Weiter geht’s, wann du willst.';
      activePointer = null;
      keys.clear();
    } else {
      sfx.unlock();
      armHistory();
      last = performance.now();
      if (!raf && S.running) raf = requestAnimationFrame(frame);
    }
  }

  // ---- Android back gesture: pause (sheet with "Aufhören") instead of silently dropping the round
  const hid = `g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
  let histArmed = false;
  function armHistory() {
    if (histArmed || destroyed) return;
    try {
      const st = history.state;
      // "Nochmal spielen" hands over the previous round's entry (no async history.back race)
      if (st && st.game) history.replaceState({ game: hid }, '');
      else history.pushState({ game: hid }, '');
      histArmed = true;
    } catch (_) { /* ignore */ }
  }
  function onPopState(e) {
    if (destroyed) return;
    if (e.state && e.state.game === hid) { histArmed = true; return; }
    if (!histArmed) return;
    histArmed = false;
    if (!S.won) { setPaused(true); return; }
    // on the reveal: back = its main button
    const main = !reveal.hidden && reveal.querySelector('[data-rev="hang"], [data-rev="done"]');
    if (main && onFinish) onFinish(main.dataset.rev);
  }

  function onStageClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'pause') setPaused(true);
    else if (act === 'resume') setPaused(false);
    else if (act === 'sound') {
      store.setSetting('sound', !store.setting('sound', true));
      updateSoundBtn();
      if (store.setting('sound', true)) sfx.unlock();
    } else if (act === 'quit') onQuit && onQuit();
  }

  // ---- spawning
  function spawn() {
    const t = S.t;
    let coalP = P.coal;
    let bonusP = P.bonus;
    if (t > 45) coalP *= 0.5;
    if (t > 60) coalP = 0;
    if (S.spawned < 3) { coalP = 0; bonusP = 0; }
    if (S.coalRun >= 2) coalP = 0;
    if (S.score >= TARGET - 1) coalP *= 0.6;
    const r = Math.random();
    const kind = r < coalP ? 'coal' : r < coalP + bonusP ? 'bonus' : 'good';
    const lo = S.ox + S.size * 0.6;
    const hi = S.ox + S.pw - S.size * 0.6;
    let x;
    if (t > 80 && kind !== 'coal') {
      x = clamp(S.basket.x + (Math.random() - 0.5) * S.bw * 0.8, lo, hi);
    } else if (kind === 'coal' && S.lastGoodX !== null) {
      // keep coal away from the latest good item so it is always avoidable
      let tries = 0;
      do { x = lo + Math.random() * (hi - lo); tries++; } while (Math.abs(x - S.lastGoodX) < S.bw * 0.95 && tries < 12);
    } else {
      x = lo + Math.random() * (hi - lo);
    }
    addItem(kind, x);
    if (kind === 'good' && P.twist === 'double' && Math.random() < 0.38) {
      const off = S.bw * 0.62 * (x > S.ox + S.pw / 2 ? -1 : 1);
      addItem('good', clamp(x + off, lo, hi), -S.size * 0.2);
    }
    S.spawned++;
    S.coalRun = kind === 'coal' ? S.coalRun + 1 : 0;
    if (kind !== 'coal') S.lastGoodX = x;
  }

  function addItem(kind, x, dy = 0) {
    const fallDist = S.mouthY - S.spawnY;
    let fall = P.fall * (0.9 + Math.random() * 0.22);
    if (S.t > 80) fall *= 1.25;
    if (kind === 'coal') fall *= 0.95;
    const r = kind === 'good' ? S.size / 2 : kind === 'bonus' ? S.size * 0.46 : S.size * 0.43;
    S.items.push({
      kind, x, x0: x, y: S.spawnY + dy, py: S.spawnY + dy, vy: fallDist / fall, r,
      rot: (Math.random() - 0.5) * 0.5, vr: (Math.random() - 0.5) * (kind === 'bonus' ? 2.4 : 1.2),
      ph: Math.random() * Math.PI * 2, wob: P.twist === 'wobble' ? S.pw * (0.05 + Math.random() * 0.05) : 0,
      age: 0, dead: false, fade: 1,
    });
  }

  // ---- effects
  function burst(x, y, n, colors, speed = 220, kind = 'spark') {
    for (let i = 0; i < n && S.parts.length < 260; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.75);
      S.parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.35, life: 0, max: 0.5 + Math.random() * 0.5,
        c: colors[(Math.random() * colors.length) | 0], s: kind === 'confetti' ? 3 + Math.random() * 4 : 1.5 + Math.random() * 2.5,
        kind, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12,
      });
    }
  }
  function floater(text, x, y, color, big = false) {
    S.floats.push({ text, x, y, life: 0, max: 0.9, color, big });
  }
  function shake() {
    if (reducedMotion()) return;
    play.classList.remove('is-shake');
    void play.offsetWidth;
    play.classList.add('is-shake');
  }

  function caught(it) {
    const b = S.basket;
    b.squash = 1;
    if (it.kind === 'coal') {
      const before = S.score;
      setScore(S.score - 1, -1);
      S.streak = 0;
      b.flash = 1;
      floater(before > 0 ? '−1' : '0', it.x, S.mouthY - 20, '#ffb3b3');
      burst(it.x, S.mouthY, 14, ['#3a3a44', '#55555f', '#777784'], 120, 'smoke');
      shake();
      sfx.coal();
      vibrate(45);
      say(['Igitt, Kohle! 😤', 'Pfui, Kohle!', 'Uff – Kohle! 🙈'][(Math.random() * 3) | 0], 'is-bad');
      return;
    }
    const pts = it.kind === 'bonus' ? 2 : 1;
    const before = S.score;
    setScore(S.score + pts, pts);
    S.streak++;
    S.pileAnim = 1;
    if (it.kind === 'bonus') {
      floater('+2', it.x, S.mouthY - 22, '#ffe27a', true);
      burst(it.x, S.mouthY, 26, ['#ffe27a', '#fff6c8', '#ffd04a'], 260);
      sfx.bonus();
      vibrate([10, 30, 10]);
    } else {
      floater('+1', it.x, S.mouthY - 22, '#ffffff');
      burst(it.x, S.mouthY, 14, ['#ffffff', '#ffe27a', CONFETTI[0]], 190);
      sfx.catch(S.streak - 1);
      vibrate(8);
    }
    if (S.score >= TARGET) return;
    const crossed = (k) => before < k && S.score >= k;
    if (crossed(6)) say('Halbzeit! 💪');
    else if (crossed(9)) say('Knackig! 🍑');
    else if (S.score === TARGET - 1) say('Nur noch einer!');
    else if (crossed(3)) say('Läuft! 🙌');
    else if (S.streak === 5) say('Fünf am Stück! 🔥');
  }

  function win() {
    if (S.won || destroyed) return;
    S.won = true;
    S.score = Math.max(S.score, TARGET);
    setScore(S.score, 0);
    for (const it of S.items) it.dead = true;
    burst(S.basket.x, S.mouthY - 10, 120, CONFETTI, 520, 'confetti');
    say('Geschafft! 🎉', 'is-win');
    sfx.win();
    vibrate([20, 40, 20, 40, 60]);
    const info = onWin ? onWin(S.score) : {};
    later(() => showReveal(info || {}), reducedMotion() ? 500 : 1500);
  }

  // ---- update/draw
  function update(dt) {
    S.t += dt;
    const b = S.basket;
    // keyboard
    if (keys.has('ArrowLeft')) b.tx -= 620 * dt;
    if (keys.has('ArrowRight')) b.tx += 620 * dt;
    const minX = S.ox + S.bw * 0.4, maxX = S.ox + S.pw - S.bw * 0.4;
    b.tx = clamp(b.tx, minX, maxX);
    const k = P.stiff;
    const c = 2 * Math.sqrt(k) * P.zeta;
    // integrate in small steps for stability
    const steps = Math.ceil(dt / 0.008);
    const h1 = dt / steps;
    for (let i = 0; i < steps; i++) {
      const ax = k * (b.tx - b.x) - c * b.vx;
      b.vx += ax * h1;
      b.x += b.vx * h1;
    }
    b.x = clamp(b.x, minX - 10, maxX + 10);
    b.squash = Math.max(0, b.squash - dt * 5);
    b.flash = Math.max(0, b.flash - dt * 2.2);
    S.pileAnim = Math.max(0, S.pileAnim - dt * 4);

    if (P.twist === 'wind') S.wind = Math.sin(S.t * 0.45) * 0.6 + Math.sin(S.t * 1.3 + 1) * 0.25;

    if (!S.won) {
      if (pendingWin) { pendingWin = false; win(); }
      S.nextSpawn -= dt;
      if (S.nextSpawn <= 0) {
        spawn();
        let iv = P.interval * (0.78 + Math.random() * 0.44);
        if (S.t > 60) iv *= 0.85;
        S.nextSpawn = iv;
      }
    }

    const mlo = S.ox + S.size * 0.5;
    const mhi = S.ox + S.pw - S.size * 0.5;
    for (const it of S.items) {
      it.age += dt;
      if (it.dead) { it.fade -= dt * 4; continue; }
      it.py = it.y;
      it.y += it.vy * dt;
      it.rot += it.vr * dt;
      if (P.twist === 'wind') it.x0 = clamp(it.x0 + S.wind * S.pw * 0.09 * dt, mlo, mhi);
      it.x = it.wob ? clamp(it.x0 + Math.sin(it.age * 2.6 + it.ph) * it.wob, mlo, mhi) : it.x0;
      // catch test: crossing the basket mouth line
      const reach = S.bw * 0.5 + it.r * 0.25;
      if (it.py < S.mouthY && it.y >= S.mouthY && Math.abs(it.x - b.x) < reach) {
        it.dead = true;
        it.fade = 0;
        caught(it);
        if (S.score >= TARGET && !S.won) win();
        continue;
      }
      if (it.y > S.groundY + 4 && it.y - it.vy * dt <= S.groundY + 4) {
        // plop into the snow
        burst(it.x, S.groundY + 6, 6, ['#ffffff', '#e6eef8'], 70, 'snow');
      }
      if (it.y > S.groundY + 10) { it.dead = true; it.fade = 0.6; it.sink = true; }
    }
    S.items = S.items.filter((it) => it.fade > 0);

    for (const p of S.parts) {
      p.life += dt;
      p.vy += (p.kind === 'smoke' ? -60 : p.kind === 'confetti' ? 420 : 520) * dt;
      if (p.kind === 'confetti') { p.vx *= 1 - dt * 1.6; p.vy *= 1 - dt * 1.2; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    S.parts = S.parts.filter((p) => p.life < p.max * (p.kind === 'confetti' ? 2.6 : 1));
    for (const f of S.floats) { f.life += dt; f.y -= 46 * dt; }
    S.floats = S.floats.filter((f) => f.life < f.max);

    for (const f of S.flakes) {
      f.y += f.v * dt;
      f.x += (Math.sin(S.t * 0.8 + f.ph) * 8 + S.wind * 120) * dt;
      if (f.y > S.H + 4) { f.y = -4; f.x = Math.random() * S.W; }
      if (f.x < -6) f.x = S.W + 4; else if (f.x > S.W + 6) f.x = -4;
    }
  }

  function drawSprite(img, x, y, w, hgt, rot = 0, alpha = 1) {
    if (!img) return;
    fg.save();
    fg.globalAlpha = alpha;
    fg.translate(x, y);
    if (rot) fg.rotate(rot);
    fg.drawImage(img, -w / 2, -hgt / 2, w, hgt);
    fg.restore();
  }

  function draw() {
    const { W, H, dpr } = S;
    fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    fg.clearRect(0, 0, W, H);
    // ambient snow
    fg.fillStyle = '#ffffff';
    for (const f of S.flakes) {
      fg.globalAlpha = f.o;
      fg.beginPath();
      fg.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      fg.fill();
    }
    fg.globalAlpha = 1;

    // basket (back, pile, front)
    const b = S.basket;
    const sq = b.squash;
    const sx = 1 + 0.1 * sq * Math.sin(sq * Math.PI);
    const sy = 1 - 0.12 * sq * Math.sin(sq * Math.PI);
    const tilt = clamp(b.vx * 0.00035, -0.14, 0.14);
    fg.save();
    fg.translate(b.x, S.basketTop + S.bh);
    fg.rotate(tilt);
    fg.scale(sx, sy);
    // soft shadow
    fg.fillStyle = 'rgba(10,20,40,0.18)';
    fg.beginPath();
    fg.ellipse(0, -2, S.bw * 0.46, 6, 0, 0, Math.PI * 2);
    fg.fill();
    if (sprites.back) fg.drawImage(sprites.back, -S.bw / 2, -S.bh, S.bw, S.bh);
    const n = Math.min(S.score, PILE.length);
    const ms = S.size * 0.6;
    for (let i = 0; i < n; i++) {
      const [px, py] = PILE[i];
      const pop = i === n - 1 ? 1 + S.pileAnim * 0.35 : 1;
      const s = ms * pop;
      if (sprites.mini) {
        fg.save();
        fg.translate(px * S.bw, -S.bh * 0.7 + py * S.bw);
        fg.rotate((i % 3 - 1) * 0.18);
        fg.drawImage(sprites.mini, -s / 2, -s / 2, s, s);
        fg.restore();
      }
    }
    if (sprites.front) fg.drawImage(sprites.front, -S.bw / 2, -S.bh, S.bw, S.bh);
    if (b.flash > 0) {
      fg.globalAlpha = b.flash * 0.55;
      fg.fillStyle = '#20202a';
      fg.beginPath();
      fg.ellipse(0, -S.bh * 0.45, S.bw * 0.5, S.bh * 0.42, 0, 0, Math.PI * 2);
      fg.fill();
      fg.globalAlpha = 1;
    }
    fg.restore();

    // items
    for (const it of S.items) {
      const a = Math.max(0, Math.min(1, it.fade));
      const y = it.sink ? Math.min(it.y, S.groundY + 14) : it.y;
      if (it.kind === 'bonus') {
        const gs = it.r * 4.2 * (1 + Math.sin(it.age * 6) * 0.08);
        drawSprite(sprites.glow, it.x, y, gs, gs, 0, a * 0.9);
        drawSprite(sprites.bonus, it.x, y, it.r * 2, it.r * 2, it.rot, a);
      } else if (it.kind === 'coal') {
        drawSprite(sprites.coal, it.x, y, it.r * 2, it.r * 2, it.rot, a);
      } else {
        drawSprite(sprites.good, it.x, y, it.r * 2, it.r * 2, it.rot * 0.6, a);
      }
    }

    // particles
    for (const p of S.parts) {
      const life = p.life / (p.max * (p.kind === 'confetti' ? 2.6 : 1));
      fg.globalAlpha = Math.max(0, 1 - life);
      fg.fillStyle = p.c;
      if (p.kind === 'confetti') {
        fg.save();
        fg.translate(p.x, p.y);
        fg.rotate(p.rot);
        fg.fillRect(-p.s / 2, -p.s * 0.3, p.s, p.s * 0.6);
        fg.restore();
      } else if (p.kind === 'smoke') {
        fg.beginPath();
        fg.arc(p.x, p.y, p.s * (2 + life * 4), 0, Math.PI * 2);
        fg.fill();
      } else {
        fg.beginPath();
        fg.arc(p.x, p.y, p.s * (1 - life * 0.5), 0, Math.PI * 2);
        fg.fill();
      }
    }
    fg.globalAlpha = 1;

    // floaters
    fg.textAlign = 'center';
    fg.textBaseline = 'middle';
    for (const f of S.floats) {
      const u = f.life / f.max;
      const sc = u < 0.15 ? 0.6 + (u / 0.15) * 0.5 : 1.1 - (u - 0.15) * 0.12;
      fg.globalAlpha = u > 0.6 ? 1 - (u - 0.6) / 0.4 : 1;
      fg.font = `800 ${Math.round((f.big ? 30 : 24) * sc)}px Fraunces, Georgia, serif`;
      fg.lineWidth = 4;
      fg.strokeStyle = 'rgba(20,24,40,0.55)';
      fg.strokeText(f.text, f.x, f.y);
      fg.fillStyle = f.color;
      fg.fillText(f.text, f.x, f.y);
    }
    fg.globalAlpha = 1;
  }

  function frame(now) {
    if (destroyed) return;
    raf = requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (!(dt > 0)) return;
    if (dt > 0.05) dt = 0.05;
    update(dt);
    draw();
  }

  // ---- reveal
  function showReveal({ first = true, best = S.score, record = false } = {}) {
    if (destroyed) return;
    const o = ORNAMENTS[day - 1];
    const sparks = Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg;--d:${(i % 3) * 0.25}s"></i>`).join('');
    reveal.innerHTML = `<div class="g-reveal-inner">
<p class="g-reveal-kicker">${first ? 'Gewonnen! 🎉' : 'Nochmal geschafft! 🎉'}</p>
<div class="g-reveal-orn"><div class="g-rays"></div><div class="g-reveal-sparks">${sparks}</div><div class="g-reveal-svg">${ornamentSVG(day)}</div></div>
<p class="g-reveal-day">Tag ${day} · Anhänger ${day} von 24</p>
<h2 class="g-reveal-name">${o.name}</h2>
<p class="g-reveal-line">${o.line}</p>
<p class="g-reveal-score">${S.score} Punkte${record ? ' · <b>Neuer Rekord! 🏆</b>' : (!first ? ` · Rekord: ${best}` : '')}</p>
<div class="g-reveal-actions">${first
    ? '<button type="button" class="g-btn g-btn--primary g-btn--big" data-rev="hang">Aufhängen 🎄</button>'
    : '<button type="button" class="g-btn g-btn--primary g-btn--big" data-rev="again">Nochmal spielen</button><button type="button" class="g-btn g-btn--ghost-light" data-rev="done">Fertig</button>'}
</div></div>`;
    reveal.hidden = false;
    stage.classList.add('is-reveal');
    later(() => { cancelAnimationFrame(raf); raf = 0; }, 900);
  }
  function onRevealClick(e) {
    const b = e.target.closest('[data-rev]');
    if (!b) return;
    onFinish && onFinish(b.dataset.rev);
  }

  // ---- lifecycle
  stage.addEventListener('pointerdown', onDown);
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerup', onUp);
  stage.addEventListener('pointercancel', onUp);
  stage.addEventListener('click', onStageClick);
  reveal.addEventListener('click', onRevealClick);
  stage.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('resize', onResize);
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('popstate', onPopState);
  armHistory();

  measure();
  S.basket.x = S.basket.tx = S.W / 2;
  drawBackground();
  initFlakes();
  document.documentElement.classList.add('g-noscroll');
  requestAnimationFrame(() => stage.classList.add('is-in'));

  let ready = false;
  loadSprites().then(() => {
    if (destroyed) return;
    ready = true;
    S.running = true;
    last = performance.now();
    if (!S.paused) raf = requestAnimationFrame(frame); // paused during loading: setPaused(false) starts it
    else draw();
    const tw = P.twist ? TWISTS[P.twist] : null;
    say(tw ? `${tw.icon} ${tw.name}!` : 'Los geht’s!');
  });

  return {
    win() {
      if (!ready) { pendingWin = true; return; }
      if (!S.won) win();
    },
    state() {
      return {
        W: S.W, H: S.H, t: S.t, score: S.score, won: S.won, paused: S.paused, running: S.running,
        basket: { x: S.basket.x, tx: S.basket.tx, w: S.bw, mouthY: S.mouthY },
        items: S.items.filter((i) => !i.dead).map((i) => ({ kind: i.kind, x: i.x, y: i.y, vy: i.vy, r: i.r })),
        twist: P.twist,
      };
    },
    pause: () => setPaused(true),
    // keepHistory: the next round takes over our history entry ("Nochmal spielen")
    destroy({ keepHistory = false } = {}) {
      if (destroyed) return;
      destroyed = true;
      window.removeEventListener('popstate', onPopState);
      if (histArmed && !keepHistory && history.state && history.state.game === hid) {
        try { history.back(); } catch (_) { /* ignore */ }
      }
      histArmed = false;
      cancelAnimationFrame(raf);
      raf = 0;
      clearTimeout(resizeTimer);
      for (const id of timers) clearTimeout(id);
      timers.clear();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      document.documentElement.classList.remove('g-noscroll');
      sfx.close();
      stage.remove();
    },
  };
}

/* ================================================================== mountDailyGame */
export function mountDailyGame(container, { day, onDone } = {}) {
  day = clamp(Math.round(Number(day) || 1), 1, 24);
  const o = ORNAMENTS[day - 1];
  const root = h('section', 'g-daily');
  container.append(root);
  let destroyed = false;
  let round = null;
  let scene = null;
  let doneCalled = false;

  const done = () => {
    if (doneCalled) return;
    doneCalled = true;
    try { if (onDone) onDone(); } catch (e) { console.error(e); }
  };

  function clearView() {
    if (scene) { scene.destroy(); scene = null; }
    root.replaceChildren();
  }

  function legend() {
    return `<ul class="g-legend" aria-label="So zählt’s">
<li><span class="g-legend-ico">${ornamentSVG(day)}</span><b>+1</b></li>
<li><span class="g-legend-ico g-legend-ico--bonus">${day === 24 ? BONUS_HEART_SVG : BONUS_STAR_SVG}</span><b>+2</b></li>
<li><span class="g-legend-ico">${COAL_SVG}</span><b>−1</b></li></ul>`;
  }

  function intro() {
    clearView();
    const earned = store.hasOrnament(day);
    const tw = SCHEDULE[day] ? TWISTS[SCHEDULE[day]] : null;
    const card = h('div', 'g-card g-intro');
    if (!earned) {
      card.innerHTML = `<p class="g-eyebrow">Tag ${day} · Dein Geschenk</p>
<div class="g-gift">${GIFT_SVG}</div>
<h2 class="g-title">Fang ${TARGET} ${o.catch}<span>für deinen heutigen Anhänger!</span></h2>
${legend()}
${tw ? `<p class="g-twist"><span class="g-twist-ico" aria-hidden="true">${tw.icon}</span><span><b>Heute: ${tw.name}.</b> ${tw.desc}</span></p>` : ''}
<p class="g-how">Zieh den Korb mit dem Daumen hin und her. Keine Zeit, keine Leben – nur Spaß.</p>
<button type="button" class="g-btn g-btn--primary g-btn--big g-btn--block" data-act="start">Los geht’s!</button>`;
    } else {
      const placed = Boolean(store.getPlacement(day));
      const best = store.getBest(day);
      card.classList.add('g-intro--earned');
      card.innerHTML = `<p class="g-eyebrow">Tag ${day} · Dein Anhänger</p>
<div class="g-earned-orn">${ornamentSVG(day)}</div>
<h2 class="g-title">${o.name}</h2>
<p class="g-line">${o.line}</p>
${best ? `<p class="g-best">Dein Rekord: <b>${best}</b> Punkte 🏆</p>` : ''}
<div class="g-actions">${placed
    ? `<button type="button" class="g-btn g-btn--primary g-btn--big g-btn--block" data-act="start">Nochmal spielen</button>
<div class="g-actions-row"><button type="button" class="g-btn g-btn--soft" data-act="place">${day === 24 ? 'Stern ansehen ⭐' : 'Neu aufhängen'}</button>
<button type="button" class="g-btn g-btn--soft" data-act="tree">Zum Baum 🎄</button></div>`
    : `<button type="button" class="g-btn g-btn--primary g-btn--big g-btn--block" data-act="place">Jetzt aufhängen 🎄</button>
<button type="button" class="g-btn g-btn--soft g-btn--block" data-act="start">Nochmal spielen</button>`}</div>`;
    }
    root.append(card);
  }

  function startRound(instantWin = false) {
    if (round) round.destroy();
    const first = !store.hasOrnament(day);
    round = createRound({
      day,
      replay: !first,
      instantWin,
      onWin(score) {
        const prevBest = store.getBest(day);
        store.setBest(day, score);
        if (first) store.earnOrnament(day);
        return { first, best: Math.max(prevBest, score), record: !first && score > prevBest };
      },
      onFinish(act) {
        const r = round;
        round = null;
        if (r) r.destroy({ keepHistory: act === 'again' && !destroyed });
        if (destroyed) return;
        if (act === 'hang') place(true);
        else if (act === 'again') startRound();
        else { intro(); done(); }
      },
      onQuit() {
        const r = round;
        round = null;
        if (r) r.destroy();
        if (!destroyed) intro();
      },
    });
  }

  function place(fresh = false) {
    clearView();
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (_) { /* ignore */ }
    const isStar = day === 24;
    const wrap = h('div', 'g-place');
    const head = h('div', 'g-place-head', isStar
      ? `<p class="g-eyebrow">Tag 24 · Der krönende Abschluss</p><h2 class="g-title">Ab nach ganz oben ⭐</h2><p class="g-sub">Dein Stern gehört natürlich auf die Spitze.</p>`
      : `<p class="g-eyebrow">Tag ${day} · ${o.name}</p><h2 class="g-title">${fresh ? 'Ab an den Baum!' : 'Neuer Platz gefällig?'}</h2><p class="g-sub">Zieh deinen Anhänger an die schönste Stelle – dann tipp auf „Hier aufhängen“.</p>`);
    scene = createScene({ placingDay: day });
    const bar = h('div', 'g-sticky', `<button type="button" class="g-btn g-btn--primary g-btn--big g-btn--block" data-act="hang">${isStar ? 'Auf die Spitze setzen ⭐' : 'Hier aufhängen ✓'}</button>`);
    wrap.append(head, scene.el, bar);
    root.append(wrap);
    bar.querySelector('button').addEventListener('click', () => {
      if (!scene) return;
      const p = isStar ? null : scene.pending();
      store.setPlacement(day, isStar ? { x: 0.5, y: 0 } : toNorm(p || STAR_AT));
      scene.lock();
      scene.celebrate(day);
      vibrate([12, 40, 12]);
      const all = store.earnedOrnaments().length >= 24;
      // no door opens after the 24th: then only missed ones can still come
      const more = all ? '' : (day === 24 || todayDay() >= 24)
        ? 'Die fehlenden Anhänger kannst du jederzeit nachholen.' : 'Morgen kommt der nächste dazu.';
      // the name in quotes reads right for every name ("Tom, die Eidechse", "Gans", …)
      head.innerHTML = `<p class="g-eyebrow">Tag ${day} · ${o.name}</p><h2 class="g-title">Hängt! ✨</h2><p class="g-sub">${isStar ? `„${o.name}“ strahlt jetzt auf der Spitze deines Baums.` : `Dein Anhänger „${o.name}“ schmückt jetzt deinen Baum.`} ${more}</p>`;
      if (all) head.after(finaleBanner());
      bar.className = 'g-done-actions';
      bar.innerHTML = `<button type="button" class="g-btn g-btn--primary g-btn--big g-btn--block" data-nav="#/baum">Zum Baum 🎄</button>
<button type="button" class="g-btn g-btn--soft g-btn--block" data-nav="#/">Zurück zum Kalender</button>`;
      done();
    }, { once: true });
  }

  function onClick(e) {
    const nav = e.target.closest('[data-nav]');
    if (nav) { location.hash = nav.dataset.nav; return; }
    const b = e.target.closest('[data-act]');
    if (!b || b.closest('.g-sticky')) return;
    const act = b.dataset.act;
    if (act === 'start') startRound();
    else if (act === 'place') place(false);
    else if (act === 'tree') location.hash = '#/baum';
  }
  root.addEventListener('click', onClick);

  const devApi = {
    win() {
      if (destroyed) return;
      if (round) round.win();
      else startRound(true);
    },
    state() { return round ? round.state() : null; },
  };
  if (isDev()) window.__game = devApi;

  intro();

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (round) { round.destroy(); round = null; }
      clearView();
      root.removeEventListener('click', onClick);
      root.remove();
      if (window.__game === devApi) delete window.__game;
    },
  };
}
