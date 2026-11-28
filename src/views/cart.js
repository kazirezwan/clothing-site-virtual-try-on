import { getProduct } from '../data/products.js';
import { getState, update } from '../store.js';
import { totals, formatMoney, SHIPPING_METHODS } from '../lib/cart.js';
import { cartLinesHTML, wireCartLines, freeShippingBar } from '../components.js';
import { esc, $ } from '../ui.js';

const priceOf = (id) => getProduct(id)?.price ?? 0;

export function summaryHTML(t, { editable = true } = {}) {
  const s = getState();
  return `<div class="summary">
    <h2>Order summary</h2>
    <div class="sum-row"><span>Subtotal</span><span>${formatMoney(t.subtotal)}</span></div>
    ${t.discount ? `<div class="sum-row good"><span>Discount (${esc(t.promoApplied)})</span><span>−${formatMoney(t.discount)}</span></div>` : ''}
    <div class="sum-row"><span>Shipping · ${esc(SHIPPING_METHODS[s.shipping]?.label || '')}</span><span>${t.shipping ? formatMoney(t.shipping) : 'Free'}</span></div>
    <div class="sum-row total"><span>Total</span><strong>${formatMoney(t.total)}</strong></div>
    ${editable ? `<form class="promo-form" data-role="promo">
      <label for="promo">Promo code</label>
      <div class="row gap"><input id="promo" name="promo" value="${esc(s.promo)}" placeholder="e.g. WELCOME10" autocomplete="off"/><button class="btn small" type="submit">Apply</button></div>
      ${t.promoError ? `<p class="form-error">${esc(t.promoError)}</p>` : ''}
      ${t.promoApplied ? `<p class="good small">Code ${esc(t.promoApplied)} applied · <button type="button" class="link" data-role="remove-promo">Remove</button></p>` : '<p class="muted small">Try WELCOME10, TRYON15 or FREESHIP.</p>'}
    </form>` : ''}
  </div>`;
}

export function wirePromo(root, rerender) {
  root.addEventListener('submit', (e) => {
    if (e.target.dataset.role !== 'promo') return;
    e.preventDefault();
    update({ promo: new FormData(e.target).get('promo').trim().toUpperCase() });
    rerender();
  });
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-role="remove-promo"]')) {
      update({ promo: '' });
      rerender();
    }
  });
}

export default function cartView() {
  return {
    title: 'Your bag · Threadfold',
    html: '<div data-role="cart-page"></div>',
    mount(root) {
      const host = $('[data-role="cart-page"]', root);
      const render = () => {
        const s = getState();
        const t = totals(s.cart, priceOf, { shipping: s.shipping, promo: s.promo });
        host.innerHTML = s.cart.length
          ? `<h1>Your bag</h1>
            <div class="cart-layout">
              <div>${freeShippingBar(t.subtotal - t.discount)}${cartLinesHTML(s.cart)}</div>
              <div>${summaryHTML(t)}<a class="btn lg block" href="#/checkout">Continue to checkout</a><a class="link" href="#/shop">← Continue shopping</a></div>
            </div>`
          : `<div class="empty big"><h1>Your bag is empty</h1><p class="muted">Find something you like, or try a few things on first.</p><div class="row gap center"><a class="btn" href="#/shop">Shop now</a><a class="btn ghost" href="#/try-on">Virtual try-on</a></div></div>`;
      };
      render();
      wireCartLines(host, render);
      wirePromo(host, render);
      return { rerender: render };
    },
  };
}
