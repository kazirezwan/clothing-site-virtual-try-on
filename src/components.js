// Shared components: product card, header counters, cart drawer, quick view.

import { PRODUCTS, getProduct, colorByName } from './data/products.js';
import { getState, update, toggleWishlist } from './store.js';
import { addItem, setQty, removeItem, itemCount, totals, formatMoney, lineKey, FREE_SHIPPING_THRESHOLD } from './lib/cart.js';
import { esc, $, $$, ICONS, toast, openModal, productImageURL, priceHTML, badgesHTML } from './ui.js';

const priceOf = (id) => getProduct(id)?.price ?? 0;

export function productCard(p) {
  const wished = getState().wishlist.includes(p.id);
  const first = p.colors[0].name;
  return `<article class="card" data-id="${p.id}">
    <div class="card-media">
    <a class="card-img" href="#/product/${p.id}" aria-label="${esc(p.name)}">
      <img src="${productImageURL(p, first)}" alt="${esc(p.name)} in ${esc(first)}" loading="lazy" width="400" height="500" data-role="card-img"/>
      <div class="badges">${badgesHTML(p)}</div>
    </a>
    <button class="icon-btn wish ${wished ? 'on' : ''}" data-action="wish" aria-pressed="${wished}" aria-label="${wished ? 'Remove from' : 'Add to'} wishlist">${wished ? ICONS.heartFill : ICONS.heart}</button>
    <div class="card-actions">
      <button class="btn small" data-action="quick">Quick view</button>
      <a class="btn small ghost" href="#/try-on?product=${p.id}">${ICONS.camera}<span>Try on</span></a>
    </div>
    </div>
    <div class="card-info">
      <a href="#/product/${p.id}" class="card-name">${esc(p.name)}</a>
      <div class="card-meta">${priceHTML(p)}</div>
      <div class="swatches small" role="list" aria-label="Colours">${p.colors
        .map((c) => `<button role="listitem" class="swatch" data-action="swatch" data-color="${esc(c.name)}" style="--c:${c.hex}" title="${esc(c.name)}" aria-label="${esc(c.name)}"></button>`)
        .join('')}</div>
    </div>
  </article>`;
}

/** Event delegation for product cards inside a container. */
export function wireCards(root) {
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const card = btn.closest('.card');
    if (!card) return;
    const p = getProduct(card.dataset.id);
    if (btn.dataset.action === 'wish') {
      e.preventDefault();
      const on = toggleWishlist(p.id);
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on);
      btn.innerHTML = on ? ICONS.heartFill : ICONS.heart;
      toast(on ? 'Saved to your wishlist' : 'Removed from wishlist', on ? { action: { href: '#/wishlist', label: 'View' } } : {});
    } else if (btn.dataset.action === 'quick') {
      quickView(p);
    } else if (btn.dataset.action === 'swatch') {
      const img = $('[data-role="card-img"]', card);
      img.src = productImageURL(p, btn.dataset.color);
      img.alt = `${p.name} in ${btn.dataset.color}`;
    }
  });
}

export function addToCart(productId, color, size, qty = 1) {
  const p = getProduct(productId);
  update({ cart: addItem(getState().cart, { productId, color, size, qty }) });
  toast(`Added ${p.name} (${color}, ${size}) to your bag`, { action: { href: '#/cart', label: 'View bag' } });
  pulseCart();
}

function pulseCart() {
  const b = $('#cart-btn');
  if (!b) return;
  b.classList.remove('pulse');
  void b.offsetWidth;
  b.classList.add('pulse');
}

export function sizePicker(p, selected) {
  return `<div class="sizes" role="radiogroup" aria-label="Size">${p.sizes
    .map((s) => `<button type="button" role="radio" class="size ${s === selected ? 'on' : ''}" aria-checked="${s === selected}" data-size="${s}">${s}</button>`)
    .join('')}</div>`;
}

export function colorPicker(p, selected) {
  return `<div class="swatches" role="radiogroup" aria-label="Colour">${p.colors
    .map((c) => `<button type="button" role="radio" class="swatch ${c.name === selected ? 'on' : ''}" aria-checked="${c.name === selected}" data-color="${esc(c.name)}" style="--c:${c.hex}" title="${esc(c.name)}" aria-label="${esc(c.name)}"></button>`)
    .join('')}</div>`;
}

export function quickView(p) {
  let color = p.colors[0].name;
  let size = null;
  openModal(
    `<div class="quick">
      <img class="quick-img" src="${productImageURL(p, color)}" alt="${esc(p.name)}" width="400" height="500"/>
      <div>
        <h2>${esc(p.name)}</h2>
        <p class="card-meta">${priceHTML(p)}</p>
        <p class="muted">${esc(p.description)}</p>
        <p class="label">Colour: <strong data-role="color-name">${esc(color)}</strong></p>
        ${colorPicker(p, color)}
        <p class="label">Size</p>
        ${sizePicker(p, size)}
        <p class="form-error" data-role="err" hidden>Please choose a size</p>
        <div class="row gap">
          <button class="btn" data-role="add">Add to bag</button>
          <a class="btn ghost" data-role="try" href="#/try-on?product=${p.id}&color=${encodeURIComponent(color)}">${ICONS.camera}<span>Try on</span></a>
        </div>
        <a class="link" href="#/product/${p.id}">View full details →</a>
      </div>
    </div>`,
    {
      label: p.name,
      onMount(body, close) {
        body.addEventListener('click', (e) => {
          const sw = e.target.closest('.swatch');
          const sz = e.target.closest('.size');
          if (sw) {
            color = sw.dataset.color;
            $$('.swatch', body).forEach((b) => {
              b.classList.toggle('on', b === sw);
              b.setAttribute('aria-checked', b === sw);
            });
            $('.quick-img', body).src = productImageURL(p, color);
            $('[data-role="color-name"]', body).textContent = color;
            $('[data-role="try"]', body).href = `#/try-on?product=${p.id}&color=${encodeURIComponent(color)}`;
          }
          if (sz) {
            size = sz.dataset.size;
            $$('.size', body).forEach((b) => {
              b.classList.toggle('on', b === sz);
              b.setAttribute('aria-checked', b === sz);
            });
            $('[data-role="err"]', body).hidden = true;
          }
          if (e.target.closest('[data-role="add"]')) {
            if (!size) {
              $('[data-role="err"]', body).hidden = false;
              return;
            }
            addToCart(p.id, color, size);
            close();
          }
          if (e.target.closest('a')) close();
        });
      },
    },
  );
}

