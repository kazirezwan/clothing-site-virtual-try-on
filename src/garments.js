// Procedural garment artwork.
//
// Every garment is drawn front-facing in a 400 x 500 box. The same SVG is used
// for product photos in the shop and as the overlay in the virtual try-on, so
// the try-on needs to know where the garment's shoulders and hem sit. Those
// anchor points are exported as GARMENT_ANCHORS.

import { shade, luminance } from './lib/color.js';

export const VIEWBOX = { width: 400, height: 500 };

/**
 * Anchor points in SVG units. `left`/`right` are the shoulder seams as seen
 * in the picture (image-left / image-right). `hem` is the y coordinate of the
 * bottom edge at the centre line, used to stretch the garment to the torso.
 */
export const GARMENT_ANCHORS = {
  shoulderLeft: { x: 130, y: 90 },
  shoulderRight: { x: 270, y: 90 },
  get shoulderMid() {
    return { x: (this.shoulderLeft.x + this.shoulderRight.x) / 2, y: this.shoulderLeft.y };
  },
  get shoulderWidth() {
    return this.shoulderRight.x - this.shoulderLeft.x;
  },
  // Approximate hip line for tops; dresses extend further.
  hipY: 330,
};

const BODY = {
  tee: 'M165,70 Q200,104 235,70 L270,88 L336,134 L311,186 L273,161 L276,360 Q200,372 124,360 L127,161 L89,186 L64,134 L130,88 Z',
  tank: 'M168,64 Q200,112 232,64 L262,80 Q256,132 270,168 L274,360 Q200,372 126,360 L130,168 Q144,132 138,80 Z',
  long: 'M165,70 Q200,104 235,70 L270,88 Q322,108 344,190 L374,334 L338,343 L303,206 L276,176 L278,362 Q200,374 122,362 L124,176 L97,206 L62,343 L26,334 L56,190 Q78,108 130,88 Z',
  jacket: 'M168,66 L200,128 L232,66 L272,86 Q326,106 348,190 L378,338 L340,347 L305,208 L280,180 L284,374 Q200,384 116,374 L120,180 L95,208 L60,347 L22,338 L52,190 Q74,106 128,86 Z',
  dress: 'M165,70 Q200,100 235,70 L270,88 L302,118 L284,142 L268,132 Q262,182 254,226 L322,478 Q200,498 78,478 L146,226 Q138,182 132,132 L116,142 L98,118 L130,88 Z',
  // V-neck slip with a soft handkerchief hem
  slip: 'M150,122 L200,178 L250,122 Q264,170 256,232 L264,300 L334,468 Q314,478 292,470 Q266,492 236,480 Q204,500 170,484 Q140,494 112,476 Q90,482 66,468 L136,300 L144,232 Q136,170 150,122 Z',
  // Square neck, ruched bodice, two gathered tiers
  maxi: 'M150,112 L250,112 L257,150 Q259,186 252,216 L292,360 L332,488 Q200,506 68,488 L108,360 L148,216 Q141,186 143,150 Z',
};

// Torso-only outlines (no sleeves) for the rigged try-on: the sleeves are
// drawn separately so they can follow the arms.
const TORSO = {
  tee: 'M165,70 Q200,104 235,70 L270,88 Q284,124 276,170 L278,362 Q200,374 122,362 L124,170 Q116,124 130,88 Z',
  tank: BODY.tank,
  long: 'M165,70 Q200,104 235,70 L270,88 Q284,124 276,170 L278,362 Q200,374 122,362 L124,170 Q116,124 130,88 Z',
  jacket: 'M168,66 L200,128 L232,66 L272,86 Q288,124 280,180 L284,374 Q200,384 116,374 L120,180 Q112,124 128,86 Z',
  dress: 'M165,70 Q200,100 235,70 L270,88 Q281,110 268,132 Q262,182 254,226 L322,478 Q200,498 78,478 L146,226 Q138,182 132,132 Q119,110 130,88 Z',
  slip: BODY.slip,
  maxi: BODY.maxi,
};

const TYPE_TO_BODY = {
  tee: 'tee',
  tank: 'tank',
  longsleeve: 'long',
  sweater: 'long',
  hoodie: 'long',
  shirt: 'long',
  jacket: 'jacket',
  dress: 'dress',
  slipdress: 'slip',
  maxidress: 'maxi',
};

