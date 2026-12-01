// Ornament set A (days 1, 3, 4, 8, 9, 12, 20, 23) — comic stickers built on kit.js.
import { INK, W_OUT, W_IN, C, R, LOOP, sticker, hi, eye, googly, cheek, smile, santaHat, holly } from './kit.js';

// ---------------------------------------------------------------- local helpers
const OUT = `stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round" stroke-linecap="round"`;
const IN = `stroke="${INK}" stroke-width="${W_IN}" stroke-linejoin="round" stroke-linecap="round"`;
const P = (x, y) => `${R(x)} ${R(y)}`;
const rad = (d) => (d * Math.PI) / 180;

// Smooth open curve through points (Catmull-Rom → cubic Bézier).
function curve(pts) {
  let d = `M${P(...pts[0])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    d += `C${P(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${P(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)} ${P(...p2)}`;
  }
  return d;
}

// Closed band along a centre line: a(t) / b(t) are offsets along the left normal (t = 0..1).
function band(pts, a, b) {
  const n = pts.length, A = [], B = [];
  for (let i = 0; i < n; i++) {
    const p = pts[Math.max(0, i - 1)], q = pts[Math.min(n - 1, i + 1)];
    let dx = q[0] - p[0], dy = q[1] - p[1];
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    const t = i / (n - 1), nx = dy, ny = -dx;
    A.push([pts[i][0] + nx * a(t), pts[i][1] + ny * a(t)]);
    B.push([pts[i][0] + nx * b(t), pts[i][1] + ny * b(t)]);
  }
  return `${curve(A)}${curve(B.reverse()).replace(/^M/, 'L')}Z`;
}

// Width profile with a round tip at t = 1 (and optionally at t = 0).
const roundEnd = (w, t, edge = 0.12) => (t > 1 - edge ? w * Math.sqrt(Math.max(0, 1 - ((t - (1 - edge)) / edge) ** 2)) : w);

// Wrap artwork in the sticker with an optional fit transform about (50, 55) and hang it from `to`
// (the loop end, given in the artwork's own coordinates, so it follows the transform).
function place(inner, to, { s = 1, dx = 0, dy = 0, rot = 0 } = {}) {
  const a = rad(rot), ux = (to[0] - 50) * s, uy = (to[1] - 55) * s;
  const tx = 50 + dx + ux * Math.cos(a) - uy * Math.sin(a), ty = 55 + dy + ux * Math.sin(a) + uy * Math.cos(a);
  const g = s === 1 && !dx && !dy && !rot ? inner : `<g transform="translate(${50 + dx} ${55 + dy}) rotate(${rot}) scale(${s}) translate(-50 -55)">${inner}</g>`;
  return `${LOOP(R(tx), R(ty))}${sticker(g)}`;
}

// Small 4-point sparkle
const spark = (x, y, r, fill = '#fff') =>
  `<path d="M${x} ${R(y - r)}Q${x} ${y} ${R(x + r)} ${y}Q${x} ${y} ${x} ${R(y + r)}Q${x} ${y} ${R(x - r)} ${y}Q${x} ${y} ${x} ${R(y - r)}Z" fill="${fill}"/>`;

// Water drop (tip up) centred at (x, y)
const drop = (x, y, s = 1, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
<path d="M0 -5.5 C2.4 -2.4 3.6 -0.4 3.6 1.6 C3.6 3.8 2 5.2 0 5.2 C-2 5.2 -3.6 3.8 -3.6 1.6 C-3.6 -0.4 -2.4 -2.4 0 -5.5Z" fill="${C.blue}" stroke="${INK}" stroke-width="${W_IN}" stroke-linejoin="round"/>
<ellipse cx="-1.2" cy="1" rx=".9" ry="1.5" fill="#fff" opacity=".9"/></g>`;

// Ribbon bow centred at (x, y), loops ~30 wide at s = 1.
const ribbonBow = (x, y, s = 1, fill = C.red, shade = C.redD, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
<path d="M-2 2 L-9 15 L-5 13.6 L-3.4 17.4 L2.6 3Z" fill="${fill}" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<path d="M2 2 L9 15 L5 13.6 L3.4 17.4 L-2.6 3Z" fill="${fill}" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<path d="M-1 0 C-5 -9 -16 -10 -15.6 -1.6 C-15.2 5 -6 4.4 -1 0Z" fill="${fill}" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<path d="M1 0 C5 -9 16 -10 15.6 -1.6 C15.2 5 6 4.4 1 0Z" fill="${fill}" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<path d="M-4 -1 C-7 -4 -10 -4.6 -11.6 -2.4M4 -1 C7 -4 10 -4.6 11.6 -2.4" fill="none" stroke="${shade}" stroke-width="2" stroke-linecap="round"/>
<ellipse cx="0" cy=".4" rx="4" ry="4.4" fill="${fill}" stroke="${INK}" stroke-width="${W_OUT}"/>
${hi(-1.2, -1, 1.4, 0.8, -35)}
</g>`;

// ---------------------------------------------------------------- 1 · Tom, die Eidechse (Hoppers)
const LIME = '#86d64a', LIMED = '#4f9d2c', BELLY = '#eaf7a4';

// thick outlined limb along a path (same outline weight as filled shapes)
const limb = (d, w, fill) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 2 * W_OUT}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// gecko foot: three round toe pads, toes pointing to -x, origin at the ankle
const gFoot = (x, y, rot = 0, fill = LIME, s = 1) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
<path d="M2.6 -3.6 C-1 -4.4 -5 -3.6 -7.6 -1.8 C-10.2 -0.2 -9.6 3.2 -6.8 3 C-6.2 4.8 -3.2 5.2 -2.2 3.4 C-1.2 5.2 2 5 2.4 2.8 C4.4 2.2 4.8 -2.4 2.6 -3.6Z" fill="${fill}" ${OUT}/>
</g>`;

function tom() {
  // gecko-on-the-wall pose: body + splayed legs seen from above, goofy face turned to the viewer
  const spine = [[50, 42], [49.6, 52], [50.4, 62], [52.4, 71], [54, 80], [52.4, 87.6], [46.4, 91.4], [40, 89.6], [37.6, 84.4], [40.4, 80.4], [44.6, 81], [45.6, 84.6]];
  const pts = [];
  // resample the spine smoothly (Catmull-Rom) so the band has many points
  for (let i = 0; i < spine.length - 1; i++) {
    const p0 = spine[i - 1] || spine[i], p1 = spine[i], p2 = spine[i + 1], p3 = spine[i + 2] || p2;
    for (let k = 0; k < 6; k++) {
      const t = k / 6, t2 = t * t, t3 = t2 * t;
      pts.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  pts.push(spine[spine.length - 1]);
  // width: neck → round belly → hips → long tapering tail
  const w = (t) => {
    const body = t < 0.4 ? 13 + 10 * Math.sin((t / 0.4) * Math.PI) : 13 - 11.2 * Math.pow((t - 0.4) / 0.6, 0.8);
    return roundEnd(Math.max(1.8, body), t, 0.03);
  };
  const sil = band(pts, (t) => -w(t) / 2, (t) => w(t) / 2);
  const shade = band(pts, (t) => w(t) * 0.12, (t) => w(t) / 2);
  const leg = (d, foot) => limb(d, 5.6, LIME) + foot;
  return `
${leg('M45 52 L32 51.4 L26.4 44', gFoot(25.8, 43, 52))}
${leg('M55 52 L68 51.4 L73.6 44', gFoot(74.2, 43, 128))}
${leg('M45.6 68 L32.6 70 L27.6 77.6', gFoot(27, 78.4, -48))}
${leg('M55.4 68 L68.4 70 L73.4 77.6', gFoot(74, 78.4, -132))}
<path d="${sil}" fill="${LIME}" ${OUT}/>
<path d="${shade}" fill="${LIMED}" opacity=".5"/>
<path d="M49.6 52 a3.2 2.4 0 1 0 0.01 0M45.8 59.6 a2 1.6 0 1 0 0.01 0M53.4 61.6 a2.2 1.7 0 1 0 0.01 0M49.6 68.6 a2.4 1.8 0 1 0 0.01 0M53.4 77 a1.8 1.4 0 1 0 0.01 0M49.6 86.6 a1.5 1.2 0 1 0 0.01 0" fill="${LIMED}" opacity=".6"/>
${hi(45.4, 56, 3, 1.3, -70)}
<path d="${sil}" fill="none" ${OUT}/>
${santaHat(51.6, 17.4, 0.6, 10)}
<path d="M33.4 33 C33.4 23.6 40.6 18.6 50 18.6 C59.4 18.6 66.6 23.6 66.6 33 C66.6 42.4 59.6 48 50 48 C40.4 48 33.4 42.4 33.4 33Z" fill="${LIME}" ${OUT}/>
<path d="M35 38.6 C37.6 44.6 44 48 50 48 C56.6 48 62.6 44.4 65 38.6 C62.2 43 56.6 45.6 50 45.6 C43.4 45.6 38 43 35 38.6Z" fill="${LIMED}" opacity=".5"/>
<circle cx="37.6" cy="29.6" r="9" fill="${LIME}" ${OUT}/>
<circle cx="62.6" cy="28.8" r="8.4" fill="${LIME}" ${OUT}/>
${googly(37.6, 29.6, 7.2, 0.36, -0.28)}
${googly(62.6, 28.8, 6.6, -0.4, 0.3)}
<path d="M40.6 39.4 C45 44.6 55 44.8 59.8 38.8" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
<path d="M54 42.6 C54.6 47.8 60 48.2 59.8 43.4 C59.6 42 57.4 41.6 54 42.6Z" fill="${C.pink}" ${IN}/>
<circle cx="47.4" cy="36.6" r=".95" fill="${INK}"/><circle cx="52.6" cy="36.6" r=".95" fill="${INK}"/>
${cheek(38.6, 41.4, 2.4)}${cheek(62, 40.8, 2.4)}
`;
}

// ---------------------------------------------------------------- 8 · Delfin (Brückentag)
function dolphin() {
  const body = `M19 70 C19 52 30 35 48 32 C62 30 73 36 79 44 C81 47 82 49 84 51 C87 53 90 55 91.4 58 C92 60.4 89.6 61.6 86 61.4 C82 61 79 60 77 59.6 C70 57.6 60 49.6 50 49.6 C38 49.6 30 59 28.6 71Z`;
  return `
<path d="M38 36 C36 29 32 24 28 21 C37 20.4 46 25 51 33Z" fill="${C.blue}" ${OUT}/>
<path d="${body}" fill="${C.blue}" ${OUT}/>
<path d="M88 61.4 C83 61 79 60 77 59.6 C70 57.6 60 49.6 50 49.6 C38 49.6 30 59 28.6 71 L24 70.6 C25 56 36 44 50 43.6 C62 43.4 71 50 78 54.6 C82 57 86 58 91 58.6Z" fill="#cdeefc"/>
<path d="M22 62 C24 50 32 40 44 36.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".8"/>
<path d="${body}" fill="none" ${OUT}/>
<path d="M19.4 64 C19.4 69 18 71.6 15 73.4 C12 75 9 75.2 6.6 74.2 C8.6 79.8 16 82.8 23.8 78.8 C31.4 82.8 38.6 79.8 40.6 74.2 C38 75.2 35 75 32 73.4 C29.4 71.8 28.8 68.6 28.9 64.6Z" fill="${C.blue}"/>
<path d="M19.4 64 C19.4 69 18 71.6 15 73.4 C12 75 9 75.2 6.6 74.2 C8.6 79.8 16 82.8 23.8 78.8 C31.4 82.8 38.6 79.8 40.6 74.2 C38 75.2 35 75 32 73.4 C29.4 71.8 28.8 68.6 28.9 64.6" fill="none" ${OUT}/>
<path d="M23.8 74 L23.8 78.4" fill="none" ${IN}/>
<path d="M90.6 58.4 C86 59.6 82 58.6 78.6 55.8" fill="none" ${IN}/>
<path d="M78.6 55.8 C77.6 54.6 77.8 53.4 78.8 52.8" fill="none" ${IN}/>
${eye(72.6, 47, 3.7)}
${cheek(77.4, 52.8, 2.6)}
<path d="M59 51.4 C59 57 56.4 61 52 64.4 C59 64 64.6 60 66.4 54Z" fill="${C.blue}" ${OUT}/>
${santaHat(63, 34.4, 0.6, 22)}
${drop(9, 63, 0.9, -24)}${drop(15, 56.6, 0.66, -14)}${drop(40, 84, 0.8, 16)}${drop(86, 70, 0.8, 18)}
`;
}

// ---------------------------------------------------------------- 4 · Gans
function goose() {
  const sil = `M22 26 C22 18 28 14 34 14 C40 14 44 18 44 25 C44 31 40 35 39 42 C38 49 44 53 54 52 C66 51 77 46 89 39 C90 50 88 63 81 71 C74 80 62 85 50 85 C37 85 27 78 27 66 C27 58 30 52 29 46 C28 40 22 34 22 26Z`;
  const web = (x, y, rot) => `<path d="M0 0 L-8 4 C-6.6 5.6 -5 5.4 -4 4.8 C-3.2 6 -1.2 6.2 0 5 C1 6 3 6 3.6 4.4 Z" transform="translate(${x} ${y}) rotate(${rot})" fill="${C.orange}" ${IN}/>`;
  return `
${limb('M45 82 L44 89', 2.4, C.orange)}${limb('M58 82 L59 89', 2.4, C.orange)}
${web(44, 89, 0)}${web(59, 89, -6)}
<path d="${sil}" fill="${C.white}" ${OUT}/>
<path d="M28 70 C38 82 64 84 83 66 C79 77 64 85 50 85 C38 85 30 79 28 70Z" fill="${C.snowShade}"/>
<path d="M48 61 C52 54 64 52 76 54 C80 54.6 83 55.4 86 56 C83 58 81.6 60 81 62.4 C78.6 63 77 64.6 76.2 67 C73 67.4 70.8 68.8 69.6 71.2 C62 74 52 71 48 61Z" fill="${C.white}" ${IN}/>
<path d="M56 66 C61 64 66 61.6 70 58.6" fill="none" stroke="${C.snowShade}" stroke-width="2.2" stroke-linecap="round"/>
<path d="${sil}" fill="none" ${OUT}/>
<circle cx="25.6" cy="20.4" r="3" fill="${C.orange}" ${OUT}/>
<path d="M24.6 20.6 C18 19.6 12 21.4 9 25 C8 26.8 9 28.4 11 29 C16 30.2 21 30 24.6 29Z" fill="${C.orange}" ${OUT}/>
<path d="M9.6 26.6 C14 26.8 19 26.2 24 25" fill="none" ${IN}/>
<circle cx="18" cy="22.6" r=".9" fill="${INK}"/>
${eye(32, 21.8, 3.3)}
${cheek(37.4, 28, 2.9)}
${hi(38.4, 17.4, 2.6, 1.2, -30)}
<path d="M27.6 44 C25.2 50 23.8 55 22.8 60.4 L30 61.8 C30.6 56.2 31.6 51 33.4 46Z" fill="${C.red}" ${OUT}/>
<path d="M24.4 52.4 L31.4 53.8 M23.4 57 L30.6 58.4" stroke="${C.green}" stroke-width="2.2"/>
<path d="M23.4 62 L22.6 65 M26.6 62.6 L26.2 65.6 M29.6 63 L29.6 66" stroke="${INK}" stroke-width="1.8" stroke-linecap="round"/>
<path d="M23 35.6 C29.4 40 37.4 40 42.6 35.4 L42.6 43.8 C37 48 29 48 24.6 44Z" fill="${C.red}" ${OUT}/>
<path d="M23.8 39.8 C29.8 44 37.4 44 42.6 39.6" fill="none" stroke="${C.green}" stroke-width="2.4"/>
<path d="M27 38.4 L27.4 46.4 M31.4 39.8 L31.6 47.6 M35.8 39.8 L35.8 47.4 M40 38.4 L40 45.6" stroke="${INK}" stroke-width=".9" opacity=".35"/>
`;
}

// ---------------------------------------------------------------- 3 · Pfirsich
const PEACH = '#ffb27c', PEACHD = '#f2795f', BLUSH = '#ff8a7a';
function peach() {
  const sil = `M50 34 C58 26 74 24 82 34 C90 44 88 62 80 74 C72 86 58 90 50 84 C42 90 28 86 20 74 C12 62 10 44 18 34 C26 24 42 26 50 34Z`;
  return `
<path d="${sil}" fill="${PEACH}" ${OUT}/>
<path d="M50 84 C58 90 72 86 80 74 C86 64 88 52 85 42 C84 60 74 78 58 82Z" fill="${PEACHD}" opacity=".75"/>
<path d="M20 74 C26 82 38 88 48 85 C38 84 26 78 22 66Z" fill="${PEACHD}" opacity=".45"/>
<ellipse cx="68" cy="58" rx="10" ry="12" fill="${BLUSH}" opacity=".45"/>
<path d="M50 34 C45 46 44 66 50 84" fill="none" ${OUT}/>
<path d="${sil}" fill="none" ${OUT}/>
${hi(28, 42, 5, 2.6, -40)}
${spark(76, 40, 3)}
<path d="M50 34 C50 28 51 24 53 20" fill="none" stroke="${INK}" stroke-width="4.4" stroke-linecap="round"/>
<path d="M50 34 C50 28 51 24 53 20" fill="none" stroke="${C.brown}" stroke-width="1.6" stroke-linecap="round"/>
<path d="M52 24 C58 14 72 14 78 18 C72 26 60 28 52 24Z" fill="${C.green}" ${OUT}/>
<path d="M54 23.4 C61 21 68 19.6 74 19" fill="none" stroke="${C.greenD}" stroke-width="1.6" stroke-linecap="round"/>
${ribbonBow(43, 28, 0.62, C.red, C.redD, -10)}
`;
}

// ---------------------------------------------------------------- 9 · Schildkröte
const SKIN = '#a8d870', SKIND = '#6fa648', SHELL = '#4f9a54', SHELLL = '#8cc76a';
function turtle() {
  const shell = `M28 60 C29 42 43 31 58 31 C74 31 87 43 88 58 C88.4 62 86 64.4 82 64.4 L33 64.4 C29.4 64.4 28 63 28 60Z`;
  return `
<path d="M79 61.6 C85 61 90 64 91.4 69.6 C86.4 71.8 80.4 70.4 75.6 66Z" fill="${SKIN}" ${OUT}/>
<path d="M17 39.6 C25 36.6 34 42 36 50.4 C38 58.6 32.6 65.6 23 65.6 C14 65.6 8.4 59.4 8.4 51.4 C8.4 46 11.6 41.6 17 39.6Z" fill="${SKIN}" ${OUT}/>
<path d="M10 56 C13 63 22 66.6 30 63.6 C26 66.8 17.6 66.6 12.6 62Z" fill="${SKIND}" opacity=".6"/>
<path d="${shell}" fill="${SHELL}" ${OUT}/>
<path d="M51 37 L65 37 L70 46 L65 55 L51 55 L46 46Z" fill="${SHELLL}" ${IN}/>
<path d="M46 46 L37 46 L34 55 M70 46 L79 46 L83 55 M51 37 L47 32.6 M65 37 L69 32.6 M51 55 L49 64 M65 55 L67 64" fill="none" ${IN}/>
<path d="M29 60.6 L87.6 60.6 L87 63.4 C86 64.6 84 64.6 82 64.6 L33 64.6 C30 64.6 28.6 63 29 60.6Z" fill="#efd37c"/>
<path d="${shell}" fill="none" ${OUT}/>
<path d="M33 60.6 L87 60.6" fill="none" ${IN}/>
${hi(50, 35.4, 4, 1.6, -18)}
<path d="M35.6 62 C44 63 54 71 61.6 81 C63.2 83.4 61.2 85.8 58.2 85.6 C47.6 84.8 38.6 78.4 35 71.4 C33.2 68 33.2 63.6 35.6 62Z" fill="${SKIN}" ${OUT}/>
<path d="M40 70 C46 74.6 51 78.6 55.6 83" fill="none" stroke="${SKIND}" stroke-width="1.8" stroke-linecap="round"/>
<g transform="translate(21 41.6) rotate(-14)">
<path d="M-10.4 0 C-10.4 -9 -5.4 -14 1 -14 C7.4 -14 11.6 -9 11.6 0Z" fill="${C.red}" ${OUT}/>
<path d="M-7.6 -6.4 C-3 -7.6 4 -7.6 9 -6.4" fill="none" stroke="${C.white}" stroke-width="3"/>
<rect x="-12.4" y="-2.6" width="25.4" height="6.6" rx="3.3" fill="${C.white}" ${OUT}/>
<circle cx="1" cy="-15.6" r="4.4" fill="${C.white}" ${OUT}/>
</g>
${eye(19.4, 51.4, 3.2)}
${cheek(26.4, 57, 2.8)}
${smile(15.6, 58, 5.2, 1.6)}
`;
}

// ---------------------------------------------------------------- 12 · Mini-Hantel
function dumbbell() {
  const plate = (x, w, h, fill, shade) => `<rect x="${x}" y="${R(58 - h / 2)}" width="${w}" height="${h}" rx="3.6" fill="${fill}" ${OUT}/>
<rect x="${R(x + w * 0.56)}" y="${R(58 - h / 2 + 2.2)}" width="${R(w * 0.3)}" height="${R(h - 4.4)}" rx="1.4" fill="${shade}" opacity=".7"/>`;
  return `
<g transform="rotate(-14 50 58)">
<rect x="22" y="54" width="56" height="8" rx="3" fill="${C.grey}" ${OUT}/>
<path d="M26 56.4 H74" stroke="#fff" stroke-width="1.6" opacity=".7" stroke-linecap="round"/>
<rect x="8.6" y="53.4" width="6.4" height="9.2" rx="2" fill="${C.grey}" ${OUT}/>
<rect x="85" y="53.4" width="6.4" height="9.2" rx="2" fill="${C.grey}" ${OUT}/>
${plate(12.6, 9, 30, C.red, C.redD)}${plate(20.6, 11.4, 44, C.red, C.redD)}
${plate(78.4, 9, 30, C.red, C.redD)}${plate(68, 11.4, 44, C.red, C.redD)}
<path d="M22.6 41 V51 M70 41 V51" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
${ribbonBow(50, 53.6, 0.86, C.green, C.greenD, 14)}
</g>
`;
}

// ---------------------------------------------------------------- 20 · Geschenk
function gift() {
  return `
<rect x="21" y="50" width="58" height="42" rx="3.4" fill="${C.teal}" ${OUT}/>
<path d="M64 52 H76.6 V88 C76.6 89.6 75.6 90.4 74 90.4 H64Z" fill="${C.tealD}" opacity=".6"/>
<rect x="44.5" y="50" width="11" height="42" fill="${C.gold}" ${OUT}/>
<rect x="16" y="39" width="68" height="13" rx="3.4" fill="${C.teal}" ${OUT}/>
<rect x="44.5" y="39" width="11" height="13" fill="${C.gold}" ${OUT}/>
<path d="M27 66 Q31 62.6 35 66" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
${eye(66, 65.6, 3)}
<path d="M38 74 C44 80 56 80 62 74" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
<path d="M52 77.6 C52 83 58 84 58.4 78.6 C58.4 77.4 56 76.6 52 77.6Z" fill="${C.pink}" ${IN}/>
${cheek(28, 73, 3)}${cheek(72, 73, 3)}
${hi(23, 44, 3, 1.4, -10)}
${ribbonBow(50, 34, 0.9, C.gold, C.goldD)}
`;
}

// ---------------------------------------------------------------- 23 · Kakaotasse
function cocoa() {
  const mug = `M22 44 L68 44 L66 82 C65.6 88 61 91 55 91 L35 91 C29 91 24.4 88 24 82Z`;
  const cream = `M21 46 C16.4 44.6 16 37.6 21.6 36.4 C20.6 30.4 26.4 27 31.4 29.4 C32.4 23.2 39.4 20.4 44.6 23.4 C46.6 18.6 53.6 17.8 56.4 22 C60.6 20 66.4 23.4 65 29 C70.4 29 73.4 35 70 38.6 C73.6 41.6 71.6 46.4 67 46.4Z`;
  const steam = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="5.2" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`;
  const cube = (x, y, rot, fill, top) => `<g transform="translate(${x} ${y}) rotate(${rot})">
<rect x="-4.4" y="-4.4" width="8.8" height="8.8" rx="2" fill="${fill}" ${IN}/>
<path d="M-3.4 -2.6 H3.4" stroke="${top}" stroke-width="1.6" stroke-linecap="round"/></g>`;
  return `
${steam('M24.6 27 C21 23 26.4 20.4 23.4 16.4')}
<path d="M66 54 C80 52 84 62 80 72 C77 79 70 80 65 78" fill="none" stroke="${INK}" stroke-width="10.4" stroke-linecap="round"/>
<path d="M66 54 C80 52 84 62 80 72 C77 79 70 80 65 78" fill="none" stroke="${C.red}" stroke-width="4.4" stroke-linecap="round"/>
<path d="${mug}" fill="${C.red}" ${OUT}/>
<path d="M58 46 L66 46 L64.2 82 C64 86.6 60 89.4 55 89.4 L50 89.4 C56 86 58.4 80 58 70Z" fill="${C.redD}" opacity=".55"/>
<path d="M24 50 C34 52.6 56 52.6 67.4 50" fill="none" stroke="${C.white}" stroke-width="3" opacity=".9"/>
<path d="M24.6 84 C34 86 56 86 65.6 84" fill="none" stroke="${C.white}" stroke-width="3" opacity=".9"/>
<path d="${mug}" fill="none" ${OUT}/>
<path d="${cream}" fill="${C.white}" ${OUT}/>
<path d="M22 44.6 C30 43 36 46 44 43.4 C52 46 60 42.6 67 44.6 M27 37 C32 39 38 38 42 35.6 M47 33 C52 35 58 34 62 31" fill="none" stroke="${C.snowShade}" stroke-width="2" stroke-linecap="round"/>
${cube(28, 33, -16, C.pink, '#ffc4cf')}${cube(57.4, 29.4, 14, C.white, C.snowShade)}${cube(44, 38.6, 6, '#ffd0d8', '#fff')}
<path d="M47.6 22.6 C49.6 21 51.6 18.6 51.6 16.6" fill="none" stroke="${C.snowShade}" stroke-width="2" stroke-linecap="round"/>
<path d="M33 66 Q36 62.6 39 66 M51 66 Q54 62.6 57 66" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
${cheek(31.6, 71, 3)}${cheek(58.4, 71, 3)}
${smile(45, 71, 6, 2)}
${hi(28, 58, 3, 1.4, -70)}
${holly(65, 46.6, 0.58, 0)}
`;
}

// ---------------------------------------------------------------- export
export const SET_A = {
  1: {
    name: 'Tom, die Eidechse',
    catch: 'Eidechsen',
    line: 'Tom schickt dir 🦎🦎🦎🦎🦎 – auf Eidechsisch heißt das: Tag 1, mega gemacht!',
    draw: () => ({ defs: '', body: place(tom(), [53, 7], { s: 0.9, dy: 4 }) }),
  },
  3: {
    name: 'Pfirsich',
    catch: 'Pfirsiche',
    line: 'Knackig, rund und zuckersüß – du weißt genau, wofür du hier trainierst. 🍑',
    draw: () => ({ defs: '', body: place(peach(), [53, 19]) }),
  },
  4: {
    name: 'Gans',
    catch: 'Gänse',
    line: 'Diese Weihnachtsgans landet garantiert nicht im Ofen – nur an deinem Baum.',
    draw: () => ({ defs: '', body: place(goose(), [35, 15]) }),
  },
  8: {
    name: 'Delfin',
    catch: 'Delfine',
    line: 'Perfekter Bogen! Der Delfin hat sich die Brücke bei dir abgeschaut.',
    draw: () => ({ defs: '', body: place(dolphin(), [49, 32], { s: 0.95, dx: 1.4 }) }),
  },
  9: {
    name: 'Schildkröte',
    catch: 'Schildkröten',
    line: 'Die Schildkröte weiß es längst: Wer dranbleibt, schlägt jeden Hasen.',
    draw: () => ({ defs: '', body: place(turtle(), [58, 31], { s: 0.95, dx: 1.6 }) }),
  },
  12: {
    name: 'Mini-Hantel',
    catch: 'Mini-Hanteln',
    line: 'Halbzeit! Und die einzige Hantel, die du heute nicht stemmen musst – nur aufhängen.',
    draw: () => ({ defs: '', body: place(dumbbell(), [50, 47], { s: 0.98 }) }),
  },
  20: {
    name: 'Geschenk',
    catch: 'Geschenke',
    line: 'Nur noch vier Türchen! Dieses Päckchen darfst du schon mal schütteln.',
    draw: () => ({ defs: '', body: place(gift(), [50, 26]) }),
  },
  23: {
    name: 'Kakaotasse',
    catch: 'Kakaotassen',
    line: 'Morgen ist Heiligabend – heute gibt’s Kakao mit extra Sahne. Verdient!',
    draw: () => ({ defs: '', body: place(cocoa(), [51.2, 15.4], { dy: 2.6 }) }),
  },
};
