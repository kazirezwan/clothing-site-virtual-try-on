import { getProduct } from '../data/products.js';
import { getState, toggleWishlist, pushRecent } from '../store.js';
import { productCard, wireCards, sizePicker, colorPicker, addToCart, relatedProducts } from '../components.js';
import { esc, $, $$, ICONS, toast, openModal, productImageURL, priceHTML, badgesHTML } from '../ui.js';
import { MAX_QTY } from '../lib/cart.js';

const KIDS_CHART = {
  headers: ['Size', 'Height (cm)', 'Chest (cm)', 'Length (cm)'],
  rows: [
    ['4-5Y', '104–110', '56–58', '44'],
    ['6-7Y', '116–122', '60–63', '48'],
    ['8-9Y', '128–134', '64–68', '52'],
    ['10-11Y', '140–146', '69–73', '56'],
    ['12-13Y', '152–158', '74–78', '60'],
  ],
};

const SIZE_CHART = {
  headers: ['Size', 'Chest (cm)', 'Waist (cm)', 'Length (cm)'],
  rows: [
    ['XS', '82–87', '68–73', '66'],
    ['S', '88–93', '74–79', '69'],
    ['M', '94–99', '80–85', '72'],
    ['L', '100–106', '86–92', '74'],
    ['XL', '107–113', '93–99', '76'],
    ['XXL', '114–120', '100–106', '78'],
  ],
};

export function recommendSize(chestCm, sizes) {
  const ranges = SIZE_CHART.rows.map(([s, chest]) => {
    const [lo, hi] = chest.split('–').map(Number);
    return { s, lo, hi };
  }).filter((r) => sizes.includes(r.s));
  if (!ranges.length || !Number.isFinite(chestCm)) return null;
  const hit = ranges.find((r) => chestCm >= r.lo && chestCm <= r.hi);
  if (hit) return hit.s;
  if (chestCm < ranges[0].lo) return ranges[0].s;
  // Between bands or above: size up.
  return (ranges.find((r) => chestCm < r.lo) || ranges[ranges.length - 1]).s;
}

function sizeGuide(p) {
  const kids = p.category === 'Kids';
  const chart = kids ? KIDS_CHART : SIZE_CHART;
  openModal(
    `<h2>Size guide</h2>
     <p class="muted">${esc(p.fit)}. Measurements are body measurements, not garment measurements.</p>
     <table class="table"><thead><tr>${chart.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead>
     <tbody>${chart.rows.filter((r) => p.sizes.includes(r[0])).map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>
     ${kids ? '<p class="muted small">Between sizes? Size up: kids grow fast.</p>' : `<form class="find-size" data-role="find">
       <label>Your chest measurement (cm) <input type="number" min="60" max="160" step="1" name="chest" required/></label>
       <button class="btn small" type="submit">Find my size</button>
       <p data-role="out" aria-live="polite"></p>
     </form>`}`,
    {
      label: 'Size guide',
      onMount(body) {
        $('[data-role="find"]', body)?.addEventListener('submit', (e) => {
          e.preventDefault();
          const v = Number(new FormData(e.target).get('chest'));
          const s = recommendSize(v, p.sizes);
          $('[data-role="out"]', body).innerHTML = s ? `We recommend <strong>${s}</strong> for a ${esc(p.fit.toLowerCase())}.` : 'Please enter a valid number.';
        });
      },
    },
  );
}

