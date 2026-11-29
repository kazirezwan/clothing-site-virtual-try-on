// Body-rigged garment rendering.
//
// Instead of placing one rigid picture, the garment is split into:
//   * a torso, warped piece-by-piece (piecewise affine) so it follows the
//     shoulder line, the hip line, leaning and twisting, and
//   * sleeves, drawn along the upper arm and forearm so they bend with the
//     elbows.
//
// MediaPipe Pose indices: 11/12 shoulders, 13/14 elbows, 15/16 wrists,
// 23/24 hips (odd = person's left). In an unmirrored frame the person's right
// side (even indices) is on the image-left.

import { patternColors } from '../garments.js';
import { shade } from '../lib/color.js';

const SRC_SHOULDER_Y = 90;
const SRC_HIP_Y = 330;
const SRC_HEM_Y = 500;
const SRC_SHOULDER_SPAN = 140; // seam to seam in SVG units
const SRC_HIP_SPAN = 150; // torso width at the hip line in SVG units
const SRC_CX = 200;

/**
 * Per-garment fit:
 *  sw  garment shoulder seams vs. shoulder joints
 *  hw  garment hip width vs. hip joints (hip joints sit well inside the body)
 *  loose  minimum hip width as a fraction of the shoulder width (loose cuts hang straight)
 *  lift  neckline lift above the joint line, in shoulder widths
 *  sleeve  'none' | 'cap' | 'short' | 'long';  sleeveW  sleeve width vs. garment shoulder span
 */
export const RIG_TUNING = {
  tee: { sw: 1.26, hw: 1.8, loose: 0.94, lift: 0.1, sleeve: 'short', sleeveW: 0.36 },
  tank: { sw: 1.12, hw: 1.72, loose: 0.86, lift: 0.12, sleeve: 'none', sleeveW: 0 },
  longsleeve: { sw: 1.24, hw: 1.76, loose: 0.9, lift: 0.1, sleeve: 'long', sleeveW: 0.3 },
  sweater: { sw: 1.28, hw: 1.84, loose: 0.96, lift: 0.1, sleeve: 'long', sleeveW: 0.34, cuff: true },
  hoodie: { sw: 1.32, hw: 1.9, loose: 1.0, lift: 0.12, sleeve: 'long', sleeveW: 0.37, cuff: true },
  shirt: { sw: 1.26, hw: 1.78, loose: 0.92, lift: 0.1, sleeve: 'long', sleeveW: 0.31, cuff: true },
  jacket: { sw: 1.36, hw: 1.94, loose: 1.02, lift: 0.1, sleeve: 'long', sleeveW: 0.38, cuff: true },
  dress: { sw: 1.22, hw: 1.62, loose: 0.8, lift: 0.1, sleeve: 'cap', sleeveW: 0.34 },
  slipdress: { sw: 1.14, hw: 1.6, loose: 0.78, lift: 0.1, sleeve: 'none', sleeveW: 0 },
  maxidress: { sw: 1.16, hw: 1.62, loose: 0.8, lift: 0.1, sleeve: 'none', sleeveW: 0 },
};

const v = {
  add: (a, b) => ({ x: a.x + b.x, y: a.y + b.y }),
  sub: (a, b) => ({ x: a.x - b.x, y: a.y - b.y }),
  mul: (a, k) => ({ x: a.x * k, y: a.y * k }),
  len: (a) => Math.hypot(a.x, a.y),
  norm: (a) => {
    const l = Math.hypot(a.x, a.y) || 1;
    return { x: a.x / l, y: a.y / l };
  },
  lerp: (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }),
  mid: (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }),
  // perpendicular pointing "down" for a left-to-right vector in image coords
  perpDown: (a) => ({ x: -a.y, y: a.x }),
  rot: (a, ang) => ({ x: a.x * Math.cos(ang) - a.y * Math.sin(ang), y: a.x * Math.sin(ang) + a.y * Math.cos(ang) }),
};
export { v as vec };

const visOf = (p) => (p ? p.visibility ?? 1 : 0);

/**
 * Turn landmarks into a body rig in pixel coordinates.
 * Returns null if the shoulders are not reliably visible.
 */