/** Colours used for a garment's pattern (shared with the canvas sleeve renderer). */
export function patternColors(color) {
  return { dark: shade(color, -0.28), light: shade(color, 0.35), outline: shade(color, -0.45), cuff: shade(color, -0.4) };
}

function patternDefs(id, pattern, color) {
  const dark = shade(color, -0.28);
  const light = shade(color, 0.35);
  switch (pattern) {
    case 'stripes':
      return `<pattern id="${id}" width="24" height="24" patternUnits="userSpaceOnUse">
        <rect width="24" height="24" fill="${color}"/><rect y="0" width="24" height="8" fill="${light}"/></pattern>`;
    case 'check':
      return `<pattern id="${id}" width="36" height="36" patternUnits="userSpaceOnUse">
        <rect width="36" height="36" fill="${color}"/>
        <rect width="18" height="36" fill="${dark}" opacity="0.35"/>
        <rect width="36" height="18" fill="${dark}" opacity="0.35"/>
        <rect x="8" width="2" height="36" fill="${light}" opacity="0.35"/>
        <rect y="8" width="36" height="2" fill="${light}" opacity="0.35"/></pattern>`;
    case 'dots':
      return `<pattern id="${id}" width="22" height="22" patternUnits="userSpaceOnUse">
        <rect width="22" height="22" fill="${color}"/><circle cx="11" cy="11" r="3.2" fill="${light}"/></pattern>`;
    default:
      return '';
  }
}

// ---------- fabric textures ----------
// Each fabric adds a texture overlay (clipped to the garment) and sometimes a sheen.
const FABRICS = {
  jersey: { noise: 0.9, noiseOpacity: 0.07 },
  fleece: { noise: 0.55, noiseOpacity: 0.12 },
  knit: { noise: 0.8, noiseOpacity: 0.06, ribs: 6 },
  waffle: { noise: 0.9, noiseOpacity: 0.05, grid: 8 },
  denim: { noise: 1.1, noiseOpacity: 0.12, twill: true, fade: true },
  canvas: { noise: 1.2, noiseOpacity: 0.1, weave: true },
  nylon: { noise: 0.9, noiseOpacity: 0.04, sheen: 0.22 },
  satin: { noise: 0.9, noiseOpacity: 0.03, sheen: 0.38 },
  chiffon: { noise: 0.9, noiseOpacity: 0.03, folds: true },
  linen: { noise: 0.9, noiseOpacity: 0.08, slub: true },
  flannel: { noise: 0.6, noiseOpacity: 0.12 },
};

function fabricDefs(uid, fabric, color) {
  const f = FABRICS[fabric] || FABRICS.jersey;
  const light = shade(color, 0.4);
  const dark = shade(color, -0.35);
  let defs = `<filter id="nz-${uid}" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="${f.noise}" numOctaves="2" seed="7"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.6 0 0 0 -0.62"/>
    </filter>`;
  if (f.twill) {
    defs += `<pattern id="tw-${uid}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
      <rect width="6" height="6" fill="none"/><rect width="6" height="1.6" fill="${light}" opacity="0.32"/><rect y="3" width="6" height="0.8" fill="${dark}" opacity="0.25"/></pattern>
      <radialGradient id="fd-${uid}" cx="0.5" cy="0.4" r="0.55"><stop offset="0" stop-color="#fff" stop-opacity="0.22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`;
  }
  if (f.ribs) {
    defs += `<pattern id="rb-${uid}" width="${f.ribs}" height="10" patternUnits="userSpaceOnUse">
      <rect width="${f.ribs / 2}" height="10" fill="${dark}" opacity="0.14"/></pattern>`;
  }
  if (f.grid) {
    defs += `<pattern id="gr-${uid}" width="${f.grid}" height="${f.grid}" patternUnits="userSpaceOnUse">
      <path d="M0,0 H${f.grid} M0,0 V${f.grid}" stroke="${dark}" stroke-width="1.4" opacity="0.22" fill="none"/></pattern>`;
  }
  if (f.weave) {
    defs += `<pattern id="wv-${uid}" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="2" height="2" fill="${dark}" opacity="0.12"/><rect x="2" y="2" width="2" height="2" fill="${dark}" opacity="0.12"/></pattern>`;
  }
  if (f.slub) {
    defs += `<pattern id="sl-${uid}" width="60" height="9" patternUnits="userSpaceOnUse">
      <rect x="4" y="3" width="26" height="1.2" fill="${light}" opacity="0.4"/><rect x="38" y="7" width="14" height="1" fill="${dark}" opacity="0.2"/></pattern>`;
  }
  if (f.sheen) {
    defs += `<linearGradient id="sh-${uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0.15" stop-color="#fff" stop-opacity="0"/><stop offset="0.34" stop-color="#fff" stop-opacity="${f.sheen}"/>
      <stop offset="0.46" stop-color="#fff" stop-opacity="0"/><stop offset="0.62" stop-color="#fff" stop-opacity="${f.sheen * 0.6}"/>
      <stop offset="0.74" stop-color="#fff" stop-opacity="0"/></linearGradient>`;
  }
  if (f.folds) {
    defs += `<linearGradient id="fo-${uid}" x1="0" x2="1" y1="0" y2="0" spreadMethod="repeat" gradientTransform="scale(0.12 1)">
      <stop offset="0" stop-color="#000" stop-opacity="0.1"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.12"/><stop offset="1" stop-color="#000" stop-opacity="0.1"/></linearGradient>`;
  }
  return defs;
}

