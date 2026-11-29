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
};

// Torso-only outlines (no sleeves) for the rigged try-on: the sleeves are
// drawn separately so they can follow the arms.
const TORSO = {
  tee: 'M165,70 Q200,104 235,70 L270,88 Q284,124 276,170 L278,362 Q200,374 122,362 L124,170 Q116,124 130,88 Z',
  tank: BODY.tank,
  long: 'M165,70 Q200,104 235,70 L270,88 Q284,124 276,170 L278,362 Q200,374 122,362 L124,170 Q116,124 130,88 Z',
  jacket: 'M168,66 L200,128 L232,66 L272,86 Q288,124 280,180 L284,374 Q200,384 116,374 L120,180 Q112,124 128,86 Z',
  dress: 'M165,70 Q200,100 235,70 L270,88 Q281,110 268,132 Q262,182 254,226 L322,478 Q200,498 78,478 L146,226 Q138,182 132,132 Q119,110 130,88 Z',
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
        <rect width="36" height="18" fill="${dark}" opacity="0.35"/></pattern>`;
    case 'dots':
      return `<pattern id="${id}" width="22" height="22" patternUnits="userSpaceOnUse">
        <rect width="22" height="22" fill="${color}"/><circle cx="11" cy="11" r="3.2" fill="${light}"/></pattern>`;
    default:
      return '';
  }
}

function details(type, color, torsoOnly = false) {
  const dark = shade(color, -0.25);
  const darker = shade(color, -0.4);
  const stitch = luminance(color) > 0.5 ? shade(color, -0.35) : shade(color, 0.35);
  const parts = [];

  if (type === 'hoodie') {
    // Kangaroo pocket and drawstrings
    parts.push(`<path d="M150,262 L250,262 L270,334 L130,334 Z" fill="${dark}" opacity="0.55"/>`);
    parts.push(`<path d="M186,92 L182,170 M214,92 L218,170" stroke="${shade(color, 0.6)}" stroke-width="4" stroke-linecap="round" fill="none"/>`);
  }
  if (type === 'sweater') {
    // Rib bands at neck, cuffs and hem
    parts.push(`<path d="M165,70 Q200,104 235,70" stroke="${darker}" stroke-width="10" fill="none"/>`);
    parts.push(`<path d="M124,348 Q200,360 276,348 L278,362 Q200,374 122,362 Z" fill="${darker}" opacity="0.7"/>`);
    if (!torsoOnly) parts.push(`<path d="M38,330 L74,339 L62,343 L26,334 Z M362,330 L326,339 L338,343 L374,334 Z" fill="${darker}" opacity="0.8"/>`);
  }
  if (type === 'shirt') {
    // Collar, placket with buttons, chest pocket
    parts.push(`<path d="M165,70 L186,112 L200,92 L214,112 L235,70 L222,66 L200,86 L178,66 Z" fill="${shade(color, 0.15)}" stroke="${stitch}" stroke-width="1.5"/>`);
    parts.push(`<line x1="200" y1="92" x2="200" y2="366" stroke="${stitch}" stroke-width="2"/>`);
    for (let y = 130; y <= 340; y += 42) parts.push(`<circle cx="200" cy="${y}" r="3.4" fill="${stitch}"/>`);
    parts.push(`<rect x="226" y="140" width="34" height="38" rx="3" fill="none" stroke="${stitch}" stroke-width="1.5"/>`);
  }
  if (type === 'jacket') {
    // Lapels, zip, pockets
    parts.push(`<path d="M168,66 L200,128 L182,150 L150,96 Z M232,66 L200,128 L218,150 L250,96 Z" fill="${dark}"/>`);
    parts.push(`<line x1="200" y1="128" x2="200" y2="380" stroke="${shade(color, 0.45)}" stroke-width="3"/>`);
    parts.push(`<path d="M140,280 L178,276 M222,276 L260,280" stroke="${darker}" stroke-width="4" stroke-linecap="round"/>`);
  }
  if (type === 'dress') {
    parts.push(`<path d="M146,226 Q200,238 254,226" stroke="${darker}" stroke-width="5" fill="none"/>`);
  }
  if (type === 'tee' || type === 'longsleeve' || type === 'tank') {
    parts.push(`<path d="M165,70 Q200,104 235,70" stroke="${dark}" stroke-width="5" fill="none"/>`);
  }
  return parts.join('');
}

/**
 * Build an SVG string for a garment.
 * @param {{type: string, color: string, pattern?: string, part?: 'full'|'torso'}} opts
 *   part 'torso' leaves the sleeves off (the try-on draws them along the arms).
 */
export function garmentSVG({ type, color, pattern = 'solid', part = 'full' }) {
  const bodyKey = TYPE_TO_BODY[type] || 'tee';
  const torsoOnly = part === 'torso';
  const body = torsoOnly ? TORSO[bodyKey] || BODY[bodyKey] : BODY[bodyKey];
  const uid = `${type}-${color.replace('#', '')}-${pattern}-${part}`;
  const fillId = `f-${uid}`;
  const shadeId = `s-${uid}`;
  const pat = patternDefs(fillId, pattern, color);
  const fill = pat ? `url(#${fillId})` : color;
  const outline = shade(color, -0.45);

  const hood =
    type === 'hoodie'
      ? // A lowered hood resting behind the neck, so it frames rather than covers the face.
        `<path d="M146,94 Q140,46 200,40 Q260,46 254,94 Q230,70 200,70 Q170,70 146,94 Z" fill="${shade(color, -0.18)}" stroke="${outline}" stroke-width="2"/>`
      : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEWBOX.width} ${VIEWBOX.height}" width="${VIEWBOX.width}" height="${VIEWBOX.height}">
  <defs>
    ${pat}
    <linearGradient id="${shadeId}" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#000" stop-opacity="0.22"/>
      <stop offset="0.28" stop-color="#fff" stop-opacity="0.08"/>
      <stop offset="0.55" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="0.26"/>
    </linearGradient>
  </defs>
  ${hood}
  <path d="${body}" fill="${fill}" stroke="${outline}" stroke-width="2" stroke-linejoin="round"/>
  <path d="${body}" fill="url(#${shadeId})"/>
  ${details(type, color, torsoOnly)}
</svg>`;
}

export function garmentDataURL(opts) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(garmentSVG(opts))}`;
}

const imageCache = new Map();

/** Load a garment as an HTMLImageElement (cached), for drawing onto a canvas. */
export function garmentImage(opts) {
  const key = `${opts.type}|${opts.color}|${opts.pattern || 'solid'}|${opts.part || 'full'}`;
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