export function buildRig(landmarks, frame, { minVisibility = 0.5 } = {}) {
  if (!landmarks || landmarks.length < 25) return null;
  const px = (i) => {
    const p = landmarks[i];
    return p ? { x: p.x * frame.width, y: p.y * frame.height, ok: visOf(p) >= minVisibility } : { x: 0, y: 0, ok: false };
  };
  // Image-left side = person's right (even indices).
  let L = { s: px(12), e: px(14), w: px(16), h: px(24) };
  let R = { s: px(11), e: px(13), w: px(15), h: px(23) };
  if (!L.s.ok || !R.s.ok) return null;
  if (L.s.x > R.s.x) [L, R] = [R, L]; // facing away: keep image-left on the left

  const shoulderVec = v.sub(R.s, L.s);
  const shoulderPx = v.len(shoulderVec);
  if (shoulderPx < 8) return null;
  const across = v.norm(shoulderVec);
  const down = v.perpDown(across);
  const sMid = v.mid(L.s, R.s);

  // Hips: use them when visible, otherwise estimate from typical proportions.
  let hipsEstimated = false;
  if (!(L.h.ok && R.h.ok)) {
    hipsEstimated = true;
    const hMid = v.add(sMid, v.mul(down, shoulderPx * 1.55));
    L.h = { ...v.sub(hMid, v.mul(across, shoulderPx * 0.4)), ok: false };
    R.h = { ...v.add(hMid, v.mul(across, shoulderPx * 0.4)), ok: false };
  }

  return { L, R, shoulderPx, across, down, sMid, hMid: v.mid(L.h, R.h), hipsEstimated };
}

/**
 * Rows of the garment grid in image space. Each row maps a horizontal line of
 * the SVG (fixed y) to a centre point and a per-SVG-unit vector along the row.
 */
export function garmentRows(rig, type = 'tee', { scale = 1, offsetY = 0 } = {}) {
  const t = RIG_TUNING[type] || RIG_TUNING.tee;
  const drop = v.mul(rig.down, offsetY * rig.shoulderPx); // user height adjustment

  // Shoulder row: seams sit a little outside the shoulder joints.
  const vec1 = v.mul(v.sub(rig.R.s, rig.L.s), (t.sw * scale) / SRC_SHOULDER_SPAN);
  const unit = v.len(vec1); // pixels per SVG unit at the shoulders
  const c1 = v.add(v.add(rig.sMid, v.mul(rig.down, -rig.shoulderPx * t.lift)), drop);

  // Hip row: from the hip joints, never narrower than the cut allows.
  const hipVec = v.sub(rig.R.h, rig.L.h);
  let vec2 = v.mul(hipVec, (t.hw * scale) / SRC_HIP_SPAN);
  if (v.len(vec2) < unit * t.loose) {
    const dir = v.len(hipVec) > 1e-6 ? v.norm(hipVec) : v.norm(vec1);
    vec2 = v.mul(dir, unit * t.loose);
  }

  // Torso length: follow the body but keep the garment's proportions believable.
  let c2 = v.add(rig.hMid, drop);
  const torso = v.sub(c2, c1);
  const torsoUnits = SRC_HIP_Y - SRC_SHOULDER_Y;
  const stretch = v.len(torso) / torsoUnits / unit;
  const clamped = Math.min(1.5, Math.max(0.6, stretch));
  if (clamped !== stretch) c2 = v.add(c1, v.mul(torso, clamped / stretch));

  const down1 = v.perpDown(v.norm(vec1));
  const c0 = v.sub(c1, v.mul(down1, SRC_SHOULDER_Y * unit));
  const c3 = v.add(c2, v.mul(v.sub(c2, c1), (SRC_HEM_Y - SRC_HIP_Y) / torsoUnits));

  return [
    { y: 0, c: c0, vec: vec1 },
    { y: SRC_SHOULDER_Y, c: c1, vec: vec1 },
    { y: SRC_HIP_Y, c: c2, vec: vec2 },
    { y: SRC_HEM_Y, c: c3, vec: vec2 },
  ];
}

/** Map an SVG point into image space using the row grid. */
export function mapPoint(rows, x, y) {
  let i = 0;
  while (i < rows.length - 2 && y > rows[i + 1].y) i++;
  const a = rows[i];
  const b = rows[i + 1];
  const t = (y - a.y) / (b.y - a.y);
  const c = v.lerp(a.c, b.c, t);
  const vec = v.lerp(a.vec, b.vec, t);
  return v.add(c, v.mul(vec, x - SRC_CX));
}

/**
 * Affine transform (canvas a, b, c, d, e, f) taking triangle s onto triangle d.
 * x' = a x + c y + e,  y' = b x + d y + f
 */