function fabricOverlay(uid, fabric) {
  const f = FABRICS[fabric] || FABRICS.jersey;
  const r = (fill, extra = '') => `<rect width="400" height="500" fill="${fill}" ${extra}/>`;
  let out = `<rect width="400" height="500" filter="url(#nz-${uid})" opacity="${Math.min(1, f.noiseOpacity * 2.4)}"/>`;
  if (f.twill) out += r(`url(#tw-${uid})`) + r(`url(#fd-${uid})`);
  if (f.ribs) out += r(`url(#rb-${uid})`);
  if (f.grid) out += r(`url(#gr-${uid})`);
  if (f.weave) out += r(`url(#wv-${uid})`);
  if (f.slub) out += r(`url(#sl-${uid})`);
  if (f.sheen) out += r(`url(#sh-${uid})`);
  if (f.folds) out += `<rect x="60" y="210" width="280" height="290" fill="url(#fo-${uid})"/>`;
  return out;
}

// ---------- prints ----------
/** An original Kraze Wear wordmark with a lightning bolt. */
function wordmark(print, color, cx, cy, scale = 1) {
  const ink = print.ink && !(luminance(color) > 0.62 && print.ink.toLowerCase() === '#ffffff') ? print.ink : '#1f1d1a';
  const ink2 = print.ink2 || ink;
  const bolt = 'M0,-30 L-13,3 L-2,3 L-9,30 L15,-7 L3,-7 L11,-30 Z';
  // textLength pins the width, so the print looks the same whatever fonts the viewer has.
  const textEl = `<text x="0" y="0" text-anchor="middle" textLength="104" lengthAdjust="spacingAndGlyphs" font-family="'Arial Black', 'Helvetica Neue', Impact, Arial, sans-serif" font-weight="900" font-size="30" fill="${ink}">${print.text}</text>`;
  const sub = print.sub
    ? `<text x="0" y="17" text-anchor="middle" textLength="60" lengthAdjust="spacing" font-family="'Helvetica Neue', Arial, sans-serif" font-weight="700" font-size="10" fill="${ink}" opacity="0.92">${print.sub}</text>`
    : '';
  const boltEl = print.twoTone
    ? `<path d="${bolt}" transform="translate(6,-11) scale(0.95)" fill="${ink2}"/>`
    : `<path d="${bolt}" transform="translate(64,-27) scale(0.62)" fill="${ink}"/>`;
  // Two-tone: the bolt sits over the letters; otherwise it leads off the last letter.
  const inner = print.twoTone ? `${textEl}${boltEl}` : `${boltEl}${textEl}${sub}`;
  return `<g transform="translate(${cx},${cy}) scale(${scale})" opacity="0.96">${inner}</g>`;
}

