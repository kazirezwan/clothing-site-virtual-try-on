import { getProduct } from '../data/products.js';
import { getState, update } from '../store.js';
import { totals, SHIPPING_METHODS, formatMoney } from '../lib/cart.js';
import { validateCheckout, orderNumber } from '../lib/checkout.js';
import { summaryHTML, wirePromo } from './cart.js';
import { esc, $, $$, productImageURL } from '../ui.js';

const priceOf = (id) => getProduct(id)?.price ?? 0;

const COUNTRIES = ['Bangladesh', 'Czech Republic', 'Germany', 'India', 'United Kingdom', 'United States', 'Other'];

function field(name, label, { type = 'text', autocomplete = '', required = true, value = '' } = {}) {
  return `<label class="field" data-field="${name}">
    <span>${label}${required ? '' : ' <em class="muted">(optional)</em>'}</span>
    <input name="${name}" type="${type}" autocomplete="${autocomplete}" ${required ? 'required' : ''} value="${esc(value)}"/>
    <small class="form-error" hidden></small>
  </label>`;
}

export default function checkout() {
  if (!getState().cart.length) {
    return {
      title: 'Checkout · Threadfold',
      html: `<div class="empty big"><h1>Nothing to check out yet</h1><a class="btn" href="#/shop">Go shopping</a></div>`,
    };
  }
  const draft = getState().checkoutDraft || {};
  return {
    title: 'Checkout · Threadfold',
    html: `
    <h1>Checkout</h1>
    <p class="notice">This is a demo store. No payment is taken and no card details are collected.</p>
    <div class="cart-layout">
      <form class="checkout" novalidate data-role="checkout">
        <fieldset><legend>Contact</legend>
          ${field('fullName', 'Full name', { autocomplete: 'name', value: draft.fullName })}
          <div class="two">
            ${field('email', 'Email', { type: 'email', autocomplete: 'email', value: draft.email })}
            ${field('phone', 'Phone', { type: 'tel', autocomplete: 'tel', required: false, value: draft.phone })}
          </div>
        </fieldset>
        <fieldset><legend>Delivery address</legend>
          ${field('address', 'Street address', { autocomplete: 'street-address', value: draft.address })}
          <div class="two">
            ${field('city', 'City', { autocomplete: 'address-level2', value: draft.city })}
            ${field('postalCode', 'Postal code', { autocomplete: 'postal-code', value: draft.postalCode })}
          </div>
          <label class="field" data-field="country"><span>Country</span>
            <select name="country" autocomplete="country-name" required>
              <option value="">Choose…</option>
              ${COUNTRIES.map((c) => `<option ${draft.country === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select><small class="form-error" hidden></small></label>
        </fieldset>
        <fieldset><legend>Delivery method</legend>
          ${Object.entries(SHIPPING_METHODS).map(([k, m]) => `<label class="option"><input type="radio" name="shipping" value="${k}" ${getState().shipping === k ? 'checked' : ''}/> <span>${m.label}</span><strong>${m.price ? formatMoney(m.price) : 'Free'}</strong></label>`).join('')}
          <p class="muted small">Standard shipping is free over $75.</p>
        </fieldset>
        <fieldset><legend>Payment</legend>
          <label class="option"><input type="radio" name="payment" value="cod" checked/> <span>Cash on delivery</span></label>
          <label class="option"><input type="radio" name="payment" value="demo"/> <span>Demo payment (nothing is charged)</span></label>
        </fieldset>
        <label class="check" data-field="terms"><input type="checkbox" name="terms"/> I understand this is a demo and no real order will be shipped.<small class="form-error" hidden></small></label>
        <button class="btn lg block" type="submit">Place order</button>
      </form>
      <div>
        <div class="mini-lines">${getState().cart.map((i) => {
          const p = getProduct(i.productId);
          return `<div class="mini-line"><img src="${productImageURL(p, i.color)}" alt="" width="48" height="60"/><span>${esc(p.name)}<br/><small class="muted">${esc(i.color)} · ${esc(i.size)} · ×${i.qty}</small></span><strong>${formatMoney(p.price * i.qty)}</strong></div>`;
        }).join('')}</div>
        <div data-role="summary"></div>
      </div>
    </div>`,
    mount(root) {
      const form = $('[data-role="checkout"]', root);
      const sumHost = $('[data-role="summary"]', root);
      const renderSummary = () => {
        const s = getState();
        sumHost.innerHTML = summaryHTML(totals(s.cart, priceOf, { shipping: s.shipping, promo: s.promo }));
      };
      renderSummary();
      wirePromo(sumHost, renderSummary);

      const read = () => {
        const fd = new FormData(form);
        return Object.fromEntries([...fd.entries()].concat([['terms', fd.get('terms') === 'on']]));
      };
      const setFieldError = (wrap, msg) => {
        const small = $('.form-error', wrap);
        wrap.classList.toggle('invalid', !!msg);
        small.hidden = !msg;
        small.textContent = msg || '';
      };
      const showErrors = (errors) => {
        $$('[data-field]', form).forEach((wrap) => setFieldError(wrap, errors[wrap.dataset.field]));
      };

      form.addEventListener('change', (e) => {
        if (e.target.name === 'shipping') {
          update({ shipping: e.target.value });
          renderSummary();
        }
      });
      form.addEventListener('input', (e) => {
        const { terms, payment, shipping, ...d } = read();
        update({ checkoutDraft: d });
        // Clear an error as soon as the field becomes valid.
        const wrap = e.target.closest('[data-field]');
        if (wrap?.classList.contains('invalid')) {
          const { errors } = validateCheckout(read());
          if (!errors[wrap.dataset.field]) setFieldError(wrap, '');
        }
      });
      // Validate a field once the shopper leaves it (only if they typed something).
      form.addEventListener('focusout', (e) => {
        const wrap = e.target.closest('[data-field]');
        if (!wrap || e.target.type === 'checkbox' || !e.target.value) return;
        const { errors } = validateCheckout(read());
        setFieldError(wrap, errors[wrap.dataset.field]);
      });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = read();
        const { valid, errors } = validateCheckout(data);
        showErrors(errors);
        if (!valid) {
          $('.invalid input, .invalid select', form)?.focus();
          return;
        }
        const s = getState();
        const t = totals(s.cart, priceOf, { shipping: s.shipping, promo: s.promo });
        const order = {
          id: orderNumber(),
          date: new Date().toISOString(),
          items: s.cart,
          totals: t,
          shipping: s.shipping,
          payment: data.payment,
          customer: { fullName: data.fullName, email: data.email, city: data.city, country: data.country },
        };
        update({ orders: [order, ...s.orders], cart: [], promo: '', checkoutDraft: {} });
        location.hash = `#/order/${order.id}`;
      });
    },
  };
}
