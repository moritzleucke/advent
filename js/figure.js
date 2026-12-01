// Animated exercise pictogram renderer.
// A pose is { frames: [jointMap, jointMap?, ...], tempo?: number, props?: [...] }
// jointMap: { head, neck, hip, elbowN, handN, elbowF, handF, kneeN, footN, kneeF, footF, toeN?, toeF? }
// each joint is [x, y] in a 200 x 120 viewBox (side view, ground/mat at y = 112).
// "N" = near limb (drawn solid), "F" = far limb (drawn faded, behind the body).
// props: { type: 'wall', x } | { type: 'box', x, y, w, h } (couch / step)

const NS = 'http://www.w3.org/2000/svg';

const SEGMENTS = [
  ['neck', 'elbowF', 'far', 6], ['elbowF', 'handF', 'far', 6],
  ['hip', 'kneeF', 'far', 7], ['kneeF', 'footF', 'far', 7], ['footF', 'toeF', 'far', 5],
  ['neck', 'hip', 'body', 10],
  ['hip', 'kneeN', 'near', 7], ['kneeN', 'footN', 'near', 7], ['footN', 'toeN', 'near', 5],
  ['neck', 'elbowN', 'near', 6], ['elbowN', 'handN', 'near', 6],
];

const HOLD = 350; // ms resting on each key frame
const MOVE = 800; // ms tween between key frames

const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(name, attrs = {}) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

const ease = (u) => 0.5 - 0.5 * Math.cos(Math.PI * u);

function lerpFrames(a, b, u) {
  const out = {};
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const p = a[k] || b[k];
    const q = b[k] || a[k];
    out[k] = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
  }
  return out;
}

// ping-pong sequence of frame indices: 0,1,..,n-1,n-2,..,1
function sequence(n) {
  if (n <= 1) return [0];
  const seq = [];
  for (let i = 0; i < n; i++) seq.push(i);
  for (let i = n - 2; i >= 1; i--) seq.push(i);
  return seq;
}

export function frameAt(pose, ms) {
  const frames = pose.frames;
  if (frames.length === 1) return frames[0];
  const tempo = pose.tempo || 1;
  const hold = HOLD * tempo;
  const move = MOVE * tempo;
  const seq = sequence(frames.length);
  const step = hold + move;
  const total = step * seq.length;
  const t = ((ms % total) + total) % total;
  const i = Math.floor(t / step);
  const within = t - i * step;
  const from = frames[seq[i]];
  const to = frames[seq[(i + 1) % seq.length]];
  if (within < hold) return from;
  return lerpFrames(from, to, ease((within - hold) / move));
}

/**
 * Create an (optionally animated) figure.
 * @returns {{ el: SVGSVGElement, play(): void, stop(): void, setPose(pose): void }}
 */
export function createFigure(pose, { animate = true, label = '' } = {}) {
  const svg = el('svg', {
    viewBox: '0 0 200 120',
    class: 'fig',
    role: 'img',
    'aria-label': label || 'Übungsdarstellung',
  });
  const props = el('g', { class: 'fig-props' });
  const mat = el('line', { x1: 8, y1: 114, x2: 192, y2: 114, class: 'fig-mat' });
  svg.append(mat, props);

  const segEls = SEGMENTS.map(([, , layer, w]) => {
    const line = el('line', { class: `fig-seg fig-${layer}`, 'stroke-width': w });
    return line;
  });
  const head = el('circle', { r: 8.5, class: 'fig-head' });
  const glute = el('circle', { r: 5.5, class: 'fig-glute' });

  // draw order: far limbs, body, head, near limbs, glute marker on top
  const far = segEls.filter((_, i) => SEGMENTS[i][2] === 'far');
  const body = segEls.filter((_, i) => SEGMENTS[i][2] === 'body');
  const near = segEls.filter((_, i) => SEGMENTS[i][2] === 'near');
  svg.append(...far, ...body, head, ...near, glute);

  let current = pose;
  let raf = 0;
  let start = 0;

  function drawProps() {
    props.replaceChildren();
    for (const p of current.props || []) {
      if (p.type === 'wall') {
        props.append(el('line', { x1: p.x, y1: 6, x2: p.x, y2: 114, class: 'fig-prop' }));
      } else if (p.type === 'box') {
        props.append(el('rect', { x: p.x, y: p.y, width: p.w, height: p.h, rx: 4, class: 'fig-prop-box' }));
      }
    }
  }

  function draw(f) {
    SEGMENTS.forEach(([a, b], i) => {
      const line = segEls[i];
      if (!f[a] || !f[b]) {
        line.setAttribute('visibility', 'hidden');
        return;
      }
      line.removeAttribute('visibility');
      line.setAttribute('x1', f[a][0].toFixed(1));
      line.setAttribute('y1', f[a][1].toFixed(1));
      line.setAttribute('x2', f[b][0].toFixed(1));
      line.setAttribute('y2', f[b][1].toFixed(1));
    });
    head.setAttribute('cx', f.head[0].toFixed(1));
    head.setAttribute('cy', f.head[1].toFixed(1));
    glute.setAttribute('cx', f.hip[0].toFixed(1));
    glute.setAttribute('cy', f.hip[1].toFixed(1));
  }

  function tick(now) {
    if (!svg.isConnected) { raf = 0; return; }
    if (!start) start = now;
    draw(frameAt(current, now - start));
    raf = requestAnimationFrame(tick);
  }

  const api = {
    el: svg,
    play() {
      if (raf || current.frames.length < 2 || reducedMotion()) return;
      start = 0;
      raf = requestAnimationFrame(tick);
    },
    stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      draw(current.frames[0]);
    },
    setPose(next) {
      current = next;
      drawProps();
      draw(current.frames[0]);
      if (raf) { start = 0; }
    },
  };

  drawProps();
  draw(current.frames[0]);
  if (animate) {
    // start once attached to the DOM
    queueMicrotask(() => requestAnimationFrame(() => api.play()));
  }
  return api;
}
