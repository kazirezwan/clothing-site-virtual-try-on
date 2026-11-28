import { describe, it, expect } from 'vitest';
import { computePlacement, smoothPlacement, TYPE_TUNING, LM } from '../src/tryon/fit.js';
import { GARMENT_ANCHORS } from '../src/garments.js';
import { mannequinLandmarks, MANNEQUIN } from '../src/tryon/mannequin.js';

function pose({ rs, ls, rh, lh, v = 0.99 }) {
  const lm = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
  lm[LM.R_SHOULDER] = { ...rs, visibility: v };
  lm[LM.L_SHOULDER] = { ...ls, visibility: v };
  if (rh) lm[LM.R_HIP] = { ...rh, visibility: v };
  if (lh) lm[LM.L_HIP] = { ...lh, visibility: v };
  return lm;
}

const frame = { width: 1000, height: 1000 };

describe('computePlacement', () => {
  it('returns null when shoulders are not visible', () => {
    const lm = pose({ rs: { x: 0.4, y: 0.3 }, ls: { x: 0.6, y: 0.3 }, v: 0.2 });
    expect(computePlacement(lm, frame)).toBeNull();
    expect(computePlacement(null, frame)).toBeNull();
  });

  it('scales the garment to the shoulder width', () => {
    const lm = pose({ rs: { x: 0.4, y: 0.3 }, ls: { x: 0.6, y: 0.3 } });
    const p = computePlacement(lm, frame, { type: 'tee' });
    // 200 px between joints, widened for the tee, mapped onto 140 SVG units
    expect(p.sx).toBeCloseTo((200 * TYPE_TUNING.tee.widen) / GARMENT_ANCHORS.shoulderWidth, 5);
    expect(p.angle).toBeCloseTo(0, 5);
    expect(p.x).toBeCloseTo(500, 5);
    // neckline lifted above the joint line
    expect(p.y).toBeLessThan(300);
    expect(p.hasHips).toBe(false);
    expect(p.sy).toBe(p.sx);
  });

  it('follows a tilted body', () => {
    const lm = pose({ rs: { x: 0.4, y: 0.3 }, ls: { x: 0.6, y: 0.4 } });
    const p = computePlacement(lm, frame);
    expect(p.angle).toBeCloseTo(Math.atan2(100, 200), 5);
  });

  it('stretches vertically to the torso but within limits', () => {
    const long = pose({ rs: { x: 0.4, y: 0.2 }, ls: { x: 0.6, y: 0.2 }, rh: { x: 0.42, y: 0.9 }, lh: { x: 0.58, y: 0.9 } });
    const p = computePlacement(long, frame);
    expect(p.hasHips).toBe(true);
    expect(p.sy).toBeCloseTo(p.sx * 1.35, 5); // clamped
    const short = pose({ rs: { x: 0.4, y: 0.2 }, ls: { x: 0.6, y: 0.2 }, rh: { x: 0.42, y: 0.3 }, lh: { x: 0.58, y: 0.3 } });
    const q = computePlacement(short, frame);
    expect(q.sy).toBeCloseTo(q.sx * 0.85, 5);
  });

  it('applies the user scale and height offset', () => {
    const lm = pose({ rs: { x: 0.4, y: 0.3 }, ls: { x: 0.6, y: 0.3 } });
    const base = computePlacement(lm, frame);
    const bigger = computePlacement(lm, frame, { scale: 1.2 });
    const lower = computePlacement(lm, frame, { offsetY: 0.2 });
    expect(bigger.sx).toBeCloseTo(base.sx * 1.2, 5);
    expect(lower.y).toBeGreaterThan(base.y);
  });

  it('keeps a stable order if the shoulders swap sides', () => {
    const a = computePlacement(pose({ rs: { x: 0.4, y: 0.3 }, ls: { x: 0.6, y: 0.3 } }), frame);
    const b = computePlacement(pose({ rs: { x: 0.6, y: 0.3 }, ls: { x: 0.4, y: 0.3 } }), frame);
    expect(b.angle).toBeCloseTo(a.angle, 5);
    expect(b.x).toBeCloseTo(a.x, 5);
  });

  it('places the garment on the mannequin', () => {
    const p = computePlacement(mannequinLandmarks(), MANNEQUIN, { type: 'hoodie' });
    expect(p).not.toBeNull();
    expect(p.x).toBeCloseTo(320, 5);
    expect(p.hasHips).toBe(true);
  });
});

describe('smoothPlacement', () => {
  it('moves part of the way towards the new value', () => {
    const a = { x: 0, y: 0, sx: 1, sy: 1, angle: 0 };
    const b = { x: 100, y: 50, sx: 2, sy: 2, angle: 0.5 };
    const s = smoothPlacement(a, b, 0.5);
    expect(s.x).toBe(50);
    expect(s.sx).toBe(1.5);
    expect(s.angle).toBeCloseTo(0.25, 5);
  });

  it('interpolates angles across the ±π boundary the short way', () => {
    const s = smoothPlacement({ x: 0, y: 0, sx: 1, sy: 1, angle: Math.PI - 0.1 }, { x: 0, y: 0, sx: 1, sy: 1, angle: -Math.PI + 0.1 }, 0.5);
    expect(Math.abs(Math.abs(s.angle) - Math.PI)).toBeLessThan(0.11);
  });

  it('handles missing values', () => {
    const a = { x: 1, y: 1, sx: 1, sy: 1, angle: 0 };
    expect(smoothPlacement(null, a)).toBe(a);
    expect(smoothPlacement(a, null)).toBe(a);
  });
});
