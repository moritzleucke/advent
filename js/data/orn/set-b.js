// Ornament set B (days 2, 7, 10, 13, 14, 16, 19, 24): Rote Kugel, Katamaran, Goldglöckchen, Polnische Flagge,
// Schneeflocke, Zuckerstange, Campervan, Goldener Seestern (tree topper).
// Drawn with the shared comic-sticker kit — see kit.js for the style rules.
import { INK, W_OUT, W_IN, C, R, LOOP, sticker, hi, eye, cheek, smile, holly } from './kit.js';

// ---------------------------------------------------------------- small shared pieces

const BULBS = [C.red, C.gold, C.blue, C.green, C.pink];

// fairy-light bulb (i picks the colour)
const bulb = (x, y, i, r = 1.9) =>
  `<circle cx="${R(x)}" cy="${R(y)}" r="${r}" fill="${BULBS[i % BULBS.length]}" stroke="${INK}" stroke-width="1.1"/>` +
  `<circle cx="${R(x - r * 0.32)}" cy="${R(y - r * 0.34)}" r="${R(r * 0.32)}" fill="#fff" opacity=".9"/>`;

// 4-point comic sparkle
const spark = (x, y, r, fill = C.gold) => {
  const k = r * 0.26;
  return `<path d="M${x} ${R(y - r)}Q${R(x + k)} ${R(y - k)} ${R(x + r)} ${y}Q${R(x + k)} ${R(y + k)} ${x} ${R(y + r)}Q${R(x - k)} ${R(y + k)} ${R(x - r)} ${y}Q${R(x - k)} ${R(y - k)} ${x} ${R(y - r)}Z" fill="${fill}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`;
};

