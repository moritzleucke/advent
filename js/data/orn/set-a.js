// Ornament set A (days 1, 3, 4, 8, 9, 12, 20, 23) — comic stickers built on kit.js.
import { INK, W_OUT, W_IN, C, R, LOOP, sticker, hi, eye, cheek, smile, santaHat, holly } from './kit.js';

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
// thick outlined limb along a path (same outline weight as filled shapes)
const limb = (d, w, fill) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 2 * W_OUT}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Tom from Pixar's "Hoppers", drawn after a film still: smooth mint skin, upright S-curve with a long neck,
// head tilted up/right, two big cream eyes bulging out of the crown (left pupil at you, right one off to the
// side), wide content smile, thin splayed arms, short bent legs, thick tail sweeping left and curling up.
// Christmas touch: knitted scarf at the base of the neck with one end fluttering out behind him.
// Geometry is authored in the still's own 976×976 px space and mapped into the viewBox; head and eyes are
// enlarged a little so he still reads at 30–64 px. Belly/shade are clipped to the silhouette ($tomsil).
function tom() {
  const SKIN = '#8fd08a', SKIND = '#4f9a5f', BELLY = '#d3eca6', EYEW = '#fdf8e4', SCARF = C.red, SCARFD = C.redD;
  // closed Catmull-Rom curve through pts
  const loopCurve = (pts) => {
    const n = pts.length;
    let d = `M${P(...pts[0])}`;
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += `C${P(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${P(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)} ${P(...p2)}`;
    }
    return `${d}Z`;
  };
  // Catmull-Rom resample of a control polyline (k samples per segment)
  const resample = (ctrl, k = 6) => {
    const pts = [];
    for (let i = 0; i < ctrl.length - 1; i++) {
      const p0 = ctrl[i - 1] || ctrl[i], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[i + 2] || p2;
      for (let s = 0; s < k; s++) {
        const t = s / k, t2 = t * t, t3 = t2 * t;
        pts.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
      }
    }
    pts.push(ctrl[ctrl.length - 1]);
    return pts;
  };

  // --- still (px) → viewBox. T() enlarges the head about the upper neck; eyes get an extra ER on top.
  const HS = 1.2, ER = 1.28, PIV = [560, 300];
  const T = (X, Y) => {
    if (Y >= PIV[1]) return [X, Y];
    const u = Math.min(1, (PIV[1] - Y) / 75), f = 1 + (HS - 1) * u * u * (3 - 2 * u);
    return [PIV[0] + (X - PIV[0]) * f, PIV[1] + (Y - PIV[1]) * f];
  };
  // eye balls measured on the still (L x 486–575 / y 98–166, R x 607–686 / y 98–165), centres nudged apart
  // so green skin still rises between the enlarged balls; p = pupil offset in radii, pr = pupil radius (px)
  const EYES = [
    { c: [517, 131], rx: 45, ry: 37, p: [-0.04, 0.04], pr: 16.5 },
    { c: [661, 129], rx: 40, ry: 36, p: [0.48, 0.06], pr: 15 },
  ];
  const eyeTop = Math.min(...EYES.map((e) => T(...e.c)[1] - e.ry * HS * ER));
  const BOX = { l: 36, r: 812, t: eyeTop - 4, b: 897 };
  const K = Math.min(83 / (BOX.r - BOX.l), 81.5 / (BOX.b - BOX.t));
  const OX = 50 - ((BOX.l + BOX.r) / 2) * K, OY = 14.5 - BOX.t * K;
  const V = (X, Y) => { const [a, b] = T(X, Y); return [a * K + OX, b * K + OY]; };
  const VV = (pts) => pts.map(([X, Y]) => V(X, Y));
  const k = (len) => len * K;
  const kh = (len) => len * K * HS;

  // parts sharing one merged ink outline: { d, w } stroke path, { c, r } disc, { e: [x, y, rx, ry, rot] } ellipse;
  // a part's own `wo` overrides the outline pad (thin fingers keep a slimmer rim)
  const merged = (parts, fill, wo = W_OUT) => {
    const draw = (pad0, col) => parts.map((p) => {
      const pad = pad0 && p.wo !== undefined ? p.wo : pad0;
      if (p.d) return `<path d="${p.d}" fill="none" stroke="${col}" stroke-width="${R(p.w + 2 * pad)}" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (p.c) return `<circle cx="${R(p.c[0])}" cy="${R(p.c[1])}" r="${R(p.r + pad)}" fill="${col}"/>`;
      const [x, y, rx, ry, rot = 0] = p.e;
      return `<ellipse cx="${R(x)}" cy="${R(y)}" rx="${R(rx + pad)}" ry="${R(ry + pad)}" transform="rotate(${rot} ${R(x)} ${R(y)})" fill="${col}"/>`;
    }).join('');
    return draw(wo, INK) + draw(0, fill);
  };
  // thin arm + splayed hand with round finger tips (fingers lengthened about the palm by hs)
  const arm = (centre, palm, tips, { aw = 3.4, fw = 1.1, tr = 1.15, hs = 1.42, wo = 2.1, fo = 1.75 } = {}) => {
    const pc = V(...palm);
    const parts = [{ d: curve(VV(centre)), w: aw }, { c: pc, r: 1.9 }];
    for (const t of tips) {
      const tp = V(...t), q = [pc[0] + (tp[0] - pc[0]) * hs, pc[1] + (tp[1] - pc[1]) * hs];
      parts.push({ d: `M${P(...pc)}L${P(...q)}`, w: fw, wo: fo }, { c: q, r: tr, wo: fo });
    }
    return merged(parts, SKIN, wo);
  };
  // short leg + foot with round toe pads
  const leg = (centre, foot, pads, w = 5.4) => {
    const parts = [{ d: curve(VV(centre)), w }, { e: [...V(foot[0], foot[1]), k(foot[2]), k(foot[3]), foot[4] || 0] }];
    for (const [x, y, r] of pads) parts.push({ c: V(x, y), r: k(r) });
    return merged(parts, SKIN, W_OUT);
  };

  // --- tail: thick base hidden in the body, sweeps left along the ground and curls up at the end
  const tailC = [[540, 748], [460, 748], [400, 757], [330, 762], [260, 758], [195, 748], [140, 728], [96, 698], [69, 660], [66, 618], [84, 584], [118, 561], [158, 550], [194, 549], [214, 551]];
  const tailW = [190, 186, 160, 142, 122, 106, 92, 80, 68, 58, 48, 38, 30, 25, 22];
  const tpts = resample(VV(tailC), 6);
  const tw = (t) => {
    const f = t * (tailW.length - 1), i = Math.min(tailW.length - 2, Math.floor(f)), u = f - i;
    const w = k(tailW[i] * (1 - u) + tailW[i + 1] * u);
    return t > 0.965 ? w * Math.sqrt(Math.max(0, 1 - ((t - 0.965) / 0.035) ** 2)) : w;
  };
  const tail = band(tpts, (t) => -tw(t) / 2, (t) => tw(t) / 2);
  const tailShade = band(tpts, (t) => tw(t) * 0.16, (t) => tw(t) / 2);
  // scale texture (tail only): small roof-tile arcs, fading out before the tip
  let scales = '';
  for (let i = 4; i < tpts.length - 14; i += 3) {
    const [x, y] = tpts[i], [x2, y2] = tpts[i + 1];
    const dx = x2 - x, dy = y2 - y, l = Math.hypot(dx, dy) || 1, nx = dy / l, ny = -dx / l, w = tw(i / (tpts.length - 1));
    for (const off of (i % 2 ? [0.02, 0.26] : [0.14])) {
      const cx = x + nx * w * off, cy = y + ny * w * off, r = Math.max(0.9, w * 0.12);
      scales += `M${P(cx + nx * r, cy + ny * r)}A${R(r)} ${R(r)} 0 0 1 ${P(cx - nx * r, cy - ny * r)}`;
    }
  }

  // --- head + long neck + torso as one silhouette (clockwise from the crown). The crown rises along the left
  // ball, runs hidden behind both balls with a shallow green notch between them, then drops to the snout.
  const sil = loopCurve(VV([
    [452, 144], [486, 116], [536, 100], [562, 102], [592, 108], [624, 102], [661, 98], [700, 116], [714, 148], [716, 175], [714, 200], [701, 226], [676, 245], [655, 262], [640, 281],
    [634, 312], [635, 345], [644, 376], [663, 398], [686, 419], [697, 456], [695, 512], [696, 572], [693, 632], [684, 690], [664, 738],
    [632, 778], [592, 808], [545, 832], [497, 842], [463, 834], [455, 790], [461, 720], [467, 650], [469, 580], [465, 516], [452, 472],
    [433, 436], [418, 398], [408, 350], [403, 300], [404, 256], [410, 214], [423, 184], [440, 160],
  ]));
  const belly = loopCurve(VV([[628, 272], [596, 300], [566, 365], [556, 445], [557, 535], [566, 625], [582, 712], [606, 790], [700, 820], [760, 600], [740, 380], [700, 270], [665, 262]]));
  const backShade = curve(VV([[430, 150], [405, 210], [398, 280], [404, 350], [425, 420], [458, 480], [468, 580], [466, 680], [470, 760], [520, 850]]));

  // --- limbs
  const armL = arm([[475, 452], [440, 446], [408, 459], [383, 484], [367, 515], [362, 530]], [358, 541], [[318, 534], [330, 571], [365, 584], [394, 560]]);
  const armR = arm([[662, 420], [690, 428], [716, 441], [738, 462], [752, 486], [756, 502]], [762, 512], [[800, 487], [801, 528], [772, 548], [739, 536]]);
  const legL = leg([[438, 720], [434, 780], [432, 835], [428, 862]], [419, 873, 46, 17], [[384, 879, 16], [417, 882, 17], [451, 880, 15]]);
  const legR = leg([[620, 760], [662, 775], [681, 800], [676, 835], [668, 860]], [686, 867, 44, 15], [[665, 872, 14], [695, 872, 15], [724, 867, 13]]);
  const toeCreases = [[400, 868, 401, 885], [434, 868, 434, 886], [680, 862, 680, 880], [710, 860, 710, 878]]
    .map(([a, b, c, d]) => `M${P(...V(a, b))}L${P(...V(c, d))}`).join('');

  // --- face. Only the exposed upper rims of the balls get bold ink (an underlay the head fill hides); inside
  // the skin they keep a thin rim + a soft lid crease, so the pair reads as eyes, not as glasses.
  const eyes = EYES.map((e) => {
    const [cx, cy] = V(...e.c), rx = kh(e.rx) * ER, ry = kh(e.ry) * ER;
    return { cx, cy, rx, ry, px: cx + e.p[0] * rx, py: cy + e.p[1] * ry, pr: kh(e.pr) * ER };
  });
  const EO = 1.6;
  const eyeInk = eyes.map((e) => `<ellipse cx="${R(e.cx)}" cy="${R(e.cy)}" rx="${R(e.rx + EO)}" ry="${R(e.ry + EO)}" fill="${INK}"/>`).join('');
  const creases = eyes.map((e) => `<path d="M${P(e.cx - e.rx * 0.78, e.cy + e.ry * 0.9)}Q${P(e.cx, e.cy + e.ry * 1.48)} ${P(e.cx + e.rx * 0.78, e.cy + e.ry * 0.9)}" fill="none" stroke="${SKIND}" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>`).join('');
  const balls = eyes.map((e) => `<ellipse cx="${R(e.cx)}" cy="${R(e.cy)}" rx="${R(e.rx)}" ry="${R(e.ry)}" fill="${EYEW}"/>` +
    `<path d="M${P(e.cx - e.rx * 0.8, e.cy + e.ry * 0.55)}Q${P(e.cx, e.cy + e.ry * 0.98)} ${P(e.cx + e.rx * 0.8, e.cy + e.ry * 0.55)}Q${P(e.cx, e.cy + e.ry * 1.26)} ${P(e.cx - e.rx * 0.8, e.cy + e.ry * 0.55)}Z" fill="#ebe2bf"/>` +
    `<ellipse cx="${R(e.cx)}" cy="${R(e.cy)}" rx="${R(e.rx)}" ry="${R(e.ry)}" fill="none" stroke="${INK}" stroke-width="1.3"/>` +
    `<circle cx="${R(e.px)}" cy="${R(e.py)}" r="${R(e.pr)}" fill="${INK}"/>` +
    `<circle cx="${R(e.px + e.pr * 0.34)}" cy="${R(e.py - e.pr * 0.36)}" r="${R(e.pr * 0.34)}" fill="#fff"/>`).join('');
  const smileD = curve(VV([[447, 190], [480, 207], [530, 224], [585, 231], [632, 228], [668, 220], [690, 211]]));
  const dimple = curve(VV([[438, 183], [447, 190], [452, 200]]));
  const nostrils = [[637, 196], [655, 197]].map(([x, y]) => { const [a, b] = V(x, y); return `<ellipse cx="${R(a)}" cy="${R(b)}" rx=".75" ry=".55" transform="rotate(20 ${R(a)} ${R(b)})" fill="${INK}"/>`; }).join('');

  // --- Christmas: red/white knitted scarf at the base of the long neck (neck + eyes stay free), one fringed end
  // fluttering out to the back-left
  const scarfBand = loopCurve(VV([[394, 334], [460, 349], [530, 356], [600, 352], [652, 336], [664, 368], [658, 404], [600, 420], [530, 424], [460, 417], [398, 401], [386, 366]]));
  const scarfEnd = `M${P(...V(424, 350))}C${P(...V(392, 342))} ${P(...V(362, 342))} ${P(...V(338, 354))}C${P(...V(320, 363))} ${P(...V(300, 364))} ${P(...V(280, 356))}`
    + `L${P(...V(284, 420))}C${P(...V(304, 428))} ${P(...V(326, 424))} ${P(...V(346, 413))}C${P(...V(370, 400))} ${P(...V(398, 404))} ${P(...V(424, 410))}Z`;
  const stripesBand = [[[468, 352], [466, 418]], [[540, 357], [540, 424]], [[612, 350], [616, 416]]].map((s) => curve(VV(s))).join('');
  const stripesEnd = [[[372, 343], [376, 405]], [[322, 362], [326, 426]]].map((s) => curve(VV(s))).join('');
  const knit = [[430, 384], [503, 390], [576, 390], [640, 380]].map(([x, y]) => { const [a, b] = V(x, y); return `M${P(a - 1.2, b - 0.6)}l1.2 1.3 1.2 -1.3`; }).join('');
  const fringe = [[282, 366, 262, 364], [283, 386, 263, 388], [284, 406, 264, 411]]
    .map(([a, b, c, d]) => `M${P(...V(a, b))}L${P(...V(c, d))}`).join('');

  return `
<clipPath id="$tomsil"><path d="${sil}"/></clipPath>
<path d="${tail}" fill="${SKIN}" ${OUT}/>
<path d="${tailShade}" fill="${SKIND}" opacity=".45"/>
<path d="${scales}" fill="none" stroke="${SKIND}" stroke-width="1" stroke-linecap="round" opacity=".55"/>
${hi(...V(120, 600), 2.2, 0.9, -60, 0.75)}
<path d="${tail}" fill="none" ${OUT}/>
${legL}${legR}
<path d="${toeCreases}" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
${armL}${armR}
${eyeInk}
<path d="${sil}" fill="${SKIN}"/>
<g clip-path="url(#$tomsil)">
<path d="${belly}" fill="${BELLY}"/>
<path d="${backShade}" fill="none" stroke="${SKIND}" stroke-width="${R(k(70))}" stroke-linecap="round" opacity=".45"/>
</g>
<path d="${sil}" fill="none" ${OUT}/>
${balls}
<g clip-path="url(#$tomsil)">${creases}</g>
${hi(...V(452, 240), 2.2, 0.9, -72)}
<path d="${smileD}" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
<path d="${dimple}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
${nostrils}
<path d="${fringe}" fill="none" ${IN}/>
<path d="${scarfEnd}" fill="${SCARF}"/>
<path d="${stripesEnd}" fill="none" stroke="${C.white}" stroke-width="2"/>
<path d="${scarfEnd}" fill="none" ${OUT}/>
<path d="${scarfBand}" fill="${SCARF}"/>
<path d="${stripesBand}" fill="none" stroke="${C.white}" stroke-width="2.2"/>
<path d="${knit}" fill="none" stroke="${SCARFD}" stroke-width=".8" stroke-linecap="round" stroke-linejoin="round" opacity=".7"/>
<path d="${scarfBand}" fill="none" ${OUT}/>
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
    draw: () => ({ defs: '', body: place(tom(), [66.5, 18.29], { s: 0.945, dx: -0.8, dy: -1.15 }) }),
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
    line: 'Halbzeit! Die einzige Hantel in diesem Kalender – und die musst du nur aufhängen.',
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
