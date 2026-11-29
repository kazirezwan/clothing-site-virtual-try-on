import { getProduct } from '../data/products.js';
import { getState, update } from '../store.js';
import { totals, SHIPPING_METHODS, formatMoney } from '../lib/cart.js';
import { validateCheckout, orderNumber, PAYMENT_METHODS, DISTRICTS, isDhaka, demoQrPayload, normalisePhone } from '../lib/checkout.js';
import { summaryHTML, wirePromo } from './cart.js';
import { esc, $, $$, productImageURL, openModal, toast } from '../ui.js';

const priceOf = (id) => getProduct(id)?.price ?? 0;

function field(name, label, { type = 'text', autocomplete = '', required = true, value = '', placeholder = '', list = '', inputmode = '' } = {}) {
  return `<label class="field" data-field="${name}">
    <span>${label}${required ? '' : ' <em class="muted">(optional)</em>'}</span>
    <input name="${name}" type="${type}" autocomplete="${autocomplete}" ${required ? 'required' : ''} value="${esc(value)}"
      ${placeholder ? `placeholder="${esc(placeholder)}"` : ''} ${list ? `list="${list}"` : ''} ${inputmode ? `inputmode="${inputmode}"` : ''}/>
    <small class="form-error" hidden></small>
  </label>`;
}

function paymentPanel(method, total) {
  const amount = formatMoney(total);
  switch (method) {
    case 'bkash':
    case 'nagad': {
      const name = PAYMENT_METHODS[method].label;
      return `<p>You'll confirm <strong>${amount}</strong> in your ${name} account. A live store hands you over to ${name}'s own secure checkout. Kraze Wear never sees your PIN.</p>
        <p class="demo-note">Demo: no ${name} account is contacted and no money moves.</p>`;
    }
    case 'banglaqr':
      return `<div class="qr-wrap"><img data-role="qr" alt="Demo QR code (not payable)" width="148" height="148"/>
        <div><p>Scan with any bank or mobile wallet app that supports <strong>Bangla QR</strong> and pay <strong>${amount}</strong>.</p>
        <p class="demo-note">Demo QR: it only contains text and cannot be paid.</p></div></div>`;
    case 'card':
      return `<p>Visa, Mastercard and American Express are accepted. You enter your card details on the payment gateway's secure page (for example SSLCommerz), never on this site.</p>
        <p class="demo-note">Demo: this site never asks for or stores card details.</p>`;
    default:
      return `<p>Pay the delivery rider <strong>${amount}</strong> in cash when your parcel arrives. Please keep the exact amount ready if you can.</p>`;
  }
}

