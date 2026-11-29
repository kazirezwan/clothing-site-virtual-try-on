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

// ---------------------------------------------------------------------------
import { buildRig, garmentRows, mapPoint, affineFromTriangles, OneEuro, sleeveLine, RIG_TUNING } from '../src/tryon/rig.js';

describe('affineFromTriangles', () => {
  it('maps the three source corners exactly onto the destination', () => {
    const s = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 50 }];
    const d = [{ x: 10, y: 20 }, { x: 210, y: 40 }, { x: 0, y: 120 }];
    const m = affineFromTriangles(s, d);
    const apply = (p) => ({ x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f });
    s.forEach((p, i) => {
      expect(apply(p).x).toBeCloseTo(d[i].x, 6);
      expect(apply(p).y).toBeCloseTo(d[i].y, 6);
    });
  });
  it('returns null for a degenerate triangle', () => {
    expect(affineFromTriangles([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }], [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }])).toBeNull();
  });
});

describe('buildRig', () => {
  it('needs both shoulders', () => {
    expect(buildRig(pose({ rs: { x: 0.4, y: 0.3 }, ls: { x: 0.6, y: 0.3 }, v: 0.1 }), frame)).toBeNull();
  });
  it('estimates the hips when they are out of view', () => {
    const rig = buildRig(pose({ rs: { x: 0.4, y: 0.3 }, ls: { x: 0.6, y: 0.3 } }), frame);
    expect(rig.hipsEstimated).toBe(true);
    expect(rig.hMid.y).toBeCloseTo(300 + 200 * 1.55, 5);
    expect(rig.hMid.x).toBeCloseTo(500, 5);
  });
  it('uses real hips when visible', () => {
    const rig = buildRig(pose({ rs: { x: 0.4, y: 0.3 }, ls: { x: 0.6, y: 0.3 }, rh: { x: 0.44, y: 0.7 }, lh: { x: 0.56, y: 0.7 } }), frame);
    expect(rig.hipsEstimated).toBe(false);
    expect(rig.L.h.x).toBeCloseTo(440, 5);
  });
});

describe('garmentRows / mapPoint', () => {
  const rig = buildRig(pose({ rs: { x: 0.4, y: 0.3 }, ls: { x: 0.6, y: 0.3 }, rh: { x: 0.44, y: 0.6 }, lh: { x: 0.56, y: 0.6 } }), frame);
  const rows = garmentRows(rig, 'tee');

  it('puts the shoulder seams just outside the shoulder joints', () => {
    const left = mapPoint(rows, 130, 90);
    const right = mapPoint(rows, 270, 90);
    const span = right.x - left.x;
    expect(span).toBeCloseTo(200 * RIG_TUNING.tee.sw, 5);
    expect(left.x).toBeLessThan(400);
    expect(right.x).toBeGreaterThan(600);
    expect((left.x + right.x) / 2).toBeCloseTo(500, 5);
  });

  it('puts the garment hip line on the body hip line', () => {
    const hip = mapPoint(rows, 200, 330);
    expect(hip.y).toBeCloseTo(600, 5);
    expect(hip.x).toBeCloseTo(500, 5);
  });

  it('follows a leaning body (hips shifted sideways)', () => {
    const lean = buildRig(pose({ rs: { x: 0.4, y: 0.3 }, ls: { x: 0.6, y: 0.3 }, rh: { x: 0.54, y: 0.6 }, lh: { x: 0.66, y: 0.6 } }), frame);
    const r = garmentRows(lean, 'tee');
    expect(mapPoint(r, 200, 330).x).toBeCloseTo(600, 5);
    expect(mapPoint(r, 200, 90).x).toBeCloseTo(500, 5);
  });

  it('keeps loose cuts from tapering to the hip joints', () => {
    const shoulderSpan = mapPoint(rows, 270, 90).x - mapPoint(rows, 130, 90).x;
    const hipSpan = mapPoint(rows, 275, 330).x - mapPoint(rows, 125, 330).x;
    expect(hipSpan).toBeGreaterThanOrEqual(shoulderSpan * RIG_TUNING.tee.loose * 0.99);
  });
});

describe('sleeveLine', () => {
  it('follows a raised arm when elbow and wrist are visible', () => {
    const lm = pose({ rs: { x: 0.4, y: 0.3 }, ls: { x: 0.6, y: 0.3 } });
    lm[14] = { x: 0.3, y: 0.2, visibility: 0.9 }; // right elbow up and out (image-left)
    lm[16] = { x: 0.25, y: 0.1, visibility: 0.9 };
    const rig = buildRig(lm, frame);
    const line = sleeveLine(rig, garmentRows(rig, 'longsleeve'), 'L', 'longsleeve');
    expect(line.elbow).toEqual({ x: 300, y: 200 });
    expect(line.wrist.y).toBeLessThan(line.elbow.y);
    expect(line.kind).toBe('long');
  });
  it('hangs down and outward when the arm is not visible', () => {
    const rig = buildRig(pose({ rs: { x: 0.4, y: 0.3 }, ls: { x: 0.6, y: 0.3 } }), frame);
    const line = sleeveLine(rig, garmentRows(rig, 'tee'), 'R', 'tee');
    expect(line.elbow.y).toBeGreaterThan(300);
    expect(line.elbow.x).toBeGreaterThan(600);
  });
});

describe('OneEuro', () => {
  it('smooths jitter when still and follows quickly when moving', () => {
    const f = new OneEuro();
    let t = 0;
    let out = 0;
    // jitter of ±3px around 100 at 30 fps
    const still = [];
    for (let i = 0; i < 60; i++) {
      t += 1 / 30;
      out = f.filter(100 + (i % 2 ? 3 : -3), t);
      if (i > 20) still.push(out);
    }
    const spread = Math.max(...still) - Math.min(...still);
    expect(spread).toBeLessThan(3); // raw spread is 6
    // fast move to 400
    for (let i = 0; i < 6; i++) {
      t += 1 / 30;
      out = f.filter(400, t);
    }
    expect(out).toBeGreaterThan(330);
  });
});