export default function product({ params, query }) {
  const p = getProduct(params.id);
  if (!p) return null;
  pushRecent(p.id);
  let color = p.colors.find((c) => c.name === query.get('color'))?.name || p.colors[0].name;
  let size = null;
  let qty = 1;
  const wished = () => getState().wishlist.includes(p.id);
  const related = relatedProducts(p);

  return {
    title: `${p.name} · Kraze Wear`,
    html: `
    <nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a> / <a href="#/shop?category=${encodeURIComponent(p.category)}">${esc(p.category)}</a> / <span>${esc(p.name)}</span></nav>
    <div class="pdp">
      <div class="gallery">
        <div class="main-img"><img data-role="main" src="${productImageURL(p, color)}" alt="${esc(p.name)} in ${esc(color)}" width="400" height="500"/><div class="badges">${badgesHTML(p)}</div></div>
        <div class="thumbs">${p.colors.map((c) => `<button class="thumb ${c.name === color ? 'on' : ''}" data-color="${esc(c.name)}" aria-label="Show ${esc(c.name)}"><img src="${productImageURL(p, c.name)}" alt="" loading="lazy"/></button>`).join('')}</div>
      </div>
      <div class="buy">
        <p class="eyebrow">${esc(p.category)}</p>
        <h1>${esc(p.name)}</h1>
        <p class="pdp-price">${priceHTML(p)}</p>
        <p>${esc(p.description)}</p>

        <p class="label">Colour: <strong data-role="color-name">${esc(color)}</strong></p>
        ${colorPicker(p, color)}

        <div class="row between"><p class="label">Size</p><button class="link" data-role="guide">Size guide</button></div>
        ${sizePicker(p, size)}
        <p class="form-error" data-role="err" hidden>Please choose a size</p>

        <div class="row gap buy-row">
          <div class="qty big" aria-label="Quantity">
            <button class="icon-btn" data-role="dec" aria-label="Decrease quantity">−</button>
            <span data-role="qty">1</span>
            <button class="icon-btn" data-role="inc" aria-label="Increase quantity">+</button>
          </div>
          <button class="btn lg grow" data-role="add">Add to bag</button>
          <button class="icon-btn lg wish ${wished() ? 'on' : ''}" data-role="wish" aria-pressed="${wished()}" aria-label="Wishlist">${wished() ? ICONS.heartFill : ICONS.heart}</button>
        </div>
        <a class="btn lg ghost block" data-role="try" href="#/try-on?product=${p.id}&color=${encodeURIComponent(color)}">${ICONS.camera}<span>Try it on with your camera</span></a>

        <details open><summary>Details</summary><ul><li>${esc(p.material)}</li><li>${esc(p.fit)}</li><li>Machine wash cold, line dry</li></ul></details>
        <details><summary>Delivery & returns</summary><p>Inside Dhaka ৳70 (1–2 days), outside Dhaka ৳130 (3–5 days), free on orders over ৳3,000. Same-day express inside Dhaka. Easy exchange within 7 days.</p></details>
      </div>
    </div>
    <section>
      <div class="section-head"><h2>You may also like</h2></div>
      <div class="grid" data-role="cards">${related.map(productCard).join('')}</div>
    </section>`,
    mount(root) {
      wireCards($('[data-role="cards"]', root));
      const setColor = (c) => {
        color = c;
        $('[data-role="main"]', root).src = productImageURL(p, c);
        $('[data-role="main"]', root).alt = `${p.name} in ${c}`;
        $('[data-role="color-name"]', root).textContent = c;
        $('[data-role="try"]', root).href = `#/try-on?product=${p.id}&color=${encodeURIComponent(c)}`;
        $$('.buy .swatch', root).forEach((b) => {
          b.classList.toggle('on', b.dataset.color === c);
          b.setAttribute('aria-checked', b.dataset.color === c);
        });
        $$('.thumb', root).forEach((b) => b.classList.toggle('on', b.dataset.color === c));
      };
      root.addEventListener('click', (e) => {
        const sw = e.target.closest('.buy .swatch, .thumb');
        if (sw) setColor(sw.dataset.color);
        const sz = e.target.closest('.buy .size');
        if (sz) {
          size = sz.dataset.size;
          $$('.buy .size', root).forEach((b) => {
            b.classList.toggle('on', b === sz);
            b.setAttribute('aria-checked', b === sz);
          });
          $('[data-role="err"]', root).hidden = true;
        }
        if (e.target.closest('[data-role="inc"]')) qty = Math.min(MAX_QTY, qty + 1);
        if (e.target.closest('[data-role="dec"]')) qty = Math.max(1, qty - 1);
        $('[data-role="qty"]', root).textContent = qty;
        if (e.target.closest('[data-role="add"]')) {
          if (!size) {
            $('[data-role="err"]', root).hidden = false;
            $('.buy .sizes', root).classList.add('shake');
            setTimeout(() => $('.buy .sizes', root)?.classList.remove('shake'), 500);
            return;
          }
          addToCart(p.id, color, size, qty);
        }
        if (e.target.closest('[data-role="guide"]')) sizeGuide(p);
        const w = e.target.closest('[data-role="wish"]');
        if (w) {
          const on = toggleWishlist(p.id);
          w.classList.toggle('on', on);
          w.setAttribute('aria-pressed', on);
          w.innerHTML = on ? ICONS.heartFill : ICONS.heart;
          toast(on ? 'Saved to your wishlist' : 'Removed from wishlist');
        }
      });
    },
  };
}