export default function checkout() {
  if (!getState().cart.length) {
    return {
      title: 'Checkout · Kraze Wear',
      html: `<div class="empty big"><h1>Nothing to check out yet</h1><a class="btn" href="#/shop">Go shopping</a></div>`,
    };
  }
  const draft = getState().checkoutDraft || {};
  const payment = PAYMENT_METHODS[getState().payment] ? getState().payment : 'bkash';
  return {
    title: 'Checkout · Kraze Wear',
    html: `
    <h1>Checkout</h1>
    <p class="notice">This is a demo store. Payments are simulated: nothing is charged and no card, PIN or wallet details are ever collected.</p>
    <div class="cart-layout">
      <form class="checkout" novalidate data-role="checkout">
        <fieldset><legend>Contact</legend>
          ${field('fullName', 'Full name', { autocomplete: 'name', value: draft.fullName })}
          <div class="two">
            ${field('phone', 'Mobile number', { type: 'tel', autocomplete: 'tel', value: draft.phone, placeholder: '01XXX-XXXXXX', inputmode: 'tel' })}
            ${field('email', 'Email', { type: 'email', autocomplete: 'email', required: false, value: draft.email })}
          </div>
        </fieldset>
        <fieldset><legend>Delivery address</legend>
          ${field('address', 'House, road, block', { autocomplete: 'street-address', value: draft.address, placeholder: 'House 12, Road 5, Block C' })}
          <div class="two">
            ${field('area', 'Area / thana', { autocomplete: 'address-level3', value: draft.area, placeholder: 'e.g. Dhanmondi' })}
            ${field('city', 'District / city', { autocomplete: 'address-level2', value: draft.city, list: 'districts', placeholder: 'e.g. Dhaka' })}
          </div>
          <datalist id="districts">${DISTRICTS.map((d) => `<option value="${esc(d)}"></option>`).join('')}</datalist>
          <div class="two">
            ${field('postalCode', 'Postal code', { required: false, value: draft.postalCode, inputmode: 'numeric', placeholder: '1209' })}
            <label class="field"><span>Country</span><input value="Bangladesh" disabled/></label>
          </div>
        </fieldset>
        <fieldset><legend>Delivery</legend>
          ${Object.entries(SHIPPING_METHODS).map(([k, m]) => `<label class="option"><input type="radio" name="shipping" value="${k}" ${getState().shipping === k ? 'checked' : ''}/> <span>${m.label}</span><strong>${m.price ? formatMoney(m.price) : 'Free'}</strong></label>`).join('')}
          <p class="muted small">Inside and outside Dhaka delivery is free on orders over ৳3,000.</p>
        </fieldset>
        <fieldset data-field="payment"><legend>Payment</legend>
          <div class="pay-grid" role="radiogroup" aria-label="Payment method">
            ${Object.entries(PAYMENT_METHODS).map(([k, m]) => `<label class="pay-option ${k}"><input type="radio" name="payment" value="${k}" ${payment === k ? 'checked' : ''}/>
              <span class="pay-mark" aria-hidden="true">${esc(m.tag)}</span><span class="pay-text"><strong>${esc(m.label)}</strong><small>${esc(m.hint)}</small></span></label>`).join('')}
          </div>
          <div class="pay-panel" data-role="pay-panel"></div>
          <small class="form-error" hidden></small>
        </fieldset>
        <label class="check" data-field="terms"><input type="checkbox" name="terms"/> I understand this is a demo: no payment is taken and no order will be delivered.<small class="form-error" hidden></small></label>
        <button class="btn lg block" type="submit" data-role="submit">Place order</button>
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
      const current = () => {
        const s = getState();
        return totals(s.cart, priceOf, { shipping: s.shipping, promo: s.promo });
      };

      const renderPayment = async () => {
        const method = new FormData(form).get('payment') || 'cod';
        const t = current();
        $('[data-role="pay-panel"]', root).innerHTML = paymentPanel(method, t.total);
        const m = PAYMENT_METHODS[method];
        $('[data-role="submit"]', root).textContent = m.online ? `Pay ${formatMoney(t.total)} with ${m.label}` : `Place order · ${formatMoney(t.total)} cash on delivery`;
        const qr = $('[data-role="qr"]', root);
        if (qr) {
          const QR = await import('qrcode');
          qr.src = await QR.toDataURL(demoQrPayload(t.total), { margin: 1, width: 296, color: { dark: '#1f1d1a', light: '#ffffff' } });
        }
      };
      const renderSummary = () => {
        sumHost.innerHTML = summaryHTML(current());
        renderPayment();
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
          const wrap = $('[data-field="city"]', form);
          if (wrap.classList.contains('invalid')) setFieldError(wrap, validateCheckout(read()).errors.city);
        }
        if (e.target.name === 'payment') {
          update({ payment: e.target.value });
          renderPayment();
        }
        if (e.target.name === 'city') {
          // Pick a sensible delivery option for the district.
          const s = getState().shipping;
          if (!isDhaka(e.target.value) && (s === 'dhaka' || s === 'express') && e.target.value.trim()) {
            $('input[name="shipping"][value="outside"]', form).checked = true;
            update({ shipping: 'outside' });
            renderSummary();
            toast('Switched to Outside Dhaka delivery for this address');
          } else if (isDhaka(e.target.value) && s === 'outside') {
            $('input[name="shipping"][value="dhaka"]', form).checked = true;
            update({ shipping: 'dhaka' });
            renderSummary();
          }
        }
      });
      form.addEventListener('input', (e) => {
        const { terms, payment, shipping, ...d } = read();
        update({ checkoutDraft: d });
        const wrap = e.target.closest('[data-field]');
        if (wrap?.classList.contains('invalid')) {
          const { errors } = validateCheckout(read());
          if (!errors[wrap.dataset.field]) setFieldError(wrap, '');
        }
      });
      form.addEventListener('focusout', (e) => {
        const wrap = e.target.closest('[data-field]');
        if (!wrap || e.target.type === 'checkbox' || e.target.type === 'radio' || !e.target.value) return;
        const { errors } = validateCheckout(read());
        setFieldError(wrap, errors[wrap.dataset.field]);
      });

      const placeOrder = (data) => {
        const s = getState();
        const t = current();
        const method = PAYMENT_METHODS[data.payment];
        const order = {
          id: orderNumber(),
          date: new Date().toISOString(),
          items: s.cart,
          totals: t,
          shipping: s.shipping,
          payment: data.payment,
          paymentStatus: method.online ? 'Paid (demo, nothing charged)' : 'Pay on delivery',
          customer: { fullName: data.fullName, phone: normalisePhone(data.phone), email: data.email || '', area: data.area, city: data.city },
        };
        update({ orders: [order, ...s.orders], cart: [], promo: '', checkoutDraft: {} });
        location.hash = `#/order/${order.id}`;
      };

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = read();
        const { valid, errors } = validateCheckout(data);
        showErrors(errors);
        if (!valid) {
          $('.invalid input, .invalid select', form)?.focus();
          return;
        }
        const method = PAYMENT_METHODS[data.payment];
        if (!method.online) return placeOrder(data);
        // Simulated payment step. A live store would redirect to the provider here.
        const total = formatMoney(current().total);
        openModal(
          `<div class="pay-sim" data-role="sim">
            <div class="spinner" aria-hidden="true"></div>
            <h2>Processing ${esc(method.label)} payment</h2>
            <p>Simulating a payment of <strong>${total}</strong>…</p>
            <p class="demo-note">Demo only: no money moves, and no ${esc(method.label)} account or card is contacted.</p>
          </div>`,
          {
            label: 'Demo payment',
            onMount(body, close) {
              setTimeout(() => {
                const box = $('[data-role="sim"]', body);
                if (!box) return;
                box.innerHTML = `<div class="tick">✓</div><h2>Payment simulated</h2><p>${total} via ${esc(method.label)} (demo).</p>`;
                setTimeout(() => {
                  close();
                  placeOrder(data);
                }, 900);
              }, 1300);
            },
          },
        );
      });
    },
  };
}
