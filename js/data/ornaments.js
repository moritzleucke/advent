// The 24 tree ornaments — comic-sticker icons, one per advent day.
// Artwork lives in ./orn/set-a.js, set-b.js, set-c.js (keyed by day); the shared style kit is ./orn/kit.js.
// Public API (used by app.js and game.js):
//   ornamentSVG(day, { loop = true }) -> SVG markup string with unique ids (loop:false hides the hanging loop, e.g. tree topper)
//   ORNAMENTS[day - 1] -> { day, name, catch, line, svg }
// A set file that fails to load, a missing day or a draw() that throws never takes the tree or the
// game down: that day falls back to a plain golden bauble (and an error in the console).
import { assemble, sticker, hi, LOOP, INK, W_OUT, C } from './orn/kit.js';

const SETS = await Promise.allSettled([
  import('./orn/set-a.js').then((m) => m.SET_A),
  import('./orn/set-b.js').then((m) => m.SET_B),
  import('./orn/set-c.js').then((m) => m.SET_C),
]);
const BY_DAY = {};
for (const r of SETS) {
  if (r.status === 'fulfilled' && r.value) Object.assign(BY_DAY, r.value);
  else console.error('[ornaments] ornament set failed to load', r.reason);
}

const FALLBACK = {
  name: 'Goldkugel',
  catch: 'Goldkugeln',
  line: 'Eine glänzende Goldkugel für deinen Baum. ✨',
  draw: () => ({
    body: `${LOOP(50, 24)}${sticker(`
<circle cx="50" cy="58" r="28" fill="${C.gold}" stroke="${INK}" stroke-width="${W_OUT}"/>
<path d="M23 60 Q50 70 77 60" fill="none" stroke="${C.goldD}" stroke-width="3" stroke-linecap="round"/>
${hi(39, 44, 6.4, 3.2, -42)}
<rect x="42" y="24" width="16" height="9" rx="2.4" fill="${C.gold}" stroke="${INK}" stroke-width="${W_OUT}"/>`)}`,
  }),
};
// last resort if even the kit cannot draw
const PLAIN = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="orn" aria-hidden="true" focusable="false"><circle cx="50" cy="58" r="28" fill="#f5c443" stroke="#2b1d16" stroke-width="3"/><circle cx="50" cy="6" r="3.3" fill="none" stroke="#2b1d16" stroke-width="2.4"/><path d="M50 9v15" stroke="#2b1d16" stroke-width="2.2"/></svg>';

export function ornamentSVG(day, opts = {}) {
  const d = Number(day);
  const cls = `orn-${d}`;
  const loop = opts.loop !== false;
  const def = BY_DAY[d];
  if (def && typeof def.draw === 'function') {
    try { return assemble(def, { loop, cls }); } catch (e) { console.error(`[ornaments] day ${d} failed to draw`, e); }
  } else {
    console.error(`[ornaments] day ${d} is missing`);
  }
  try { return assemble(FALLBACK, { loop, cls }); } catch (_) { return PLAIN; }
}

export const ORNAMENTS = Array.from({ length: 24 }, (_, i) => {
  const day = i + 1;
  const def = BY_DAY[day] || {};
  return {
    day,
    name: def.name || FALLBACK.name,
    catch: def.catch || FALLBACK.catch,
    line: def.line || FALLBACK.line,
    get svg() { return ornamentSVG(day); },
  };
});