export function affineFromTriangles(s, d) {
  const [p0, p1, p2] = s;
  const [q0, q1, q2] = d;
  const den = p0.x * (p1.y - p2.y) + p1.x * (p2.y - p0.y) + p2.x * (p0.y - p1.y);
  if (Math.abs(den) < 1e-9) return null;
  const a = (q0.x * (p1.y - p2.y) + q1.x * (p2.y - p0.y) + q2.x * (p0.y - p1.y)) / den;
  const b = (q0.y * (p1.y - p2.y) + q1.y * (p2.y - p0.y) + q2.y * (p0.y - p1.y)) / den;
  const c = (q0.x * (p2.x - p1.x) + q1.x * (p0.x - p2.x) + q2.x * (p1.x - p0.x)) / den;
  const dd = (q0.y * (p2.x - p1.x) + q1.y * (p0.x - p2.x) + q2.y * (p1.x - p0.x)) / den;
  const e = (q0.x * (p1.x * p2.y - p2.x * p1.y) + q1.x * (p2.x * p0.y - p0.x * p2.y) + q2.x * (p0.x * p1.y - p1.x * p0.y)) / den;
  const f = (q0.y * (p1.x * p2.y - p2.x * p1.y) + q1.y * (p2.x * p0.y - p0.x * p2.y) + q2.y * (p0.x * p1.y - p1.x * p0.y)) / den;
  return { a, b, c, d: dd, e, f };
}

function drawTriangle(ctx, img, s, d) {
  const m = affineFromTriangles(s, d);
  if (!m) return;
  // Grow the clip triangle by ~0.8px so neighbouring pieces overlap (no seams).
  const cx = (d[0].x + d[1].x + d[2].x) / 3;
  const cy = (d[0].y + d[1].y + d[2].y) / 3;
  const g = d.map((p) => {
    const dx = p.x - cx;
    const dy = p.y - cy;
    const l = Math.hypot(dx, dy) || 1;
    return { x: p.x + (dx / l) * 0.8, y: p.y + (dy / l) * 0.8 };
  });
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(g[0].x, g[0].y);
  ctx.lineTo(g[1].x, g[1].y);
  ctx.lineTo(g[2].x, g[2].y);
  ctx.closePath();
  ctx.clip();
  ctx.transform(m.a, m.b, m.c, m.d, m.e, m.f);
  ctx.drawImage(img, 0, 0, 400, 500);
  ctx.restore();
}

const COLS = [0, 100, 200, 300, 400];

/** Draw the torso image warped onto the body. */
export function drawTorso(ctx, img, rows) {
  for (let r = 0; r < rows.length - 1; r++) {
    const y0 = rows[r].y;
    const y1 = rows[r + 1].y;
    for (let k = 0; k < COLS.length - 1; k++) {
      const x0 = COLS[k];
      const x1 = COLS[k + 1];
      const s = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
      const d = s.map((p) => mapPoint(rows, p.x, p.y));
      drawTriangle(ctx, img, [s[0], s[1], s[2]], [d[0], d[1], d[2]]);
      drawTriangle(ctx, img, [s[0], s[2], s[3]], [d[0], d[2], d[3]]);
    }
  }
}

/**
 * Sleeve centre-line (root, elbow, wrist) for one side, following the arm
 * where it is visible and hanging naturally where it is not.
 */
export function sleeveLine(rig, rows, side, type) {
  const t = RIG_TUNING[type] || RIG_TUNING.tee;
  const arm = side === 'L' ? rig.L : rig.R;
  const outward = side === 'L' ? -1 : 1;
  const root = mapPoint(rows, side === 'L' ? 142 : 258, 122); // centre of the armhole
  const unit = v.len(rows[1].vec);
  const span = unit * SRC_SHOULDER_SPAN;

  const hang = v.norm(v.add(rig.down, v.mul(rig.across, outward * 0.32)));
  const upperLen = rig.shoulderPx * 0.95;
  const elbow = arm.e.ok ? { x: arm.e.x, y: arm.e.y } : v.add(arm.s, v.mul(hang, upperLen));
  const foreDir = arm.w.ok && arm.e.ok ? v.norm(v.sub(arm.w, arm.e)) : v.norm(v.sub(elbow, arm.s));
  const foreLen = arm.w.ok && arm.e.ok ? v.len(v.sub(arm.w, arm.e)) : rig.shoulderPx * 0.85;
  const wrist = v.add(elbow, v.mul(foreDir, foreLen * 0.94)); // stop just before the hand

  // Upper arm measured from the sleeve root so the sleeve meets the body.
  return { root, elbow, wrist, width: span * t.sleeveW, kind: t.sleeve, cuff: !!t.cuff };
}

