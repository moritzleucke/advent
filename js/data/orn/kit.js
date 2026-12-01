// Comic-sticker style kit shared by all 24 ornaments (viewBox 0 0 100 100).
//
// Style rules:
//  - Bold dark outline (INK) on every silhouette (W_OUT), thinner inner detail lines (W_IN), round caps/joins.
//  - Flat fills + ONE darker shade shape (lower/right side) + ONE small white highlight (upper/left). No photoreal gradients.
//  - Cute faces where it fits: eyes(), googly(), cheek(). Friendly, smiling, never scary (even the shark).
//  - Every ornament carries a small Christmas touch (santaHat(), holly(), scarf, lights, snow cap, bow…).
//  - The whole artwork sits inside sticker(...) → white die-cut rim + soft shadow, so it reads on cream, white, dark and pine-green.
//  - LOOP() (hanging ring + string) goes OUTSIDE sticker(), at top centre. The string ends where the object begins.
//  - Keep the artwork within x 8..92, y 14..96, visually centred, roughly the same visual weight as the other ornaments.
//  - IDs inside markup are written as `$name` (e.g. fill="url(#$g1)"); they get a unique prefix per copy. Use as few defs as possible.

export const INK = '#2b1d16';
export const W_OUT = 3;
export const W_IN = 1.8;
export const R = (n) => Math.round(n * 100) / 100;

export const C = {
  red: '#e2453c', redD: '#a9262b',
  green: '#43a05f', greenD: '#2a6e40',
  pine: '#2f7a52',
  gold: '#f5c443', goldD: '#c98f1c',
  orange: '#f39a3d', orangeD: '#c76a1e',
  pink: '#ff8fa3', pinkD: '#d9607a',
  blue: '#58b4e8', blueD: '#2f7fb8',
  navy: '#2d4f7c',
  teal: '#3fb5a6', tealD: '#23877a',
  brown: '#a8693a', brownD: '#7a4524',
  tan: '#d8a46a', tanD: '#b07a42',
  grey: '#9aa6b2', greyD: '#6c7885',
  white: '#fffdf7', snowShade: '#dfe8f0',
  cheek: '#ff7f96',
};

// Hanging loop: small gold ring at the top + string down to (toX, toY).
export const LOOP = (toX = 50, toY = 16) => `<g class="orn-loop">
<path d="M50 8.6 L${toX} ${toY}" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<path d="M50 8.6 L${toX} ${toY}" stroke="${C.gold}" stroke-width="1.1" fill="none" stroke-linecap="round"/>
<circle cx="50" cy="5.4" r="3.3" fill="none" stroke="${INK}" stroke-width="3.4"/>
<circle cx="50" cy="5.4" r="3.3" fill="none" stroke="${C.gold}" stroke-width="1.6"/>
</g>`;

// White die-cut sticker rim + soft drop shadow (defs added automatically by the assembler).
export const STICKER_DEF = `<filter id="$stk" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
<feMorphology in="SourceAlpha" operator="dilate" radius="2.4" result="grow"/>
<feGaussianBlur in="grow" stdDeviation="1.4" result="blur"/>
<feOffset in="blur" dy="1.4" result="sh"/>
<feFlood flood-color="#1a0f0a" flood-opacity=".32"/>
<feComposite in2="sh" operator="in" result="shadow"/>
<feFlood flood-color="#fffaf0"/>
<feComposite in2="grow" operator="in" result="rim"/>
<feMerge><feMergeNode in="shadow"/><feMergeNode in="rim"/><feMergeNode in="SourceGraphic"/></feMerge>
</filter>`;

export const sticker = (inner) => `<g filter="url(#$stk)">${inner}</g>`;

// Small white highlight (rotated ellipse)
export const hi = (x, y, rx = 4, ry = 2, rot = -35, op = 0.85) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${x} ${y})" fill="#fff" opacity="${op}"/>`;

