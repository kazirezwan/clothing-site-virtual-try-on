// Geometry for placing a garment on a detected body.
//
// MediaPipe Pose landmark indices (normalised x, y in [0, 1] of the frame):
//   11 left shoulder, 12 right shoulder, 23 left hip, 24 right hip
// "left"/"right" are the person's own sides. In an unmirrored camera frame the
// person's right shoulder (12) appears on the image-left side.

import { GARMENT_ANCHORS } from '../garments.js';

export const LM = { L_SHOULDER: 11, R_SHOULDER: 12, L_HIP: 23, R_HIP: 24 };

const vis = (p) => (p && (p.visibility ?? 1)) || 0;

/** Average of two points. */
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Per-type tuning: how much wider than the shoulder joints the garment's
 * shoulder seams sit, and how far the neckline is lifted above the joints.
 */
export const TYPE_TUNING = {
  tee: { widen: 1.28, lift: 0.1 },
  tank: { widen: 1.18, lift: 0.12 },
  longsleeve: { widen: 1.26, lift: 0.1 },
  sweater: { widen: 1.3, lift: 0.1 },
  hoodie: { widen: 1.34, lift: 0.12 },
  shirt: { widen: 1.28, lift: 0.1 },
  jacket: { widen: 1.38, lift: 0.1 },
  dress: { widen: 1.24, lift: 0.1 },
};

/**
 * Compute where to draw the garment.
 * @param landmarks array of normalised landmarks (MediaPipe order)
 * @param frame {width, height} in pixels
 * @param opts {type, scale (user multiplier), offsetY (fraction of shoulder width), minVisibility}
 * @returns null when the shoulders are not reliably visible, otherwise
 *          {x, y, angle, sx, sy, shoulderPx, hasHips}
 */
export function computePlacement(landmarks, frame, opts = {}) {
  const { type = 'tee', scale = 1, offsetY = 0, minVisibility = 0.5 } = opts;
  if (!landmarks || landmarks.length < 25) return null;
  const ls = landmarks[LM.L_SHOULDER];
  const rs = landmarks[LM.R_SHOULDER];
  if (vis(ls) < minVisibility || vis(rs) < minVisibility) return null;

  const px = (p) => ({ x: p.x * frame.width, y: p.y * frame.height });
  // Image-left / image-right in the unmirrored frame.
  let a = px(rs);
  let b = px(ls);
  if (a.x > b.x) [a, b] = [b, a]; // person facing away or crossed arms: keep order stable

  const shoulderPx = dist(a, b);
  if (shoulderPx < 8) return null;

  const tune = TYPE_TUNING[type] || TYPE_TUNING.tee;
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const sx = ((shoulderPx * tune.widen) / GARMENT_ANCHORS.shoulderWidth) * scale;

  // Vertical stretch from the torso length if hips are visible.
  let sy = sx;
  const lh = landmarks[LM.L_HIP];
  const rh = landmarks[LM.R_HIP];
  const hasHips = vis(lh) >= minVisibility && vis(rh) >= minVisibility;
  if (hasHips) {
    const torsoPx = dist(mid(a, b), mid(px(lh), px(rh)));
    const garmentTorso = GARMENT_ANCHORS.hipY - GARMENT_ANCHORS.shoulderMid.y;
    const fromTorso = ((torsoPx * 1.05) / garmentTorso) * scale;
    // Keep proportions believable: allow the body to stretch the garment a bit.
    sy = clamp(fromTorso, sx * 0.85, sx * 1.35);
  }

  const m = mid(a, b);
  // Lift the neckline above the joint line, along the body's "up" direction.
  const lift = shoulderPx * tune.lift - offsetY * shoulderPx;
  const up = { x: Math.sin(angle), y: -Math.cos(angle) };
  return {
    x: m.x + up.x * lift,
    y: m.y + up.y * lift,
    angle,
    sx,
    sy,
    shoulderPx,
    hasHips,
  };
}

export function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

/** Exponential smoothing of placements to stop the overlay jittering. */
export function smoothPlacement(prev, next, alpha = 0.35) {
  if (!prev) return next;
  if (!next) return prev;
  const lerp = (p, n) => p + (n - p) * alpha;
  // Interpolate angles via the shortest arc.
  let da = next.angle - prev.angle;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  return {
    ...next,
    x: lerp(prev.x, next.x),
    y: lerp(prev.y, next.y),
    sx: lerp(prev.sx, next.sx),
    sy: lerp(prev.sy, next.sy),
    angle: prev.angle + da * alpha,
  };
}

/** Draw the garment image with a placement onto a 2D context. */
export function drawGarment(ctx, img, placement, opacity = 1) {
  const { shoulderMid } = GARMENT_ANCHORS;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.translate(placement.x, placement.y);
  ctx.rotate(placement.angle);
  ctx.scale(placement.sx, placement.sy);
  ctx.drawImage(img, -shoulderMid.x, -shoulderMid.y, img.width || 400, img.height || 500);
  ctx.restore();
}