function outlinePoints(points, widths) {
  // Offset a polyline on both sides with mitred joints.
  const left = [];
  const right = [];
  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const dir = v.norm(v.sub(next, prev));
    const n = { x: -dir.y, y: dir.x };
    const w = widths[i] / 2;
    left.push(v.add(points[i], v.mul(n, w)));
    right.push(v.sub(points[i], v.mul(n, w)));
  }
  return [...left, ...right.reverse()];
}

const patternCache = new Map();
function sleevePattern(ctx, color, pattern, unit, fabric) {
  if ((!pattern || pattern === 'solid') && fabric === 'denim') pattern = 'twill';
  if (!pattern || pattern === 'solid') return color;
  const key = `${color}|${pattern}`;
  let tile = patternCache.get(key);
  if (!tile) {
    const { dark, light } = patternColors(color);
    tile = document.createElement('canvas');
    const size = pattern === 'check' ? 36 : pattern === 'dots' ? 22 : pattern === 'twill' ? 6 : 24;
    tile.width = tile.height = size;
    const t = tile.getContext('2d');
    t.fillStyle = color;
    t.fillRect(0, 0, size, size);
    if (pattern === 'stripes') {
      t.fillStyle = light;
      t.fillRect(0, 0, size, 8);
    } else if (pattern === 'check') {
      t.globalAlpha = 0.35;
      t.fillStyle = dark;
      t.fillRect(0, 0, 18, 36);
      t.fillRect(0, 0, 36, 18);
    } else if (pattern === 'twill') {
      t.strokeStyle = light;
      t.globalAlpha = 0.35;
      t.lineWidth = 1.4;
      t.beginPath();
      t.moveTo(-1, 7);
      t.lineTo(7, -1);
      t.stroke();
    } else if (pattern === 'dots') {
      t.fillStyle = light;
      t.beginPath();
      t.arc(11, 11, 3.2, 0, Math.PI * 2);
      t.fill();
    }
    patternCache.set(key, tile);
  }
  const p = ctx.createPattern(tile, 'repeat');
  if (p && p.setTransform && typeof DOMMatrix !== 'undefined') p.setTransform(new DOMMatrix().scale(unit, unit));
  return p || color;
}

function shadeAcross(ctx, from, to) {
  const g = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
  g.addColorStop(0, 'rgba(0,0,0,0.26)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.08)');
  g.addColorStop(0.65, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.24)');
  return g;
}

/**
 * Draw one piece of a sleeve.
 * part 'upper': the sleeve from the shoulder (short and cap sleeves are only this)
 * part 'lower': the forearm of a long sleeve, drawn after the torso so an arm
 *               held in front of the body stays in front.
 */