// Cute eye: dark oval + glint. r ≈ 2.2–3.5
export const eye = (x, y, r = 2.8) =>
  `<ellipse cx="${x}" cy="${y}" rx="${R(r * 0.82)}" ry="${r}" fill="${INK}"/><circle cx="${R(x + r * 0.28)}" cy="${R(y - r * 0.38)}" r="${R(r * 0.34)}" fill="#fff"/>`;

// Googly eye: big white ball, outlined, pupil offset by (px, py) in units of r.
export const googly = (x, y, r = 6, px = 0.25, py = 0.2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="${W_IN}"/><circle cx="${R(x + r * px)}" cy="${R(y + r * py)}" r="${R(r * 0.48)}" fill="${INK}"/><circle cx="${R(x + r * px + r * 0.16)}" cy="${R(y + r * py - r * 0.18)}" r="${R(r * 0.14)}" fill="#fff"/>`;

export const cheek = (x, y, r = 3) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${R(r * 0.62)}" fill="${C.cheek}" opacity=".6"/>`;

export const smile = (x, y, w = 6, depth = 2.6) =>
  `<path d="M${R(x - w / 2)} ${y} Q${x} ${R(y + depth * 2)} ${R(x + w / 2)} ${y}" fill="none" stroke="${INK}" stroke-width="${W_IN}" stroke-linecap="round"/>`;

// Santa hat with its brim centred at (x, y), width ≈ 26*s, tilted by rot degrees (tip falls to the right by default; flip with s<0 is not supported — use rot).
export const santaHat = (x, y, s = 1, rot = -12) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
<path d="M-11 0 C-10 -12 -2 -20 8 -19 C14 -18.5 17 -14 18 -8 C14 -11 10 -11 8 -9 C6 -5 7 -2 9 0 Z" fill="${C.red}" stroke="${INK}" stroke-width="${W_OUT}" stroke-linejoin="round"/>
<path d="M-4 -12 C0 -16 5 -17 9 -16" fill="none" stroke="${C.redD}" stroke-width="2.4" stroke-linecap="round" opacity=".55"/>
<rect x="-13.5" y="-2.5" width="25" height="7.5" rx="3.75" fill="${C.white}" stroke="${INK}" stroke-width="${W_OUT}"/>
<circle cx="18.5" cy="-7.5" r="4.4" fill="${C.white}" stroke="${INK}" stroke-width="${W_OUT}"/>
</g>`;

// Holly sprig: two leaves + three berries centred at (x, y)
export const holly = (x, y, s = 1, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
<path d="M0 0 C-4 -2 -7 -1 -10 -4 C-10 -1 -13 0 -14 2 C-11 2 -10 5 -8 6 C-6 3 -3 3 0 0Z" fill="${C.green}" stroke="${INK}" stroke-width="${W_IN}" stroke-linejoin="round"/>
<path d="M0 0 C4 -2 7 -1 10 -4 C10 -1 13 0 14 2 C11 2 10 5 8 6 C6 3 3 3 0 0Z" fill="${C.green}" stroke="${INK}" stroke-width="${W_IN}" stroke-linejoin="round"/>
<circle cx="-2.4" cy="-1.6" r="2.6" fill="${C.red}" stroke="${INK}" stroke-width="1.4"/>
<circle cx="2.4" cy="-1.6" r="2.6" fill="${C.red}" stroke="${INK}" stroke-width="1.4"/>
<circle cx="0" cy="-4.8" r="2.6" fill="${C.red}" stroke="${INK}" stroke-width="1.4"/>
</g>`;

// Assemble a complete SVG string for an ornament definition { draw: () => ({ defs, body }) }.
// Every call yields fresh unique ids (prefix replaces `$`).
let uid = 0;
export function assemble(def, { loop = true, cls = '' } = {}) {
  const { defs = '', body } = def.draw();
  const prefix = `ok${(uid++).toString(36)}-`;
  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" class="orn ${cls}" aria-hidden="true" focusable="false"><defs>${STICKER_DEF}${defs}</defs>${body}</svg>`;
  out = out.replace(/\$(?=[a-zA-Z])/g, prefix);
  if (!loop) out = out.replace(/<g class="orn-loop">[\s\S]*?<\/g>/, '');
  return out;
}
