// Ornament set C (days 5, 6, 11, 15, 17, 18, 21, 22) — comic-sticker style, see kit.js for the rules.
import { INK, W_OUT, W_IN, C, R, LOOP, sticker, hi, eye, googly, cheek, smile, santaHat, holly } from './kit.js';

// ---------------------------------------------------------------- local helpers
const P = (x, y) => `${R(x)} ${R(y)}`;
const OUT = `stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round" stroke-linecap="round"`;
const IN = `stroke="${INK}" stroke-width="${W_IN}" stroke-linejoin="round" stroke-linecap="round"`;

// Polygon with rounded corners (r = number or per-vertex array).
function roundPoly(pts, r) {
  const n = pts.length;
  let d = '';
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const ri = Array.isArray(r) ? r[i] : r;
    const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(ri, da / 2), rb = Math.min(ri, db / 2);
    const p1 = [p[0] + ((a[0] - p[0]) * ra) / da, p[1] + ((a[1] - p[1]) * ra) / da];
    const p2 = [p[0] + ((b[0] - p[0]) * rb) / db, p[1] + ((b[1] - p[1]) * rb) / db];
    d += `${i ? 'L' : 'M'}${P(...p1)}Q${P(...p)} ${P(...p2)}`;
  }
  return `${d}Z`;
}