export function drawSleeve(ctx, line, { color, pattern, fabric, unit }, part = 'upper') {
  if (line.kind === 'none') return;
  if (part === 'lower' && line.kind !== 'long') return;
  const w0 = line.width;
  const wElbow = w0 * 0.78;
  const wWrist = w0 * 0.6;
  let a;
  let b;
  let wa;
  let wb;
  if (part === 'lower') {
    [a, b, wa, wb] = [line.elbow, line.wrist, wElbow, wWrist];
  } else if (line.kind === 'long') {
    [a, b, wa, wb] = [line.root, line.elbow, w0, wElbow];
  } else {
    const frac = line.kind === 'short' ? 0.45 : 0.24;
    [a, b, wa, wb] = [line.root, v.lerp(line.root, line.elbow, frac), w0, w0 * (line.kind === 'short' ? 0.88 : 0.95)];
  }
  const poly = outlinePoints([a, b], [wa, wb]);
  const { outline, cuff } = patternColors(color);
  const fill = sleevePattern(ctx, color, pattern, unit, fabric);
  const dir = v.norm(v.sub(b, a));
  const n = { x: -dir.y, y: dir.x };

  const edgeA = v.add(a, v.mul(n, wa / 2));
  const edgeB = v.sub(a, v.mul(n, wa / 2));
  const shading = shadeAcross(ctx, edgeA, edgeB);
  const stroke = () => {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1, unit * 2);
    ctx.strokeStyle = outline;
    ctx.stroke();
  };

  ctx.save();
  // Rounded joint: a shoulder cap (outlined) or an elbow (no outline, so the
  // forearm blends into the upper sleeve).
  ctx.beginPath();
  ctx.arc(a.x, a.y, wa / 2, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = shading;
  ctx.fill();
  if (part === 'upper') stroke();

  // Tapered tube: poly is [startLeft, endLeft, endRight, startRight].
  ctx.beginPath();
  poly.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = shading;
  ctx.fill();
  // Outline the two long edges and the far end, but not the joint end.
  ctx.beginPath();
  ctx.moveTo(poly[0].x, poly[0].y);
  ctx.lineTo(poly[1].x, poly[1].y);
  ctx.lineTo(poly[2].x, poly[2].y);
  ctx.lineTo(poly[3].x, poly[3].y);
  stroke();

  if (line.cuff && part === 'lower') {
    const cuffStart = v.lerp(b, a, 0.14);
    const cuffPoly = outlinePoints([cuffStart, b], [wb * 1.02, wb * 1.02]);
    ctx.beginPath();
    cuffPoly.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fillStyle = cuff;
    ctx.globalAlpha = 0.85;
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Draw the whole rigged garment onto ctx (already in frame coordinates).
 * opts: {type, color, pattern, scale, offsetY}
 */
export function drawRiggedGarment(ctx, torsoImg, rig, opts) {
  const rows = garmentRows(rig, opts.type, opts);
  const unit = v.len(rows[1].vec);
  const style = { color: opts.color, pattern: opts.pattern, fabric: opts.fabric, unit };
  const lines = ['L', 'R'].map((side) => sleeveLine(rig, rows, side, opts.type));
  // Upper sleeves first, so the torso's armholes sit neatly over the sleeve
  // tops; forearms last, so arms held in front of the body stay in front.
  lines.forEach((l) => drawSleeve(ctx, l, style, 'upper'));
  drawTorso(ctx, torsoImg, rows);
  lines.forEach((l) => drawSleeve(ctx, l, style, 'lower'));
  return rows;
}

// ---------------------------------------------------------------------------
// One Euro filter (Casiez et al., CHI 2012): little smoothing when you move
// fast (low lag), strong smoothing when you hold still (low jitter).

class LowPass {
  constructor() {
    this.y = null;
  }
  filter(x, alpha) {
    this.y = this.y === null ? x : alpha * x + (1 - alpha) * this.y;
    return this.y;
  }
}

export class OneEuro {
  constructor({ minCutoff = 1.4, beta = 0.012, dCutoff = 1.0 } = {}) {
    Object.assign(this, { minCutoff, beta, dCutoff });
    this.x = new LowPass();
    this.dx = new LowPass();
    this.lastT = null;
    this.lastX = null;
  }
  static alpha(cutoff, dt) {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }
  filter(value, tSeconds) {
    if (this.lastT === null) {
      this.lastT = tSeconds;
      this.lastX = value;
      this.dx.filter(0, 1);
      return this.x.filter(value, 1);
    }
    const dt = Math.max(1e-3, tSeconds - this.lastT);
    this.lastT = tSeconds;
    const d = (value - this.lastX) / dt;
    this.lastX = value;
    const ed = this.dx.filter(d, OneEuro.alpha(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(ed);
    return this.x.filter(value, OneEuro.alpha(cutoff, dt));
  }
  reset() {
    this.x = new LowPass();
    this.dx = new LowPass();
    this.lastT = null;
  }
}

const TRACKED = [11, 12, 13, 14, 15, 16, 23, 24];

/** Smooths the landmarks the rig uses, in pixel units. */
export class LandmarkSmoother {
  constructor(opts) {
    this.opts = opts;
    this.filters = new Map();
  }
  smooth(landmarks, frame, tSeconds) {
    const out = landmarks.slice();
    for (const i of TRACKED) {
      const p = landmarks[i];
      if (!p) continue;
      let f = this.filters.get(i);
      if (!f) {
        f = { x: new OneEuro(this.opts), y: new OneEuro(this.opts) };
        this.filters.set(i, f);
      }
      out[i] = {
        ...p,
        x: f.x.filter(p.x * frame.width, tSeconds) / frame.width,
        y: f.y.filter(p.y * frame.height, tSeconds) / frame.height,
      };
    }
    return out;
  }
  reset() {
    this.filters.clear();
  }
}
