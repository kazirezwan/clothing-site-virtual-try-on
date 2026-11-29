import { getProduct, PRODUCTS } from '../data/products.js';
import { getState } from '../store.js';
import { formatMoney, SHIPPING_METHODS } from '../lib/cart.js';
import { PAYMENT_METHODS } from '../lib/checkout.js';
import { productCard, wireCards } from '../components.js';
import { esc, $, productImageURL, ICONS } from '../ui.js';

export function orderView({ params }) {
  const o = getState().orders.find((x) => x.id === params.id);
  if (!o) return null;
  const eta = new Date(o.date);
  eta.setDate(eta.getDate() + ({ express: 0, dhaka: 2, outside: 5, pickup: 1 }[o.shipping] ?? 3));
  return {
    title: `Order ${o.id} · Kraze Wear`,
    html: `<div class="confirm">
      <div class="tick">${ICONS.check}</div>
      <h1>Thank you, ${esc(o.customer.fullName.split(' ')[0])}!</h1>
      <p>Your demo order <strong>${esc(o.id)}</strong> has been placed.</p>
      <p class="muted">${o.shipping === 'pickup' ? 'Ready for pickup' : `Estimated delivery to ${esc([o.customer.area, o.customer.city].filter(Boolean).join(', '))}`} by <strong>${eta.toDateString()}</strong>. In a real store we would text the tracking link to ${esc(o.customer.phone || o.customer.email || 'you')}.</p>
      <p class="pay-status"><strong>Payment:</strong> ${esc(PAYMENT_METHODS[o.payment]?.label || 'Cash on delivery')} · ${esc(o.paymentStatus || '')}</p>
      <div class="mini-lines">${o.items.map((i) => {
        const p = getProduct(i.productId);
        return p ? `<div class="mini-line"><img src="${productImageURL(p, i.color)}" alt="" width="48" height="60"/><span>${esc(p.name)}<br/><small class="muted">${esc(i.color)} · ${esc(i.size)} · ×${i.qty}</small></span><strong>${formatMoney(p.price * i.qty)}</strong></div>` : '';
      }).join('')}</div>
      <div class="summary">
        <div class="sum-row"><span>Subtotal</span><span>${formatMoney(o.totals.subtotal)}</span></div>
        ${o.totals.discount ? `<div class="sum-row good"><span>Discount</span><span>−${formatMoney(o.totals.discount)}</span></div>` : ''}
        <div class="sum-row"><span>${esc(SHIPPING_METHODS[o.shipping]?.label || 'Shipping')}</span><span>${o.totals.shipping ? formatMoney(o.totals.shipping) : 'Free'}</span></div>
        <div class="sum-row total"><span>Total</span><strong>${formatMoney(o.totals.total)}</strong></div>
      </div>
      <div class="row gap center"><a class="btn" href="#/shop">Keep shopping</a><a class="btn ghost" href="#/orders">My orders</a></div>
    </div>`,
  };
}

export function ordersView() {
  const { orders } = getState();
  return {
    title: 'My orders · Kraze Wear',
    html: `<h1>My orders</h1>${orders.length
      ? `<table class="table orders"><thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Total</th></tr></thead><tbody>${orders.map((o) => `<tr><td><a href="#/order/${esc(o.id)}">${esc(o.id)}</a></td><td>${new Date(o.date).toLocaleDateString()}</td><td>${o.items.reduce((n, i) => n + i.qty, 0)}</td><td>${formatMoney(o.totals.total)}</td></tr>`).join('')}</tbody></table>
        <p class="muted small">Orders are stored only in this browser.</p>`
      : '<div class="empty"><p>No orders yet.</p><a class="btn" href="#/shop">Start shopping</a></div>'}`,
  };
}

export function wishlistView() {
  const items = getState().wishlist.map(getProduct).filter(Boolean);
  return {
    title: 'Wishlist · Kraze Wear',
    html: `<h1>Wishlist</h1>${items.length
      ? `<div class="grid" data-role="cards">${items.map(productCard).join('')}</div>`
      : `<div class="empty"><p>Tap the heart on any item to save it here.</p><a class="btn" href="#/shop">Browse the shop</a></div>`}`,
    mount(root) {
      const c = $('[data-role="cards"]', root);
      if (c) wireCards(c);
    },
  };
}

export function notFound() {
  const picks = PRODUCTS.slice(0, 4);
  return {
    title: 'Page not found · Kraze Wear',
    html: `<div class="empty big"><h1>We couldn't find that page</h1><a class="btn" href="#/">Back to home</a></div>
      <section><div class="section-head"><h2>Popular right now</h2></div><div class="grid" data-role="cards">${picks.map(productCard).join('')}</div></section>`,
    mount(root) {
      wireCards($('[data-role="cards"]', root));
    },
  };
}