// ---------- Header counters ----------
export function renderCounters() {
  const s = getState();
  const n = itemCount(s.cart);
  const cartCount = $('#cart-count');
  if (cartCount) {
    cartCount.textContent = n;
    cartCount.hidden = n === 0;
  }
  const wishCount = $('#wish-count');
  if (wishCount) {
    wishCount.textContent = s.wishlist.length;
    wishCount.hidden = s.wishlist.length === 0;
  }
}

// ---------- Cart lines (used by drawer and cart page) ----------
export function cartLinesHTML(items, { compact = false } = {}) {
  if (!items.length) return '';
  return `<ul class="lines">${items
    .map((i) => {
      const p = getProduct(i.productId);
      if (!p) return '';
      const key = lineKey(i);
      return `<li class="line" data-key="${esc(key)}">
        <a href="#/product/${p.id}"><img src="${productImageURL(p, i.color)}" alt="${esc(p.name)}" width="80" height="100"/></a>
        <div class="line-info">
          <a href="#/product/${p.id}" class="line-name">${esc(p.name)}</a>
          <span class="muted">${esc(i.color)} · ${esc(i.size)}</span>
          <div class="qty" aria-label="Quantity">
            <button class="icon-btn" data-action="dec" aria-label="Decrease quantity">−</button>
            <span aria-live="polite">${i.qty}</span>
            <button class="icon-btn" data-action="inc" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <div class="line-right">
          <strong>${formatMoney(p.price * i.qty)}</strong>
          ${compact ? '' : `<span class="muted small">${formatMoney(p.price)} each</span>`}
          <button class="icon-btn" data-action="remove" aria-label="Remove ${esc(p.name)}">${ICONS.trash}</button>
        </div>
      </li>`;
    })
    .join('')}</ul>`;
}

export function wireCartLines(root, onChange) {
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    const line = e.target.closest('.line');
    if (!btn || !line) return;
    const key = line.dataset.key;
    const cart = getState().cart;
    const item = cart.find((i) => lineKey(i) === key);
    if (!item) return;
    if (btn.dataset.action === 'inc') update({ cart: setQty(cart, key, item.qty + 1) });
    if (btn.dataset.action === 'dec') update({ cart: setQty(cart, key, item.qty - 1) });
    if (btn.dataset.action === 'remove') {
      update({ cart: removeItem(cart, key) });
      toast('Item removed');
    }
    onChange?.();
  });
}

export function freeShippingBar(subtotal) {
  const pct = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const left = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  return `<div class="ship-bar">
    <p>${left > 0 ? `Add <strong>${formatMoney(left)}</strong> more for free delivery` : '🎉 You get free delivery inside and outside Dhaka'}</p>
    <div class="bar"><span style="width:${pct}%"></span></div>
  </div>`;
}

// ---------- Drawer ----------
export function renderDrawer() {
  const drawer = $('#drawer');
  if (!drawer) return;
  const { cart } = getState();
  const t = totals(cart, priceOf);
  $('.drawer-body', drawer).innerHTML = cart.length
    ? `${freeShippingBar(t.subtotal)}${cartLinesHTML(cart, { compact: true })}`
    : `<div class="empty"><p>Your bag is empty.</p><a class="btn" href="#/shop">Start shopping</a></div>`;
  $('.drawer-foot', drawer).innerHTML = cart.length
    ? `<div class="sum-row"><span>Subtotal</span><strong>${formatMoney(t.subtotal)}</strong></div>
       <p class="muted small">Shipping and discounts are calculated at checkout.</p>
       <a class="btn block" href="#/checkout">Checkout</a>
       <a class="btn ghost block" href="#/cart">View bag</a>`
    : '';
}

export function openDrawer() {
  renderDrawer();
  $('#drawer').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false');
  $('#drawer-scrim').hidden = false;
  $('#drawer .icon-btn')?.focus();
}

export function closeDrawer() {
  $('#drawer')?.classList.remove('open');
  $('#drawer')?.setAttribute('aria-hidden', 'true');
  const s = $('#drawer-scrim');
  if (s) s.hidden = true;
}

export function relatedProducts(p, n = 4) {
  const same = PRODUCTS.filter((x) => x.category === p.category && x.id !== p.id);
  const other = PRODUCTS.filter((x) => x.category !== p.category && x.id !== p.id);
  return [...same, ...other].slice(0, n);
}

export { colorByName };