// ribbon bow centred on its knot at (x, y); ≈ 28*s wide
const bow = (x, y, s = 1, col = C.red, colD = C.redD, rot = 0) => {
  const w = R(2.2 / s);
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round">
<path d="M-1.5 1 L-7 13 L-3.6 11.6 L-1.8 14.6 L2 2Z" fill="${colD}"/>
<path d="M1.5 1 L7 12.6 L3.6 11.4 L1.8 14.2 L-2 2Z" fill="${colD}"/>
<path d="M-1 0 C-5 -8.5 -14 -9 -14 -1.5 C-14 4.5 -6 4 -1 0Z" fill="${col}"/>
<path d="M1 0 C5 -8.5 14 -9 14 -1.5 C14 4.5 6 4 1 0Z" fill="${col}"/>
<path d="M-4 -1.6 C-7 -4 -10 -4.2 -11.2 -1.4 M4 -1.6 C7 -4 10 -4.2 11.2 -1.4" fill="none" stroke="${colD}" stroke-width="${R(1.5 / s)}" stroke-linecap="round"/>
<rect x="-3.4" y="-3.8" width="6.8" height="7.4" rx="2.6" fill="${col}"/>
</g>`;
};

// full circle as a path (for even-odd crescents)
const ring = (x, y, r) => `M${R(x - r)} ${y} a${r} ${r} 0 1 0 ${R(2 * r)} 0 a${r} ${r} 0 1 0 ${R(-2 * r)} 0Z`;

const pts = (arr) => arr.map(([x, y]) => `${R(x)} ${R(y)}`).join(' L');

// ---------------------------------------------------------------- the set

export const SET_B = {
  // ------------------------------------------------------------ 2 · Rote Kugel
  2: {
    name: 'Rote Kugel',
    catch: 'Kugeln',
    line: 'Rund, glänzend, knallrot – wie deine Wangen nach dem Workout. Ein echter Klassiker!',
    draw: () => {
      const cx = 50, cy = 60, r = 29;
      const flake = (x, y, s) => {
        let d = '';
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI) / 3 + Math.PI / 2;
          const dx = Math.cos(a) * s, dy = Math.sin(a) * s;
          d += `M${R(x - dx)} ${R(y - dy)}L${R(x + dx)} ${R(y + dy)}`;
        }
        return `<path d="${d}" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".92"/>`;
      };
      return {
        defs: `<clipPath id="$c"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>`,
        body: `${LOOP(50, 21)}${sticker(`
<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.red}"/>
<g clip-path="url(#$c)">
<path d="M18 56 Q50 66 82 56 L82 66 Q50 76 18 66Z" fill="${C.gold}" stroke="${INK}" stroke-width="${W_IN}"/>
${[26, 34, 42, 50, 58, 66, 74].map((x) => `<circle cx="${x}" cy="${R(61.6 + 4.6 * (1 - ((x - 50) / 32) ** 2))}" r="1.6" fill="${C.redD}"/>`).join('')}
${flake(57, 40.5, 3.5)}${flake(70, 50, 2.4)}${flake(33.5, 79, 3)}${flake(51, 82.5, 3.8)}${flake(67.5, 77, 2.5)}
<path d="${ring(cx, cy, r)} ${ring(cx - 3.8, cy - 4, r - 0.4)}" fill="${INK}" fill-rule="evenodd" opacity=".28"/>
</g>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="${W_OUT}"/>
${hi(37.5, 44.5, 6.4, 3.2, -42)}<circle cx="31.6" cy="53" r="1.7" fill="#fff" opacity=".85"/>
<path d="M46.4 25 C46.4 20 53.6 20 53.6 25" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
<rect x="41" y="24" width="18" height="10" rx="2.6" fill="${C.gold}" stroke="${INK}" stroke-width="${W_OUT}"/>
<path d="M53.5 25.6 V32.4" stroke="${C.goldD}" stroke-width="2.6" stroke-linecap="round"/>
<path d="M46 26.4 V31.6 M50 26.4 V31.6" stroke="${C.goldD}" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>
<path d="M43.6 26.6 V30" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 7 · Katamaran
  7: {
    name: 'Katamaran',
    catch: 'Katamarane',
    line: 'Leinen los! Zwei Rümpfe, null Wackeln – so stabil stehst du inzwischen auch.',
    draw: () => {
      // Front view so both hulls read instantly: two pointed bows standing in the sea, a bridge deck,
      // mast with mainsail + jib (together a little tree shape), a gold star on the masthead and a
      // fairy-light garland swinging between the hulls.
      const mx = 50, mTop = 18, deck = 52, HX = [25, 75], hw = 10.2, keel = deck + 29;
      const hull = (cx) => `M${cx - hw} ${deck + 4} L${cx + hw} ${deck + 4} C${cx + hw} ${deck + 12} ${cx + 4.6} ${keel - 9} ${cx} ${keel} C${cx - 4.6} ${keel - 9} ${cx - hw} ${deck + 12} ${cx - hw} ${deck + 4}Z`;
      const main = `M${mx + 2.4} ${mTop + 2} L${mx + 2.4} ${deck - 1.6} L85 ${deck - 1.6} Q78 ${mTop + 16} ${mx + 2.4} ${mTop + 2}Z`;
      const jib = `M${mx - 2.4} ${mTop + 7} L${mx - 2.4} ${deck - 1.6} L17 ${deck - 1.6} Q23 ${mTop + 21} ${mx - 2.4} ${mTop + 7}Z`;
      const star = (cx, cy, r) => {
        const p = [];
        for (let i = 0; i < 10; i++) { const a = ((-90 + i * 36) * Math.PI) / 180, rr = i % 2 ? r * 0.46 : r; p.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]); }
        return `<path d="M${pts(p)}Z" fill="${C.gold}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
      };
      // sky seen between the hulls (shares their inner edges, so it needs no outline of its own)
      const [L, Rh] = HX;
      const gap = `M${L + hw} ${deck + 4} C${L + hw} ${deck + 12} ${L + 4.6} ${keel - 9} ${L} ${keel} L${Rh} ${keel} C${Rh - 4.6} ${keel - 9} ${Rh - hw} ${deck + 12} ${Rh - hw} ${deck + 4}Z`;
      // garland between the hulls
      const g0 = [L + hw - 0.6, deck + 9], g1 = [Rh - hw + 0.6, deck + 9], gc = [mx, deck + 17.5];
      const gq = (t) => [(1 - t) ** 2 * g0[0] + 2 * t * (1 - t) * gc[0] + t * t * g1[0], (1 - t) ** 2 * g0[1] + 2 * t * (1 - t) * gc[1] + t * t * g1[1]];
      const lamps = [0.17, 0.39, 0.61, 0.83].map((t, i) => { const [x, y] = gq(t); return bulb(x, y + 1.9, i, 2.1); }).join('');
      const waves = (y0, amp, step, x0 = 8.5, x1 = 91.5) => {
        let d = `M${x0} ${y0}`;
        for (let x = x0; x < x1 - 0.1; x += step) d += ` Q${R(x + step / 2)} ${y0 - amp} ${R(Math.min(x1, x + step))} ${y0}`;
        return d;
      };
      const back = `${waves(deck + 25, 2.6, 7.6, 12.6, 87.4)} L87.4 90 L12.6 90Z`;
      const front = `${waves(85.5, 3.6, 8, 10, 90)} C92 89.6 87 94.6 78 94.6 L22 94.6 C13 94.6 8 89.6 10 85.5Z`;
      return {
        defs: `<clipPath id="$h"><path d="${hull(HX[0])}"/><path d="${hull(HX[1])}"/></clipPath>`,
        body: `${LOOP(mx, R(55 + (mTop - 7.4 - 55) * 0.95 + 1.6))}${sticker(`<g transform="translate(50 56.6) scale(.95) translate(-50 -55)">
<path d="${gap}" fill="#e3f3fc"/>
<path d="${back}" fill="${C.blueD}" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<path d="M39 ${deck + 29.4} Q43 ${deck + 27.8} 47 ${deck + 29.4} M53 ${deck + 29.4} Q57 ${deck + 27.8} 61 ${deck + 29.4}" fill="none" stroke="#9fd3f2" stroke-width="1.5" stroke-linecap="round"/>
${HX.map((cx) => `<path d="${hull(cx)}" fill="${C.red}"/>`).join('')}
<g clip-path="url(#$h)">
${HX.map((cx) => `<path d="M${cx + 0.8} ${deck} L${cx + 0.8} ${keel} L${cx + 12} ${keel} L${cx + 12} ${deck}Z" fill="${C.redD}" opacity=".55"/>`).join('')}
<path d="M10 ${deck + 13.4} L90 ${deck + 13.4}" stroke="${C.white}" stroke-width="3.4"/>
</g>
${HX.map((cx) => `<path d="${hull(cx)}" fill="none" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<path d="M${cx} ${deck + 17} V${keel - 1}" stroke="${INK}" stroke-width="${W_IN}" stroke-linecap="round"/>
<circle cx="${cx - 4.4}" cy="${deck + 8.4}" r="1.8" fill="${C.white}" stroke="${INK}" stroke-width="1.1"/><circle cx="${cx + 4.4}" cy="${deck + 8.4}" r="1.8" fill="${C.white}" stroke="${INK}" stroke-width="1.1"/>${hi(cx - 6.4, deck + 16, 2.4, 0.9, -70, 0.7)}`).join('')}
<path d="M${g0[0]} ${g0[1]} Q${gc[0]} ${gc[1]} ${g1[0]} ${g1[1]}" fill="none" stroke="${INK}" stroke-width="1.2"/>
${lamps}
<path d="M${mx} ${deck + 1} V${mTop}" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>
<path d="M${mx} ${deck + 1} V${mTop}" stroke="${C.snowShade}" stroke-width="1.6" stroke-linecap="round"/>
<path d="${main}" fill="${C.white}" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<path d="M${mx + 5} ${deck - 10} L74 ${deck - 10} M${mx + 5} ${deck - 6} L80.6 ${deck - 6}" stroke="${C.red}" stroke-width="2.4" stroke-linecap="round"/>
<path d="M${mx + 5} ${mTop + 12} L${mx + 11.4} ${mTop + 12} M${mx + 5} ${mTop + 21} L${mx + 17.6} ${mTop + 21}" stroke="${INK}" stroke-width="1.2" stroke-linecap="round" opacity=".35"/>
<path d="${jib}" fill="${C.red}" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<path d="M${mx - 5.4} ${mTop + 15} L${mx - 5.4} ${deck - 7}" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55"/>
<path d="M${mx - 4} ${deck - 5} L22 ${deck - 5}" stroke="${C.redD}" stroke-width="2.2" stroke-linecap="round"/>
<rect x="11" y="${deck}" width="78" height="7.6" rx="3.2" fill="${C.white}" stroke="${INK}" stroke-width="${W_OUT}"/>
<path d="M14.5 ${deck + 5.4} H85.5" stroke="${C.snowShade}" stroke-width="2.2" stroke-linecap="round"/>
<path d="M38 ${deck + 3} H44 M47 ${deck + 3} H53 M56 ${deck + 3} H62" stroke="${C.navy}" stroke-width="2.4" stroke-linecap="round"/>
${star(mx, mTop - 1.8, 5.6)}
<path d="${front}" fill="${C.blue}" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<path d="M17 89.6 Q22 87.6 27 89.6 M38 91.4 Q43 89.4 48 91.4 M62 89.6 Q67 87.6 72 89.6 M76 91 Q80 89.4 84 91" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".9"/>
</g>`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 10 · Goldglöckchen
  10: {
    name: 'Goldglöckchen',
    catch: 'Glöckchen',
    line: 'Klingeling! Das Glöckchen läutet für jede Wiederholung, die du heute geschafft hast.',
    draw: () => {
      const bell = 'M50 27 C40 27 35 34 34.5 45 C34 56 33 64 26.5 71.5 C23.5 75 24 78.5 28 79 L72 79 C76 78.5 76.5 75 73.5 71.5 C67 64 66 56 65.5 45 C65 34 60 27 50 27Z';
      return {
        defs: `<clipPath id="$b"><path d="${bell}"/></clipPath>`,
        body: `${LOOP(50, 18)}${sticker(`<g transform="rotate(-8 50 24)">
<circle cx="50" cy="84.5" r="5" fill="${C.goldD}" stroke="${INK}" stroke-width="${W_OUT}"/>
<path d="${bell}" fill="${C.gold}"/>
<g clip-path="url(#$b)">
<path d="M55.5 22 C61 34 59.5 57 69 73 L90 74 L90 22Z" fill="${C.goldD}"/>
<path d="M30 63 Q50 69 70 63 L72 67.5 Q50 74 28 67.5Z" fill="${C.red}" stroke="${INK}" stroke-width="${W_IN}"/>
</g>
<path d="${bell}" fill="none" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<rect x="21" y="75" width="58" height="8" rx="4" fill="${C.gold}" stroke="${INK}" stroke-width="${W_OUT}"/>
<path d="M65 76.5 H75 Q77.5 76.5 77.5 79 Q77.5 81.5 75 81.5 H65Z" fill="${C.goldD}"/>
${hi(41.5, 46, 7, 2.6, -75)}<circle cx="40.6" cy="56" r="1.5" fill="#fff" opacity=".85"/>
${hi(29, 77.8, 3.4, 1.1, 0, 0.8)}
${holly(60.5, 34, 0.8, 28)}
${bow(48, 26, 0.9)}
</g>
<path d="M16 64 Q12.5 71 16 78 M10.5 61.5 Q5.5 71 10.5 80.5 M84 64 Q87.5 71 84 78 M89.5 61.5 Q94.5 71 89.5 80.5" fill="none" stroke="${INK}" stroke-width="${W_IN}" stroke-linecap="round"/>`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 13 · Polen-Flagge
  13: {
    name: 'Polnische Flagge',
    catch: 'Flaggen',
    line: 'Wesołych Świąt! Weiß-rote Grüße – und die Pierogi hast du dir heute redlich verdient.',
    draw: () => {
      const x0 = 36, x1 = 85.5, yT = 23, h = 38;
      const wv = (x) => {
        const t = (x - x0) / (x1 - x0);
        return 5 * Math.sin(t * 2.2 * Math.PI - 0.6) * Math.min(1, 0.12 + t * 2.2) + t * 4.5;
      };
      const xs = [];
      for (let x = x0; x <= x1 + 0.01; x += 2) xs.push(x);
      const edge = (y0) => xs.map((x) => [x, y0 + wv(x)]);
      const top = edge(yT), mid = edge(yT + h / 2), bot = edge(yT + h);
      const band = (a, b) => `M${pts(a.concat([...b].reverse()))}Z`;
      // fold shading where the cloth turns away (wave rising to the right)
      let shade = '';
      let run = [];
      const flush = () => {
        if (run.length > 1) shade += `<path d="${band(run.map((x) => [x, yT + wv(x)]), run.map((x) => [x, yT + h + wv(x)]))}" fill="${INK}" opacity=".13"/>`;
        run = [];
      };
      xs.forEach((x) => { if (wv(x + 1) - wv(x - 1) > 0.9) run.push(x); else flush(); });
      flush();
      const px = 34, rot = 7, tx = 4.5, ty = 3.5;
      // finial position after the group transform → where the hanging string ends
      const ra = (rot * Math.PI) / 180, fx = px - 50, fy = 19 - 55;
      const fin = [50 + fx * Math.cos(ra) - fy * Math.sin(ra) + tx, 55 + fx * Math.sin(ra) + fy * Math.cos(ra) + ty];
      return {
        defs: '',
        body: `${LOOP(R(fin[0]), R(fin[1] - 4))}${sticker(`<g transform="translate(${tx} ${ty}) rotate(${rot} 50 55)">
<path d="M${px} 21 V86" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
<path d="M${px} 21 V86" stroke="${C.gold}" stroke-width="3" stroke-linecap="round"/>
<path d="M${px - 0.7} 30 V82" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".7"/>
<path d="${band(top, mid)}" fill="${C.white}"/>
<path d="${band(mid, bot)}" fill="${C.red}"/>
${shade}
<path d="${band(top, bot)}" fill="none" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<circle cx="${px}" cy="19" r="4" fill="${C.gold}" stroke="${INK}" stroke-width="2.4"/>
<circle cx="${px - 1.2}" cy="17.8" r="1.1" fill="#fff"/>
<circle cx="${px}" cy="87.5" r="2.8" fill="${C.gold}" stroke="${INK}" stroke-width="2.2"/>
${holly(px + 1, 64, 0.95, -8)}
</g>`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 14 · Schneeflocke
  14: {
    name: 'Schneeflocke',
    catch: 'Schneeflocken',
    line: 'Keine gleicht der anderen – und keine ist so cool wie du. ❄️',
    draw: () => {
      const cx = 50, cy = 57, ICE = '#a9def5', ICE_D = '#6cbbe3';
      let d = '', tips = '';
      const rot = (x, y, a) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)];
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const seg = (x1, y1, x2, y2) => { const p = rot(x1, y1, a), q = rot(x2, y2, a); d += `M${R(p[0])} ${R(p[1])}L${R(q[0])} ${R(q[1])}`; };
        seg(0, -10, 0, -31);
        seg(0, -17, -8.5, -24.5); seg(0, -17, 8.5, -24.5);
        seg(0, -25, -5.5, -30); seg(0, -25, 5.5, -30);
        const t = [[0, -38.5], [3.4, -34], [0, -30], [-3.4, -34]].map(([x, y]) => rot(x, y, a));
        tips += `<path d="M${pts(t)}Z" fill="${ICE}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`;
      }
      return {
        defs: '',
        body: `${LOOP(50, 15)}${sticker(`
<path d="${d}" fill="none" stroke="${INK}" stroke-width="9.6" stroke-linecap="round" stroke-linejoin="round"/>
${tips}
<path d="${d}" fill="none" stroke="${ICE_D}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${d}" fill="none" stroke="${ICE}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(-.8 -.8)"/>
<path d="${d}" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".75" transform="translate(-1 -1)"/>
<circle cx="${cx}" cy="${cy}" r="13" fill="${C.white}" stroke="${INK}" stroke-width="${W_OUT}"/>
<path d="M${cx + 9.2} ${cy - 3} A10 10 0 0 1 ${cx + 2} ${cy + 10}" fill="none" stroke="${C.snowShade}" stroke-width="3" stroke-linecap="round"/>
${eye(cx - 4.4, cy - 1.6, 2.3)}${eye(cx + 4.4, cy - 1.6, 2.3)}
${smile(cx, cy + 3.2, 5, 1.7)}
${cheek(cx - 7.6, cy + 3.2, 2.2)}${cheek(cx + 7.6, cy + 3.2, 2.2)}
${bow(cx, 21, 0.55)}`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 16 · Zuckerstange
  16: {
    name: 'Zuckerstange',
    catch: 'Zuckerstangen',
    line: 'Elegant gebogen wie dein Hofknicks heute – und mindestens genauso süß.',
    draw: () => {
      const hw = 8.8, sx = 62.5, sy = 84.5, top = 41, hr = 13, hx = sx - hr, tail = 8;
      const L1 = sy - top, L2 = Math.PI * hr, L = L1 + L2 + tail;
      const at = (s) => {
        s = Math.max(0, Math.min(L, s));
        if (s <= L1) return [sx, sy - s, 1, 0];
        if (s <= L1 + L2) {
          const ph = -(s - L1) / hr;
          return [hx + hr * Math.cos(ph), top + hr * Math.sin(ph), Math.cos(ph), Math.sin(ph)];
        }
        return [hx - hr, top + (s - L1 - L2), -1, 0];
      };
      const Q = (s, n) => {
        const [x, y, nx, ny] = at(s);
        return [x + nx * n * hw, y + ny * n * hw];
      };
      const centre = `M${sx} ${sy} L${sx} ${top} A${hr} ${hr} 0 0 0 ${hx - hr} ${top} L${hx - hr} ${top + tail}`;
      const tube = (stroke, w, extra = '') => `<path d="${centre}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
      const sw = 6, per = 12.2, k = 4.6;
      let stripes = '';
      for (let a = -6; a < L + 6; a += per) {
        const e1 = [], e2 = [];
        for (let n = -1.3; n <= 1.31; n += 0.26) {
          e1.push(Q(a + k * n, n));
          e2.unshift(Q(a + sw + k * n, n));
        }
        stripes += `<path d="M${pts(e1.concat(e2))}Z" fill="${C.red}"/>`;
      }
      return {
        defs: `<mask id="$m">${tube('#fff', hw * 2)}</mask>
<mask id="$s">${tube('#fff', hw * 2)}<path d="${centre}" transform="translate(-3.4 -2.6)" fill="none" stroke="#000" stroke-width="${hw * 2}" stroke-linecap="round"/></mask>`,
        body: `${LOOP(hx, top - hr - hw - 1)}${sticker(`
${tube(INK, hw * 2 + W_OUT * 2)}
${tube(C.white, hw * 2)}
<g mask="url(#$m)">${stripes}</g>
<rect x="15" y="10" width="70" height="90" fill="${INK}" opacity=".17" mask="url(#$s)"/>
<path d="M${sx - 4} 80 V47" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>
<path d="M${R(hx + 16 * Math.cos(-2.55))} ${R(top + 16 * Math.sin(-2.55))} A16 16 0 0 1 ${R(hx + 16 * Math.cos(-1.75))} ${R(top + 16 * Math.sin(-1.75))}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>
${bow(sx, 61, 0.9, C.green, C.greenD)}`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 19 · Camper-Van
  19: {
    name: 'Campervan',
    catch: 'Campervans',
    line: 'Baum aufs Dach, Lichterkette an – Vanlife-Weihnachten kann kommen!',
    draw: () => {
      // Sprinter-style high-roof van, side view, nose to the right (no logo)
      const body = 'M10 46 Q10 39 17 39 L66 39 Q71 39 73.5 43 L80.5 56.5 Q81.5 58.2 84 58.9 L88.6 60.2 Q92 61.3 92 65.5 L92 73.5 Q92 77.5 88 77.5 L86 77.5 A9 9 0 0 0 68 77.5 L35 77.5 A9 9 0 0 0 17 77.5 L14 77.5 Q10 77.5 10 73.5Z';
      const DARK = '#4d4441';
      const rr = (x, y, w, h, r) => `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y}Z`;
      const wheel = (x) => `<circle cx="${x}" cy="79" r="7.6" fill="#3b3330" stroke="${INK}" stroke-width="${W_OUT}"/><circle cx="${x}" cy="79" r="3.6" fill="${C.grey}" stroke="${INK}" stroke-width="1.4"/><circle cx="${x - 1}" cy="77.9" r="1" fill="#fff" opacity=".8"/>`;
      const win = (d) => `<path d="${d}" fill="${C.navy}" stroke="${INK}" stroke-width="${W_IN}" stroke-linejoin="round"/>`;
      // Christmas tree lying on the roof rack: trunk at the back, tip (with star) to the front
      const tree = `M${pts([[19.5, 22], [34, 26.3], [32, 23.5], [47, 27.1], [45, 24.9], [62, 29.5], [45, 34.1], [47, 31.9], [32, 35.5], [34, 32.7], [19.5, 37]])}Z`;
      const star = (cx, cy, r, rot) => {
        const p = [];
        for (let i = 0; i < 10; i++) { const a = ((rot + i * 36) * Math.PI) / 180, rad = i % 2 ? r * 0.45 : r; p.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]); }
        return `<path d="M${pts(p)}Z" fill="${C.gold}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`;
      };
      let wire = 'M13 41.2', bulbs = '';
      for (let i = 0; i < 9; i++) { const x = 13 + i * 6; wire += ` Q${x + 3} 44.6 ${x + 6} 41.2`; bulbs += bulb(x + 3, 43.3, i, 1.45); }
      return {
        defs: `<clipPath id="$v"><path d="${body}"/></clipPath>`,
        body: `${LOOP(50, 25.4)}${sticker(`
<path d="M14 37.6 H68" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
<path d="M18 37.6 V40 M42 37.6 V40 M64 37.6 V40" stroke="${INK}" stroke-width="2.2"/>
<path d="M14 37.6 H68" stroke="${C.greyD}" stroke-width="1.2" stroke-linecap="round"/>
<path d="${rr(13, 27.6, 7.5, 4, 1)}" fill="${C.brown}" stroke="${INK}" stroke-width="${W_IN}"/>
<path d="${tree}" fill="${C.green}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
<path d="M22 33.6 L33 31.6 M35 31.2 L46 30.6 M48 30.4 L58 30.2" fill="none" stroke="${C.greenD}" stroke-width="2.2" stroke-linecap="round"/>
<path d="${rr(26.2, 23.4, 2.8, 14.4, 0.8)} ${rr(39.4, 24.6, 2.8, 11.8, 0.8)}" fill="${C.red}" stroke="${INK}" stroke-width="1.2"/>
${star(64.6, 29.5, 3.8, 0)}
<path d="${body}" fill="${C.white}"/>
<g clip-path="url(#$v)">
<path d="M8 60 H95 V63.4 H8Z" fill="${C.teal}"/><path d="M8 63.4 H95" stroke="${C.tealD}" stroke-width=".9"/>
<path d="M8 66 H95 V71 H8Z" fill="${C.snowShade}"/>
<path d="M8 70.6 H95 V90 H8Z" fill="${DARK}"/>
</g>
<path d="${body}" fill="none" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<path d="${wire}" fill="none" stroke="${INK}" stroke-width="1"/>
${bulbs}
${win(rr(15, 45.5, 22, 10, 2))}
${win(rr(45, 45.5, 13.5, 10, 2))}
${win('M65.5 45.5 H73.6 L79 55.5 H65.5 Q64 55.5 64 54 V47 Q64 45.5 65.5 45.5Z')}
<path d="M18 47.6 L23.5 47.6 L18 53Z M47.4 47.6 L51.6 47.6 L47.4 51.6Z M66.4 47.4 L70 47.4 L66.4 51Z" fill="#fff" opacity=".55"/>
<path d="M41.5 42.5 V70.6 M61.5 42.5 V70.6 M13 58.4 H41.5 M80.9 57.6 Q81.6 64 79.6 70.6" stroke="${INK}" stroke-width="${W_IN}" stroke-linecap="round" fill="none"/>
<path d="M53.5 59.2 H57.4 M65 59.2 H68.6" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
<path d="M78 49 L82.2 48 L83.2 53.2 L79.8 54Z" fill="${C.greyD}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M84.6 59.9 L89.6 61.3 Q91.4 61.9 91.4 63.4 V64.6 L86 63.5 Q84.6 63.2 84.6 61.6Z" fill="${C.gold}" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
<path d="${rr(9.4, 56.6, 2.8, 8, 1)}" fill="${C.red}" stroke="${INK}" stroke-width="1.2"/>
<path d="${rr(83.5, 70.2, 9.2, 7.6, 2.6)}" fill="${DARK}" stroke="${INK}" stroke-width="1.6"/>
${wheel(26)}${wheel(77)}`)}`,
      };
    },
  },

  // ------------------------------------------------------------ 24 · Goldener Seestern (Baumspitze)
  24: {
    name: 'Goldener Seestern',
    catch: 'goldene Seesterne',
    line: 'Heiligabend! Du bist und bleibst der hellste Stern an diesem Baum – frohe Weihnachten! ✨',
    draw: () => {
      const cx = 50, cy = 55, Rt = 40, Ri = 17.5, w = 7.5, b = 7.5;
      const P = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
      const deg = Math.PI / 180;
      let d = '';
      for (let k = 0; k < 5; k++) {
        const th = (-90 + 72 * k) * deg;
        const u = [Math.cos(th), Math.sin(th)], p = [-Math.sin(th), Math.cos(th)];
        const T = P(Rt, th);
        const va = P(Ri, th - 36 * deg), vb = P(Ri, th + 36 * deg);
        const qa = [-Math.sin(th - 36 * deg), Math.cos(th - 36 * deg)];
        const qb = [-Math.sin(th + 36 * deg), Math.cos(th + 36 * deg)];
        if (k === 0) d += `M${R(va[0])} ${R(va[1])}`;
        d += `C${R(va[0] + qa[0] * b)} ${R(va[1] + qa[1] * b)} ${R(T[0] - p[0] * w - u[0] * 4)} ${R(T[1] - p[1] * w - u[1] * 4)} ${R(T[0])} ${R(T[1])}`;
        d += `C${R(T[0] + p[0] * w - u[0] * 4)} ${R(T[1] + p[1] * w - u[1] * 4)} ${R(vb[0] - qb[0] * b)} ${R(vb[1] - qb[1] * b)} ${R(vb[0])} ${R(vb[1])}`;
      }
      d += 'Z';
      let dots = '';
      for (let k = 0; k < 5; k++) {
        const th = (-90 + 72 * k) * deg;
        [[22, 1.9], [28.5, 1.6], [34, 1.2]].forEach(([r, rr]) => { const [x, y] = P(r, th); dots += `<circle cx="${R(x)}" cy="${R(y)}" r="${rr}" fill="${C.orange}"/>`; });
      }
      return {
        defs: `<radialGradient id="$glow"><stop offset="0" stop-color="#ffe27a" stop-opacity=".85"/><stop offset=".55" stop-color="#ffd24a" stop-opacity=".35"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient>`,
        body: `${LOOP(50, 14)}<circle cx="${cx}" cy="${cy}" r="49" fill="url(#$glow)"/>${sticker(`
<path d="${d}" fill="${C.goldD}"/>
<path d="${d}" fill="${C.gold}" transform="translate(${R(cx * 0.06 - 1.3)} ${R(cy * 0.06 - 1.5)}) scale(.94)"/>
${dots}
<path d="${d}" fill="none" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
${hi(46.4, 31, 3.8, 1.5, -78)}
${eye(cx - 5.6, cy - 2, 3.2)}${eye(cx + 5.6, cy - 2, 3.2)}
<path d="M${cx - 5} ${cy + 3.6} Q${cx} ${cy + 11} ${cx + 5} ${cy + 3.6}Z" fill="${INK}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
<path d="M${cx - 2.6} ${cy + 7.4} Q${cx} ${cy + 5.6} ${cx + 2.6} ${cy + 7.4} Q${cx} ${cy + 9.4} ${cx - 2.6} ${cy + 7.4}Z" fill="${C.pink}"/>
${cheek(cx - 10, cy + 3.4, 2.8)}${cheek(cx + 10, cy + 3.4, 2.8)}
${spark(17, 22, 6, '#fff')}${spark(84, 20, 4.6)}${spark(89, 76, 4)}${spark(12, 74, 3.6, '#fff')}`)}`,
      };
    },
  },
};
