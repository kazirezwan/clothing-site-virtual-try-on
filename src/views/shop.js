import { PRODUCTS, CATEGORIES } from '../data/products.js';
import { filterProducts, sortProducts, allColors, filtersFromParams, paramsFromFilters, SORTS } from '../lib/catalog.js';
import { productCard, wireCards } from '../components.js';
import { esc, $, ICONS } from '../ui.js';
import { formatMoney } from '../lib/cart.js';

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '4-5Y', '6-7Y', '8-9Y', '10-11Y', '12-13Y'];
const PRICE_BANDS = [
  { label: 'Under ৳1,000', min: null, max: 1000 },
  { label: '৳1,000 – ৳2,000', min: 1000, max: 2000 },
  { label: '৳2,000 – ৳3,500', min: 2000, max: 3500 },
  { label: 'Over ৳3,500', min: 3500, max: null },
];

export default function shop({ query }) {
  const f = filtersFromParams(query);
  const results = sortProducts(filterProducts(PRODUCTS, f), f.sort);
  const colors = allColors(PRODUCTS);
  const nav = (patch) => {
    const next = { ...f, ...patch };
    location.hash = `#/shop?${paramsFromFilters(next).toString()}`;
  };
  const activeChips = [];
  if (f.q) activeChips.push(['q', `“${f.q}”`]);
  if (f.category !== 'All') activeChips.push(['category', f.category]);
  if (f.color) activeChips.push(['color', f.color]);
  if (f.size) activeChips.push(['size', `Size ${f.size}`]);
  if (f.sale) activeChips.push(['sale', 'On sale']);
  if (f.minPrice != null || f.maxPrice != null) activeChips.push(['price', `${formatMoney(f.minPrice ?? 0)} – ${f.maxPrice != null ? formatMoney(f.maxPrice) : 'any'}`]);

  const title = f.q ? `Results for “${f.q}”` : f.category !== 'All' ? f.category : f.sale ? 'Sale' : 'All clothing';

  return {
    title: `${title} · Kraze Wear`,
    html: `
    <div class="shop">
      <aside class="filters" id="filters" aria-label="Filters">
        <div class="filters-head"><h2>Filters</h2><button class="icon-btn only-mobile" data-role="close-filters" aria-label="Close filters">${ICONS.close}</button></div>
        <fieldset><legend>Category</legend>
          ${['All', ...CATEGORIES].map((c) => `<label class="radio"><input type="radio" name="category" value="${esc(c)}" ${f.category === c ? 'checked' : ''}/> ${esc(c)}</label>`).join('')}
        </fieldset>
        <fieldset><legend>Colour</legend>
          <div class="swatches">${colors.map((c) => `<button type="button" class="swatch ${f.color === c.name ? 'on' : ''}" data-filter-color="${esc(c.name)}" style="--c:${c.hex}" title="${esc(c.name)}" aria-label="${esc(c.name)}" aria-pressed="${f.color === c.name}"></button>`).join('')}</div>
        </fieldset>
        <fieldset><legend>Size</legend>
          <div class="sizes">${SIZES.map((s) => `<button type="button" class="size ${f.size === s ? 'on' : ''}" data-filter-size="${s}" aria-pressed="${f.size === s}">${s}</button>`).join('')}</div>
        </fieldset>
        <fieldset><legend>Price</legend>
          ${PRICE_BANDS.map((b, i) => `<label class="radio"><input type="radio" name="price" value="${i}" ${f.minPrice === b.min && f.maxPrice === b.max ? 'checked' : ''}/> ${b.label}</label>`).join('')}
          <label class="radio"><input type="radio" name="price" value="any" ${f.minPrice == null && f.maxPrice == null ? 'checked' : ''}/> Any price</label>
        </fieldset>
        <fieldset><legend>Offers</legend>
          <label class="check"><input type="checkbox" name="sale" ${f.sale ? 'checked' : ''}/> On sale only</label>
        </fieldset>
        <a class="btn ghost block" href="#/shop">Clear all</a>
      </aside>

      <div class="results">
        <div class="results-head">
          <div>
            <h1>${esc(title)}</h1>
            <p class="muted" aria-live="polite">${results.length} ${results.length === 1 ? 'item' : 'items'}</p>
          </div>
          <div class="row gap">
            <button class="btn ghost only-mobile" data-role="open-filters">${ICONS.filter}<span>Filters</span></button>
            <label class="select"><span class="sr-only">Sort by</span>
              <select name="sort">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
            </label>
          </div>
        </div>
        ${activeChips.length ? `<div class="chips">${activeChips.map(([k, label]) => `<button class="chip" data-clear="${k}">${esc(label)} ${ICONS.close}</button>`).join('')}</div>` : ''}
        ${results.length
          ? `<div class="grid" data-role="cards">${results.map(productCard).join('')}</div>`
          : `<div class="empty"><p>Nothing matches those filters.</p><a class="btn" href="#/shop">Clear filters</a></div>`}
      </div>
    </div>`,
    mount(root) {
      const cards = $('[data-role="cards"]', root);
      if (cards) wireCards(cards);
      const filters = $('#filters', root);
      filters.addEventListener('change', (e) => {
        const t = e.target;
        if (t.name === 'category') nav({ category: t.value });
        if (t.name === 'sale') nav({ sale: t.checked });
        if (t.name === 'price') {
          const b = t.value === 'any' ? { min: null, max: null } : PRICE_BANDS[Number(t.value)];
          nav({ minPrice: b.min, maxPrice: b.max });
        }
      });
      filters.addEventListener('click', (e) => {
        const c = e.target.closest('[data-filter-color]');
        const s = e.target.closest('[data-filter-size]');
        if (c) nav({ color: f.color === c.dataset.filterColor ? '' : c.dataset.filterColor });
        if (s) nav({ size: f.size === s.dataset.filterSize ? '' : s.dataset.filterSize });
        if (e.target.closest('[data-role="close-filters"]')) filters.classList.remove('open');
      });
      $('select[name="sort"]', root).addEventListener('change', (e) => nav({ sort: e.target.value }));
      $('[data-role="open-filters"]', root)?.addEventListener('click', () => filters.classList.add('open'));
      root.addEventListener('click', (e) => {
        const chip = e.target.closest('[data-clear]');
        if (!chip) return;
        const k = chip.dataset.clear;
        if (k === 'price') nav({ minPrice: null, maxPrice: null });
        else if (k === 'category') nav({ category: 'All' });
        else if (k === 'sale') nav({ sale: false });
        else nav({ [k]: '' });
      });
    },
  };
}