// ---------- construction details ----------
function details(type, color, { torsoOnly = false, variant, print, fabric } = {}) {
  const dark = shade(color, -0.25);
  const darker = shade(color, -0.4);
  const stitch = luminance(color) > 0.5 ? shade(color, -0.35) : shade(color, 0.35);
  const dash = (d, c = stitch, w = 1.3) => `<path d="${d}" stroke="${c}" stroke-width="${w}" stroke-dasharray="4 3" fill="none" opacity="0.85"/>`;
  const parts = [];

  if (type === 'hoodie') {
    parts.push(`<path d="M150,262 L250,262 L270,334 L130,334 Z" fill="${dark}" opacity="0.45"/>`);
    parts.push(dash('M154,268 L246,268 L264,328 L136,328 Z'));
    parts.push(`<path d="M186,92 L182,160 M214,92 L218,160" stroke="${shade(color, 0.6)}" stroke-width="4" stroke-linecap="round" fill="none"/>`);
    parts.push(`<circle cx="182" cy="163" r="3.5" fill="${shade(color, 0.45)}"/><circle cx="218" cy="163" r="3.5" fill="${shade(color, 0.45)}"/>`);
    parts.push(`<path d="M124,346 Q200,358 276,346 L278,362 Q200,374 122,362 Z" fill="${darker}" opacity="0.45"/>`);
    if (!torsoOnly) parts.push(`<path d="M40,322 L74,330 L62,343 L26,334 Z M360,322 L326,330 L338,343 L374,334 Z" fill="${darker}" opacity="0.5"/>`);
  }
  if (type === 'sweater') {
    parts.push(`<path d="M165,70 Q200,104 235,70" stroke="${darker}" stroke-width="10" fill="none"/>`);
    parts.push(`<path d="M124,348 Q200,360 276,348 L278,362 Q200,374 122,362 Z" fill="${darker}" opacity="0.7"/>`);
    if (!torsoOnly) parts.push(`<path d="M38,330 L74,339 L62,343 L26,334 Z M362,330 L326,339 L338,343 L374,334 Z" fill="${darker}" opacity="0.8"/>`);
  }
  if (type === 'shirt') {
    parts.push(`<path d="M165,70 L186,112 L200,92 L214,112 L235,70 L222,66 L200,86 L178,66 Z" fill="${shade(color, 0.15)}" stroke="${stitch}" stroke-width="1.5"/>`);
    parts.push(`<line x1="200" y1="92" x2="200" y2="366" stroke="${stitch}" stroke-width="2"/>`);
    parts.push(dash('M207,96 L207,364'));
    for (let y = 130; y <= 340; y += 42) parts.push(`<circle cx="200" cy="${y}" r="3.4" fill="${shade(color, 0.5)}" stroke="${stitch}" stroke-width="0.8"/>`);
    parts.push(`<rect x="226" y="140" width="34" height="38" rx="3" fill="none" stroke="${stitch}" stroke-width="1.5"/>`);
  }
  if (type === 'jacket' && variant === 'trucker') {
    const thread = '#c9a14a'; // classic tonal-gold denim stitching
    parts.push(`<path d="M168,66 L200,98 L232,66 L248,80 L214,120 L200,106 L186,120 L152,80 Z" fill="${shade(color, -0.12)}" stroke="${darker}" stroke-width="1.5"/>`);
    parts.push(dash('M156,82 L186,114 M244,82 L214,114', thread));
    parts.push(dash('M120,152 L160,144 L200,154 L240,144 L280,152', thread) + dash('M120,158 L160,150 L200,160 L240,150 L280,158', thread));
    parts.push(`<line x1="200" y1="106" x2="200" y2="374" stroke="${darker}" stroke-width="2"/>` + dash('M209,110 L209,352', thread));
    for (const [x0, x1] of [[140, 180], [220, 260]]) {
      const mx = (x0 + x1) / 2;
      parts.push(`<path d="M${x0 + 2},188 L${x1 - 2},188 L${x1 - 2},228 L${x0 + 2},228 Z" fill="none" stroke="${darker}" stroke-width="1"/>` + dash(`M${x0 + 5},192 L${x1 - 5},192 L${x1 - 5},224 L${x0 + 5},224 Z`, thread));
      parts.push(`<path d="M${x0},166 L${x1},166 L${x1 - 2},184 L${mx},194 L${x0 + 2},184 Z" fill="${shade(color, -0.08)}" stroke="${darker}" stroke-width="1.2"/>` + dash(`M${x0 + 4},170 L${x1 - 4},170 L${x1 - 5},182 L${mx},190 L${x0 + 5},182`, thread));
      parts.push(dash(`M${mx},228 L${mx},350`, thread));
    }
    const btn = (x, y, r = 4.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#b9b2a5" stroke="#6f675b" stroke-width="1.2"/><circle cx="${x - 1}" cy="${y - 1}" r="${r * 0.4}" fill="#e8e3da"/>`;
    for (const y of [128, 172, 216, 260, 304, 342]) parts.push(btn(204, y));
    parts.push(btn(160, 186, 3.6) + btn(240, 186, 3.6));
    parts.push(`<path d="M118,352 Q200,362 282,352 L284,374 Q200,384 116,374 Z" fill="${shade(color, -0.1)}" stroke="${darker}" stroke-width="1"/>` + dash('M120,358 Q200,368 280,358', thread));
    parts.push(btn(138, 364, 3.4) + btn(262, 364, 3.4));
    if (!torsoOnly) parts.push(`<path d="M28,316 L68,326 L60,347 L22,338 Z M372,316 L332,326 L340,347 L378,338 Z" fill="${shade(color, -0.1)}" stroke="${darker}" stroke-width="1"/>`);
  } else if (type === 'jacket') {
    parts.push(`<path d="M168,66 L200,128 L182,150 L150,96 Z M232,66 L200,128 L218,150 L250,96 Z" fill="${dark}"/>`);
    parts.push(`<line x1="200" y1="128" x2="200" y2="380" stroke="${shade(color, 0.45)}" stroke-width="3"/>`);
    parts.push(`<path d="M140,280 L178,276 M222,276 L260,280" stroke="${darker}" stroke-width="4" stroke-linecap="round"/>`);
    parts.push(dash('M120,366 Q200,376 280,366'));
  }
  if (type === 'dress') {
    parts.push(`<path d="M146,226 Q200,238 254,226" stroke="${darker}" stroke-width="5" fill="none"/>`);
  }
  if (type === 'slipdress') {
    parts.push(`<path d="M152,124 L164,62 M248,124 L236,62" stroke="${shade(color, -0.15)}" stroke-width="3.2" stroke-linecap="round"/>`);
    parts.push(`<path d="M150,122 L200,178 L250,122" stroke="${darker}" stroke-width="2" fill="none"/>`);
    if (variant === 'lace') {
      // Scalloped lace band across the skirt
      const lace = luminance(color) > 0.6 ? '#fbf9f2' : shade(color, 0.55);
      let scallops = 'M110,330';
      for (let x = 110; x < 290; x += 12) scallops += ` Q${x + 6},${348} ${x + 12},330`;
      parts.push(`<path d="M114,318 L286,318 L290,330 L110,330 Z" fill="${lace}" opacity="0.9"/>`);
      parts.push(`<path d="${scallops}" fill="${lace}" opacity="0.9" stroke="${shade(lace, -0.15)}" stroke-width="0.8"/>`);
      for (let x = 118; x < 286; x += 12) parts.push(`<circle cx="${x}" cy="327" r="2.2" fill="${shade(color, -0.05)}" opacity="0.6"/><circle cx="${x + 6}" cy="322" r="1.4" fill="${shade(color, -0.05)}" opacity="0.5"/>`);
    }
  }
  if (type === 'maxidress') {
    // Tie straps with bows, ruched bodice, tier seams with gathers
    for (const sx of [158, 242]) {
      parts.push(`<path d="M${sx - 7},114 L${sx - 3},70 L${sx + 5},70 L${sx + 7},114 Z" fill="${shade(color, -0.05)}" stroke="${darker}" stroke-width="1"/>`);
      parts.push(`<path d="M${sx},72 Q${sx - 18},56 ${sx - 20},70 Q${sx - 14},82 ${sx},72 Q${sx + 18},56 ${sx + 20},70 Q${sx + 14},82 ${sx},72 Z" fill="${shade(color, -0.08)}" stroke="${darker}" stroke-width="1"/>`);
      parts.push(`<path d="M${sx - 2},74 L${sx - 10},104 M${sx + 2},74 L${sx + 9},100" stroke="${shade(color, -0.12)}" stroke-width="3" stroke-linecap="round"/>`);
    }
    for (let y = 124; y <= 204; y += 12) parts.push(`<path d="M${148 - (y - 124) * 0.02},${y} Q200,${y + 6} ${252 + (y - 124) * 0.02},${y}" stroke="${darker}" stroke-width="1" fill="none" opacity="0.45"/>`);
    parts.push(`<path d="M148,216 Q200,224 252,216" stroke="${darker}" stroke-width="2" fill="none"/>`);
    parts.push(`<path d="M108,360 Q200,372 292,360" stroke="${darker}" stroke-width="2" fill="none"/>`);
    for (let x = 116; x <= 284; x += 10) parts.push(`<path d="M${x},${364} L${x + (x - 200) * 0.06},${380}" stroke="${darker}" stroke-width="0.8" opacity="0.35"/>`);
  }
  if (type === 'tee' || type === 'longsleeve' || type === 'tank') {
    parts.push(`<path d="M165,70 Q200,104 235,70" stroke="${dark}" stroke-width="5" fill="none"/>`);
    parts.push(dash('M167,76 Q200,108 233,76'));
    parts.push(dash(type === 'tank' ? 'M128,352 Q200,364 272,352' : 'M126,350 Q200,362 274,350'));
    if (type === 'tee' && !torsoOnly) parts.push(dash('M330,140 L307,180') + dash('M70,140 L93,180'));
  }
  if (print?.kind === 'wordmark') {
    const y = type === 'hoodie' ? 212 : 168;
    parts.push(wordmark(print, color, type === 'hoodie' ? 200 : 196, y, 1));
  }
  return parts.join('');
}

/**
 * Build an SVG string for a garment.
 * @param {{type: string, color: string, pattern?: string, fabric?: string, print?: object,
 *          variant?: string, part?: 'full'|'torso'}} opts
 *   part 'torso' leaves the sleeves off (the try-on draws them along the arms).
 */
export function garmentSVG({ type, color, pattern = 'solid', fabric, print, variant, part = 'full' }) {
  const bodyKey = TYPE_TO_BODY[type] || 'tee';
  const torsoOnly = part === 'torso';
  const body = torsoOnly ? TORSO[bodyKey] || BODY[bodyKey] : BODY[bodyKey];
  const uid = `${type}-${color.replace('#', '')}-${pattern}-${fabric || 'x'}-${variant || 'x'}-${part}`.replace(/[^a-zA-Z0-9-]/g, '');
  const fillId = `f-${uid}`;
  const shadeId = `s-${uid}`;
  const clipId = `c-${uid}`;
  const pat = patternDefs(fillId, pattern, color);
  const fill = pat ? `url(#${fillId})` : color;
  const outline = shade(color, -0.45);

  const hood =
    type === 'hoodie'
      ? // A lowered hood resting behind the neck, so it frames rather than covers the face.
        `<path d="M146,94 Q140,46 200,40 Q260,46 254,94 Q230,70 200,70 Q170,70 146,94 Z" fill="${shade(color, -0.18)}" stroke="${outline}" stroke-width="2"/>
         <path d="M152,90 Q148,52 200,47 Q252,52 248,90" stroke="${shade(color, -0.32)}" stroke-width="1.2" fill="none" opacity="0.6"/>`
      : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEWBOX.width} ${VIEWBOX.height}" width="${VIEWBOX.width}" height="${VIEWBOX.height}">
  <defs>
    ${pat}
    ${fabricDefs(uid, fabric, color)}
    <clipPath id="${clipId}"><path d="${body}"/></clipPath>
    <linearGradient id="${shadeId}" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity="0.22"/>
      <stop offset="0.28" stop-color="#fff" stop-opacity="0.08"/>
      <stop offset="0.55" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.26"/>
    </linearGradient>
  </defs>
  ${hood}
  <path d="${body}" fill="${fill}"/>
  <g clip-path="url(#${clipId})">
    ${fabricOverlay(uid, fabric)}
    <rect width="400" height="500" fill="url(#${shadeId})"/>
  </g>
  ${details(type, color, { torsoOnly, variant, print, fabric })}
  <path d="${body}" fill="none" stroke="${outline}" stroke-width="2" stroke-linejoin="round"/>
</svg>`;
}

export function garmentDataURL(opts) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(garmentSVG(opts))}`;
}

const imageCache = new Map();

/** Load a garment as an HTMLImageElement (cached), for drawing onto a canvas. */
export function garmentImage(opts) {
  const key = JSON.stringify([opts.type, opts.color, opts.pattern || 'solid', opts.fabric, opts.print, opts.variant, opts.part || 'full']);
  if (imageCache.has(key)) return imageCache.get(key);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = garmentDataURL(opts);
  });
  imageCache.set(key, p);
  return p;
}