// Thick round-capped strokes merged into one outlined silhouette ("noodles").
// parts: [[pathD, width]]. With a shade colour, the base layer is narrowed + nudged up-left so a
// shade crescent shows on the lower/right edge.
function noodles(parts, fill, shade) {
  const s = (d, w, col) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${R(w)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const ink = parts.map(([d, w]) => s(d, w + 2 * W_OUT, INK)).join('');
  if (!shade) return ink + parts.map(([d, w]) => s(d, w, fill)).join('');
  return ink + parts.map(([d, w]) => s(d, w, shade)).join('')
    + `<g transform="translate(-1 -1)">${parts.map(([d, w]) => s(d, w - 3, fill)).join('')}</g>`;
}

// Zigzag (piped icing) centred at (x, y), length len, n peaks, rotated by rot.
function zig(x, y, len, n, amp, rot, col = C.white, w = 1.9) {
  let d = `M${P(-len / 2, 0)}`;
  for (let i = 1; i <= 2 * n; i++) d += `L${P(-len / 2 + (len * i) / (2 * n), i === 2 * n ? 0 : (i % 2 ? -amp : amp))}`;
  return `<path d="${d}" transform="translate(${x} ${y}) rotate(${rot})" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

// Rounded five-armed star: tip arcs of radius w at distance Rt, valleys pulled to rv.
function starPath(cx, cy, Rt, w, rv, rot = -90, n = 5) {
  const rad = (a) => (a * Math.PI) / 180;
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = rad(rot + (i * 360) / n);
    const c = [cx + (Rt - w) * Math.cos(a), cy + (Rt - w) * Math.sin(a)];
    const pp = [-Math.sin(a), Math.cos(a)];
    const pin = [c[0] - w * pp[0], c[1] - w * pp[1]];
    const pout = [c[0] + w * pp[0], c[1] + w * pp[1]];
    const av = rad(rot + ((i + 0.5) * 360) / n);
    const a2 = rad(rot + ((i + 1) * 360) / n);
    const c2 = [cx + (Rt - w) * Math.cos(a2), cy + (Rt - w) * Math.sin(a2)];
    const pin2 = [c2[0] + w * Math.sin(a2), c2[1] - w * Math.cos(a2)];
    d += `${i ? 'L' : 'M'}${P(...pin)}A${w} ${w} 0 0 1 ${P(...pout)}Q${P(cx + rv * Math.cos(av), cy + rv * Math.sin(av))} ${P(...pin2)}`;
  }
  return `${d}Z`;
}

// Fairy-light bulb hanging from the wire at (x, y), tilted by rot.
const bulb = (x, y, col, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})">
<rect x="-1.5" y="-.6" width="3" height="2.4" rx=".6" fill="#5b5f66" stroke="${INK}" stroke-width="1"/>
<path d="M0 1.6 C-2.6 2 -2.8 6.6 0 7.4 C2.8 6.6 2.6 2 0 1.6Z" fill="${col}" stroke="${INK}" stroke-width="1.1"/>
<ellipse cx="-.8" cy="3.8" rx=".6" ry="1.1" fill="#fff" opacity=".85"/>
</g>`;

// Candy cane as a noodle (stripes via dash array).
function cane(d, w = 5.6) {
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 2 * W_OUT - 0.6}" stroke-linecap="round"/>
<path d="${d}" fill="none" stroke="${C.white}" stroke-width="${w}" stroke-linecap="round"/>
<path d="${d}" fill="none" stroke="${C.red}" stroke-width="${w}" stroke-dasharray="2.6 2.6" stroke-linecap="butt"/>`;
}

// ---------------------------------------------------------------- ornaments
export const SET_C = {
  // ------------------------------------------------------------ 5 · gingerbread man (double-biceps + sumo squat)
  5: {
    name: 'Lebkuchenmann',
    catch: 'Lebkuchenmänner',
    line: 'Sumo-Kniebeuge, Bizeps zeigen – und dabei immer schön knusprig bleiben!',
    draw: () => {
      const G = '#cf8a4c', GD = '#a3622f';
      const parts = [
        ['M50 31h.01', 28],
        ['M50 47V61', 25],
        ['M43 50L30 50L25 37.5', 12.5],
        ['M57 50L70 50L75 37.5', 12.5],
        ['M33.5 47h.01', 10.5],
        ['M66.5 47h.01', 10.5],
        ['M45 63L34 73L32 85', 13],
        ['M55 63L66 73L68 85', 13],
      ];
      const band = 'M34 26 Q50 18 66 26';
      return {
        defs: `<clipPath id="$gh"><circle cx="50" cy="31" r="14"/></clipPath>`,
        body: `${LOOP(50, 14)}${sticker(`
${noodles(parts, G, GD)}
${zig(26.4, 41, 10.5, 3, 1.3, -22)}${zig(73.6, 41, 10.5, 3, 1.3, 22)}
${zig(32.7, 80.6, 11, 3, 1.3, 9.5)}${zig(67.3, 80.6, 11, 3, 1.3, -9.5)}
<g clip-path="url(#$gh)">
<path d="${band}" fill="none" stroke="${INK}" stroke-width="8.6"/>
<path d="${band}" fill="none" stroke="${C.red}" stroke-width="5.6"/>
<path d="${band}" fill="none" stroke="${C.white}" stroke-width="1.4" stroke-dasharray="2 2.4"/>
</g>
<path d="M63.5 22.5 C67 18 71 18 72 20 C70 22.5 67 23.5 63.5 22.5Z" fill="${C.red}" ${IN}/>
<path d="M63.5 23.5 C67 24 70 26.5 70 29.5 C67.5 29 65 27 63.5 23.5Z" fill="${C.red}" ${IN}/>
${eye(44.6, 30, 2.5)}${eye(55.4, 30, 2.5)}
${cheek(40.2, 35, 2.6)}${cheek(59.8, 35, 2.6)}
${smile(50, 34.4, 7, 2)}
<path d="M50 46.5 L44.6 43.6 L44.6 49.4Z M50 46.5 L55.4 43.6 L55.4 49.4Z" fill="${C.red}" ${IN}/>
<circle cx="50" cy="46.5" r="1.7" fill="${C.redD}" stroke="${INK}" stroke-width="1.2"/>
<circle cx="50" cy="54" r="2.7" fill="${C.green}" stroke="${INK}" stroke-width="1.4"/>
<circle cx="50" cy="62" r="2.7" fill="${C.red}" stroke="${INK}" stroke-width="1.4"/>
<circle cx="49.2" cy="53.1" r=".8" fill="#fff"/><circle cx="49.2" cy="61.1" r=".8" fill="#fff"/>
${hi(43, 23, 3.4, 1.6, -35)}
`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 6 · Nikolaus boot with candy cane
  6: {
    name: 'Nikolausstiefel',
    catch: 'Nikolausstiefel',
    line: 'Nikolaus war da! Frisch geputzt und randvoll – weil du so fleißig warst.',
    draw: () => {
      const boot = 'M46 40 L74 40 L76 75 C77 84 72 90 64 90 L32 90 C22 90 18 84 20 78 C22 72 30 70 38 70 C44 70 47 66 47 60Z';
      // fluffy cuff: rounded band with scalloped edges
      let cuff = 'M42 33';
      for (let i = 1; i <= 5; i++) cuff += `Q${R(42 + 7.2 * i - 3.6)} ${i % 2 ? 28.6 : 29.6} ${R(42 + 7.2 * i)} 33`;
      cuff += 'Q82 38 78 43';
      for (let i = 5; i >= 1; i--) cuff += `Q${R(42 + 7.2 * i - 3.6)} ${i % 2 ? 47.6 : 46.6} ${R(42 + 7.2 * (i - 1))} 43`;
      cuff += 'Q38 38 42 33Z';
      return {
        defs: '',
        body: `${LOOP(44, 30.5)}${sticker(`
${cane('M66 40 V22 C66 15 75 14 76 21')}
<g transform="rotate(-8 54 34)"><rect x="47.5" y="27" width="12" height="12" rx="1.4" fill="${C.gold}" ${IN}/><path d="M53.5 27v12" stroke="${C.red}" stroke-width="2.6"/><path d="M53.5 27 C50 22.5 47 24.5 49 27Z M53.5 27 C57 22.5 60 24.5 58 27Z" fill="${C.red}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/></g>
<path d="${boot}" fill="${C.red}" ${OUT}/>
<path d="M72 46 L73.6 76 C74 83 70 87.6 63 87.6 L52 87.6 C60 85 66 80 67 72 L68 46Z" fill="${C.redD}" opacity=".75"/>
<path d="M20 78 C22 72 30 70 34 70.4 C33 76 33 84 35 90 L32 90 C22 90 18 84 20 78Z" fill="${C.white}" ${IN}/>
<path d="M76 75 C77 84 72 90 64 90 L60 90 C61 84 64 78 75.6 72Z" fill="${C.white}" ${IN}/>
<path d="${boot}" fill="none" ${OUT}/>
<path d="M36.5 72 C35.6 77.5 35.6 83.5 37.2 88.4 M61.8 87.8 C63 83 66 79.6 72.6 76" fill="none" stroke="${C.white}" stroke-width="1.3" stroke-dasharray="1.6 1.8" stroke-linecap="round"/>
<path d="M60 55 l1.4 2.9 3.2 .5 -2.3 2.2 .5 3.2 -2.8 -1.5 -2.8 1.5 .5 -3.2 -2.3 -2.2 3.2 -.5Z" fill="${C.gold}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
${hi(52, 50, 4, 1.7, -70)}
<path d="${cuff}" fill="${C.white}" ${OUT}/>
<path d="M44 43.6 Q60 41.4 76 43.6" fill="none" stroke="${C.snowShade}" stroke-width="2.4" stroke-linecap="round"/>
${holly(73, 37.4, 0.56, 12)}
`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 11 · snowman
  11: {
    name: 'Schneemann',
    catch: 'Schneemänner',
    line: 'Wandsitzen kann er stundenlang – aber mit so viel Stil wie du? Niemals!',
    draw: () => {
      const ball = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.snowShade}" ${OUT}/>
<circle cx="${cx - 1.6}" cy="${cy - 1.8}" r="${r - 2.8}" fill="${C.white}"/>`;
      return {
        defs: '',
        body: `${LOOP(50, 15)}${sticker(`
<path d="M33 68 L17 57 M23.5 61.5 L20.5 54.6 M67 67 L82 54 M76.4 58.8 L80.6 62.6" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
<path d="M33 68 L17 57 M23.5 61.5 L20.5 54.6 M67 67 L82 54 M76.4 58.8 L80.6 62.6" fill="none" stroke="${C.brown}" stroke-width="2.6" stroke-linecap="round"/>
${ball(50, 73, 21)}
${ball(50, 39.5, 14)}
<circle cx="50" cy="69" r="2.2" fill="${INK}"/><circle cx="50" cy="79" r="2.2" fill="${INK}"/>
<path d="M36.5 50.5 C44 55 56 55 63.5 50.5 L64.5 56.5 C56 61 44 61 35.5 56.5Z" fill="${C.red}" ${OUT}/>
<path d="M56 56 L57.5 71 C57.6 72.4 58.6 73 60 72.6 L64.6 71 C66 70.5 66.4 69.6 66 68.4 L62 55Z" fill="${C.red}" ${OUT}/>
<path d="M57.4 61.6 L63.6 59.8 M58.2 66.4 L65 64.4" fill="none" stroke="${C.white}" stroke-width="2"/>
<path d="M58.6 72.8 v2.6 M61.4 72.2 v2.6 M64.2 71.2 v2.6" fill="none" ${IN}/>
<path d="M43 54.4 v4 M50 55.6 v4" fill="none" stroke="${C.white}" stroke-width="2"/>
${eye(45, 37.5, 2.3)}${eye(55, 37.5, 2.3)}
<path d="M50 39.6 L61.4 42 L50 44Z" fill="${C.orange}" stroke="${INK}" stroke-width="${W_IN}" stroke-linejoin="round"/>
${[[43.6, 46.8], [46.6, 48.3], [50, 48.8], [53.4, 48.3]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.05" fill="${INK}"/>`).join('')}
${cheek(40.8, 44.4, 2.4)}${cheek(59.2, 44.6, 2.4)}
<g transform="rotate(-10 50 26)">
<rect x="38" y="24" width="24" height="4.2" rx="2.1" fill="#3b3433" ${OUT}/>
<path d="M42 25 L43 15 L57 15 L58 25Z" fill="#3b3433" ${OUT}/>
<path d="M42.5 21 L57.5 21 L57.8 24.5 L42.2 24.5Z" fill="${C.red}"/>
${holly(54.5, 21.6, 0.5)}
<path d="M45 17.6 v4" stroke="#6b6261" stroke-width="1.6" stroke-linecap="round"/>
</g>
${hi(40, 64, 4, 1.8, -40)}${hi(43, 32, 3, 1.4, -40)}
`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 15 · friendly shark with Santa hat
  15: {
    name: 'Hai',
    catch: 'Haie',
    line: 'Der netteste Hai im ganzen Ozean – beißt nur in Lebkuchen.',
    draw: () => {
      const S = '#6f9cc6', SD = '#4f7ba6';
      const body = 'M9 60 C9 47 27 40 47 40 C61 40 73 47 81 56 C73 64 61 70 46 70 C26 70 9 69 9 60Z';
      return {
        defs: `<clipPath id="$sb"><path d="${body}"/></clipPath>`,
        body: `${LOOP(54, 24)}${sticker(`
<path d="M75 52 C81 46 85 40 91 34.5 C92 43 90 50.5 86 56.5 C89 61 91 66 91 71.5 C86 68 80 64 75 61Z" fill="${S}" ${OUT}/>
<path d="M86 56.5 C89 61 91 66 91 71.5 C88 69.5 86 67.5 84 66Z" fill="${SD}"/>
<path d="M37 42 C43 36 48 30 55 23.5 C53.5 30.5 54.5 36.5 60 41.5Z" fill="${S}" ${OUT}/>
<path d="${body}" fill="${S}"/>
<g clip-path="url(#$sb)">
<path d="M5 59 C18 55 36 58 52 60.5 C64 62 74 59 84 55 L84 80 L5 80Z" fill="${C.white}" stroke="${INK}" stroke-width="${W_IN}"/>
<path d="M5 66 C20 70 50 70 84 62 L84 80 L5 80Z" fill="${C.snowShade}"/>
<path d="M54 40 C68 42 76 48 84 56 L84 40Z" fill="${SD}"/>
</g>
<path d="${body}" fill="none" ${OUT}/>
<path d="M35 66 C37 74 42 78.5 49 80 C47.5 74 46 70.5 46.5 66.5Z" fill="${S}" ${OUT}/>
<path d="M38 49 C36.5 52 36.5 55 38 58 M42 48.5 C40.5 51.5 40.5 54.5 42 57.5 M46 48.5 C44.5 51.5 44.5 54.5 46 57.5" fill="none" ${IN}/>
<path d="M13.5 62 Q22 68.5 31 61.5" fill="none" ${IN}/>
<path d="M20.6 65.2 Q21.7 67.9 22.8 65.5Z M25.4 65.4 Q26.5 67.9 27.6 65.1Z" fill="#fff" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/>
${eye(24, 52.5, 3.3)}
${cheek(28.5, 60, 2.6)}
${hi(36, 45, 4, 1.6, -15)}
${santaHat(27, 43.5, 0.7, -26)}
`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 17 · armadillo (holly on the shell)
  17: {
    name: 'Gürteltier',
    catch: 'Gürteltiere',
    line: 'Das Gürteltier rollt sich zur Kugel – du rollst nur noch die Matte ein. Feierabend!',
    draw: () => {
      const SH = '#c6a283', SHD = '#987456', SHL = '#ddc0a2', SK = '#f4c9b2', SKD = '#d99d86';
      const shell = 'M27 70 C25 49 39 31 57.5 31 C76 31 86 48 84 68 C84 70.5 82.5 71.5 80 71.5 L30 71.5 C28 71.5 27 71 27 70Z';
      // movable bands in the middle, scale mosaic on the front and rear shields
      const bandX = [45, 50.6, 56.2, 61.8, 67.4];
      const bands = bandX.map((x) => {
        const top = 31 + 0.012 * (x - 57.5) ** 2 + 0.3;
        return `M${x} ${R(top)} C${x - 1.4} ${R(top + 10)} ${x - 1.4} ${R(top + (71 - top) * 0.7)} ${x - 0.4} 71.5`;
      }).join('');
      const scales = [[34, 52], [38.6, 46], [33, 60.4], [38, 55.4], [41.6, 49.2], [37.4, 64], [41.6, 59], [74, 44.6], [78.4, 52], [73.2, 54], [78.6, 60.6], [73.6, 63]]
        .map(([x, y]) => `M${x - 2} ${y} Q${x} ${y + 2.6} ${x + 2} ${y}`).join('');
      // scalloped armour skirt
      let skirt = 'M29 70';
      for (let x = 29; x < 82; x += 5.3) skirt += ` Q${R(x + 2.65)} 76 ${R(x + 5.3)} 70`;
      const leg = (x, col, dy = 0) => `<g transform="translate(${x} ${dy})"><path d="M0 66 L0 78 C0 80.6 1.6 81.6 4 81.6 L6.4 81.6 C8.6 81.6 9.6 80.4 9.4 78.4 L9 66Z" fill="${col}" ${OUT}/>
<path d="M-.6 81.6 l-1.4 1.4 M2.2 82 l-1 1.6 M5 82 l-.6 1.7" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/></g>`;
      return {
        defs: `<clipPath id="$sh"><path d="${shell}"/></clipPath>`,
        body: `${LOOP(57.5, 25.4)}${sticker(`
${leg(45, SKD, -3.4)}${leg(73, SKD, -3.4)}
<path d="M80.4 60 C87 62 91.6 69 92 79 C88 75 83.4 72 78 71Z" fill="${SH}" ${OUT}/>
<path d="M83.6 64.2 L81.8 70.4 M87.4 68.4 L85.8 73.2" fill="none" ${IN}/>
${leg(35.6, SK, -1.4)}${leg(63.6, SK, -1.4)}
<path d="${skirt} L82 68 L29 68Z" fill="${SHD}" ${OUT}/>
<path d="${shell}" fill="${SH}"/>
<g clip-path="url(#$sh)">
<path d="M50.6 30 L56.2 30 L57 72 L51 72Z M61.8 30 L67.4 30 L68.4 72 L62.4 72Z" fill="${SHL}" opacity=".7"/>
<path d="M76 38 C83 47 85 60 83 72 L72 72 C77 61 78 49 76 38Z" fill="${SHD}" opacity=".55"/>
</g>
<path d="${shell}" fill="none" ${OUT}/>
<path d="${bands}" fill="none" ${IN}/>
<path d="${scales}" fill="none" stroke="${SHD}" stroke-width="1.5" stroke-linecap="round"/>
<path d="M28.8 68.6 C35 66.8 76 66.8 82.6 68.6" fill="none" ${IN}/>
${hi(43, 39.6, 4.4, 1.8, -34)}
<path d="M33.2 52.4 C28.4 45.4 27.8 38.6 30.4 34.4 C34.6 37.6 36 45.4 36.6 52.4Z" fill="${SKD}" ${OUT}/>
<path d="M38.6 51.4 C30.4 48.6 21.6 52 17 57.6 L10.2 65.2 C9 66.8 10 69.4 12.2 69.6 L22 70.8 C29 71.4 35.6 70.4 39.4 66.6Z" fill="${SK}" ${OUT}/>
<path d="M13.6 68.4 L22 69.2 C29 69.8 34 68.8 37.8 65.6 L38.6 67.6 C35.2 70.2 29 70.9 22 70.4 L12.8 69.5Z" fill="${SKD}"/>
<path d="M37.6 51.4 C31.6 49.6 25.6 51.6 21.6 55.6 C25.6 56.6 30.6 56 35 54.2Z" fill="${SH}" ${IN}/>
<path d="M27 52.6 L28 55.4 M31.6 51.4 L32.2 54.8" stroke="${SHD}" stroke-width="1.3" stroke-linecap="round"/>
<path d="M37.6 53 C36.8 44.4 38.8 38 43 35 C45.6 39.2 43.8 46.6 40.6 53.4Z" fill="${SK}" ${OUT}/>
<path d="M39.8 49.4 C40 44.6 41 41.6 42.4 39.8" fill="none" stroke="${C.pink}" stroke-width="1.9" stroke-linecap="round"/>
<circle cx="11" cy="67.2" r="2" fill="${INK}"/>
${eye(25.6, 59.4, 3)}
${cheek(27.4, 65.2, 2.5)}
<path d="M15.2 68.6 Q18.8 71 22.2 69" fill="none" ${IN}/>
${holly(57.5, 31.4, 0.84, 0)}
`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 18 · moose with fairy lights in his palmate antlers
  18: {
    name: 'Elch',
    catch: 'Elche',
    line: 'Hat sich beim Schmücken leicht verheddert – strahlt aber trotzdem über beide Schaufeln.',
    draw: () => {
      const F = '#97592f', FD = '#6c3b1c', M = '#c48a5a', MD = '#a06a3f', A = '#ecd09a', AD = '#c99f5e';
      const antler = roundPoly([
        [46, 41], [45, 35], [40, 33], [39.4, 21], [35.4, 25.4], [32.4, 15], [28, 22], [23, 14.4], [19.4, 21.6],
        [13.4, 17.6], [13.4, 25.4], [8, 27.4], [11.4, 32], [8.4, 37.4], [16, 40], [30, 41], [38, 41], [46, 45],
      ], [2, 2, 3, 2.8, 1.4, 2.8, 1.4, 2.8, 1.4, 2.8, 1.4, 2.8, 1.2, 2.8, 4, 4, 3, 2]);
      const both = (s) => `${s}<g transform="translate(100 0) scale(-1 1)">${s}</g>`;
      const ear = `<path d="M40 43 C33 37.5 24 37.5 18.5 41.5 C22.5 46.5 32 48.5 40 48Z" fill="${F}" ${OUT}/><path d="M35.5 44.2 C31 42 26 41.8 23 42.6" fill="none" stroke="${C.pink}" stroke-width="2.2" stroke-linecap="round"/>`;
      return {
        defs: `<clipPath id="$ac"><path d="${antler}"/></clipPath>`,
        body: `${LOOP(50, 30)}${sticker(`
${both(`<path d="${antler}" fill="${AD}"/><g clip-path="url(#$ac)"><path d="${antler}" transform="translate(-2.2 -2.6)" fill="${A}"/></g><path d="${antler}" fill="none" ${OUT}/>`)}
<path d="M46.5 82 C45.5 87 46.5 91.5 50 95.5 C53.5 91.5 54.5 87 53.5 82Z" fill="${FD}" ${OUT}/>
${both(ear)}
<path d="M38.5 37 C38.5 30.5 61.5 30.5 61.5 37 L62 58 C62 61 60 63 57 63 L43 63 C40 63 38 61 38 58Z" fill="${F}" ${OUT}/>
<path d="M57 35 C60 37 61 46 61 58 C60 59 58.5 59.5 57.5 59.5 C58 50 58.5 41 57 35Z" fill="${FD}" opacity=".7"/>
<path d="M45 33.6 L46.6 27.4 L49.6 31.4 L52.2 26.6 L54.6 33.4" fill="${F}" ${IN}/>
<path d="M36 60 C29.5 62 28.5 74 32.5 80.5 C37 86.5 63 86.5 67.5 80.5 C71.5 74 70.5 62 64 60 C58 57 42 57 36 60Z" fill="${M}" ${OUT}/>
<path d="M64.5 64 C69 70 68.6 79 63 82.6 C58 85 50 85.2 44 84.6 C54 82.6 62 78 64.5 64Z" fill="${MD}"/>
<ellipse cx="42.2" cy="69.5" rx="2.7" ry="3.8" transform="rotate(18 42.2 69.5)" fill="${INK}"/>
<ellipse cx="57.8" cy="69.5" rx="2.7" ry="3.8" transform="rotate(-18 57.8 69.5)" fill="${INK}"/>
<path d="M40 76.5 Q50 87 60 76.5 Q50 79.5 40 76.5Z" fill="${INK}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
<ellipse cx="51.5" cy="80.6" rx="3.6" ry="1.9" fill="${C.pink}"/>
${cheek(35.5, 73, 2.6)}${cheek(64.5, 73, 2.6)}
${googly(44.2, 46.5, 4.6, 0.22, -0.18)}${googly(55.8, 46.5, 4.6, -0.12, 0.26)}
${hi(35, 63.5, 3, 1.4, -50)}${hi(17, 29, 3, 1.3, -30)}
<path d="M8.5 29.5 C12 37 20 37 24 31 C27 26.5 31 36 37 35 C43 34 45 38.8 50 37.6 C55 36.4 57 34 63 35 C69 36 73 26.5 76 31 C80 37 88 37 91.5 29.5" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>
${bulb(15.5, 35.2, C.red, 8)}${bulb(30.5, 33.2, C.gold, -4)}${bulb(69.5, 33.2, C.blue, 4)}${bulb(84.5, 35.2, C.green, -8)}
`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 21 · starfish with knitted scarf
  21: {
    name: 'Seestern',
    catch: 'Seesterne',
    line: 'Ein Stern vom Meeresgrund für die längste Nacht – ab morgen wird’s wieder heller!',
    draw: () => {
      const S = '#ff8a72', SD = '#e2604f', DOT = '#ffd4c6';
      const cx = 50, cy = 55;
      const star = starPath(cx, cy, 41, 7, 17);
      const starIn = starPath(cx - 1.2, cy - 1.4, 37.5, 5.4, 15.5);
      // dots along each arm
      const dots = [];
      for (let i = 0; i < 5; i++) {
        const a = ((-90 + i * 72) * Math.PI) / 180;
        [[22, 2], [29, 1.6], [34.5, 1.2]].forEach(([d, r], k) => {
          const off = (k % 2 ? 1 : -1) * 2.2;
          dots.push(`<circle cx="${R(cx + d * Math.cos(a) - off * Math.sin(a))}" cy="${R(cy + d * Math.sin(a) + off * Math.cos(a))}" r="${r}" fill="${DOT}"/>`);
        });
      }
      return {
        defs: '',
        body: `${LOOP(50, 14)}${sticker(`
<path d="${star}" fill="${SD}" ${OUT}/>
<path d="${starIn}" fill="${S}"/>
${dots.join('')}
${eye(44.5, 48, 2.8)}${eye(55.5, 48, 2.8)}
${cheek(39.5, 53.5, 2.7)}${cheek(60.5, 53.5, 2.7)}
${smile(50, 52.6, 6.4, 2.2)}
<path d="M60 63 L65 77.5 C65.4 78.8 64.8 79.6 63.6 80 L59.6 81.2 C58.4 81.6 57.6 81 57.4 79.8 L55.6 64.6Z" fill="${C.green}" ${OUT}/>
<path d="M57 70.6 L62.4 69 M57.8 75.4 L63.8 73.6" stroke="${C.white}" stroke-width="2.2"/>
<path d="M58.4 81.4 v2.6 M61 80.6 v2.6 M63.6 79.8 v2.6" fill="none" ${IN}/>
<path d="M35 58.5 C43 62.5 57 62.5 65 58.5 L66 64.6 C57 69 43 69 34 64.6Z" fill="${C.green}" ${OUT}/>
<path d="M41.5 61.6 v5 M48 62.6 v5 M54.5 62.4 v5" stroke="${C.white}" stroke-width="2.2"/>
<path d="M37.5 61.3 l1.2 1.3 1.2 -1.3 M44.3 62.6 l1.2 1.3 1.2 -1.3 M50.8 63 l1.2 1.3 1.2 -1.3 M57.6 62.4 l1.2 1.3 1.2 -1.3" fill="none" stroke="${C.greenD}" stroke-width=".9" stroke-linecap="round" stroke-linejoin="round"/>
<ellipse cx="60.6" cy="64.6" rx="3.6" ry="3.4" fill="${C.green}" ${IN}/>
${hi(46, 27, 3.6, 1.6, -70)}
`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 22 · gingerbread heart "Knackpo"
  22: {
    name: 'Lebkuchenherz',
    catch: 'Lebkuchenherzen',
    line: 'Wie vom Weihnachtsmarkt, nur ehrlicher: Was draufsteht, stimmt auch.',
    draw: () => {
      const H = '#a8622f', HD = '#7f4220';
      const heart = 'M50 31 C45 20 30 15 20 20 C8 26 7 44 16 56 C25 68 40 80 50 92 C60 80 75 68 84 56 C93 44 92 26 80 20 C70 15 55 20 50 31Z';
      // monoline icing letters (baseline 0, x-height 7)
      const L = [
        ['M0 -11V0M6 -11L.6 -4.2M2.4 -6L6.4 0', 8.4],
        ['M0 -7V0M0 -4.2C.6 -7.6 5.4 -7.8 5.4 -4V0', 7.6],
        ['M5.4 -4.8C5 -7.8 0 -7.8 0 -3.4C0 .6 5 .6 5.4 -3M5.4 -7V-.4', 7.8],
        ['M5.2 -6C3.6 -8 0 -7.2 0 -3.5C0 .2 3.6 .8 5.2 -1', 7.2],
        ['M0 -11V0M4.8 -7L.6 -3M2.2 -4.4L5.2 0', 7.4],
        ['M0 -7V4M0 -4.6C1 -7.8 5.6 -7.6 5.6 -3.5C5.6 .4 1 .8 0 -1.8', 8],
        ['M2.8 -7C-.8 -7 -.8 0 2.8 0C6.4 0 6.4 -7 2.8 -7Z', 5.6],
      ];
      const total = L.reduce((s, [, a]) => s + a, 0) - L[L.length - 1][1] + 5.6;
      const sc = 1.1;
      let x = 0;
      const word = L.map(([d, adv]) => { const g = `<path d="${d}" transform="translate(${R(x)} 0)"/>`; x += adv; return g; }).join('');
      const tx = R(50 - (total * sc) / 2);
      const txt = (col, w, dx = 0, dy = 0) => `<g transform="translate(${R(tx + dx)} ${57 + dy}) scale(${sc})" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${word}</g>`;
      const flower = (fx, fy, col) => `<g transform="translate(${fx} ${fy})">
${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-2.8" rx="2" ry="2.6" transform="rotate(${a})" fill="${col}" stroke="${INK}" stroke-width=".9"/>`).join('')}
<circle r="1.7" fill="${C.gold}" stroke="${INK}" stroke-width=".9"/></g>`;
      const leaf = (lx, ly, rot) => `<path d="M0 0 C2 -2.4 5.6 -2.4 7 0 C5.6 2.4 2 2.4 0 0Z" transform="translate(${lx} ${ly}) rotate(${rot})" fill="${C.green}" stroke="${INK}" stroke-width=".9"/>`;
      return {
        defs: '',
        body: `${LOOP(50, 22)}${sticker(`
<path d="${heart}" fill="${H}" ${OUT}/>
<path d="M84 30 C89 40 88 50 81 58 C74 67 62 78 50 90 C56 80 70 66 77 56 C83 47 85 38 84 30Z" fill="${HD}" opacity=".75"/>
<path d="${heart}" transform="translate(50 55) scale(.84) translate(-50 -55)" fill="none" stroke="${C.white}" stroke-width="3.3" stroke-dasharray="0 4.3" stroke-linecap="round"/>
<path d="${heart}" transform="translate(50 55) scale(.73) translate(-50 -55)" fill="none" stroke="${C.pink}" stroke-width="1.6" stroke-linecap="round"/>
${txt(HD, 2.5, 0.5, 0.8)}${txt(C.white, 2.3)}
${leaf(25, 36, -150)}${leaf(29, 39, 70)}${flower(30, 34, C.pink)}
${leaf(75, 36, -30)}${leaf(71, 39, 110)}${flower(70, 34, C.white)}
<path d="M50 77.5 C47 74.5 44.6 73 44.6 70.8 C44.6 68.6 47.6 67.8 50 70.2 C52.4 67.8 55.4 68.6 55.4 70.8 C55.4 73 53 74.5 50 77.5Z" fill="${C.red}" stroke="${INK}" stroke-width="1.1" stroke-linejoin="round"/>
${hi(22, 27, 4.2, 1.8, -40)}
<path d="M50 28 C46 22 38 21 37.6 25.4 C37.2 30 45 30.4 50 28Z M50 28 C54 22 62 21 62.4 25.4 C62.8 30 55 30.4 50 28Z" fill="${C.red}" ${IN}/>
<path d="M49 29 L45 37 L47.6 36.4 L48.6 38.6 L50 29Z M51 29 L55 37 L52.4 36.4 L51.4 38.6 L50 29Z" fill="${C.red}" ${IN}/>
<circle cx="50" cy="28" r="2.4" fill="${C.redD}" stroke="${INK}" stroke-width="1.4"/>
`)}`,
      };
    },
  },
};
