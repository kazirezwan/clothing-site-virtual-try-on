// Pure cart logic. No DOM, no storage: easy to unit-test.

export const FREE_SHIPPING_THRESHOLD = 75;
export const SHIPPING_METHODS = {
  standard: { label: 'Standard (3–5 days)', price: 4.99 },
  express: { label: 'Express (1–2 days)', price: 12.99 },
  pickup: { label: 'Store pickup', price: 0 },
};
export const MAX_QTY = 10;

export const PROMO_CODES = {
  WELCOME10: { type: 'percent', value: 10, label: '10% off your order' },
  TRYON15: { type: 'percent', value: 15, label: '15% off, thanks for trying on', minSubtotal: 50 },
  FREESHIP: { type: 'shipping', label: 'Free shipping' },
};

export function lineKey(item) {
  return `${item.productId}|${item.color}|${item.size}`;
}

export function addItem(items, { productId, color, size, qty = 1 }) {
  const key = lineKey({ productId, color, size });
  const existing = items.find((i) => lineKey(i) === key);
  if (existing) {
    return items.map((i) =>
      lineKey(i) === key ? { ...i, qty: Math.min(MAX_QTY, i.qty + qty) } : i,
    );
  }
  return [...items, { productId, color, size, qty: Math.min(MAX_QTY, Math.max(1, qty)) }];
}

export function setQty(items, key, qty) {
  if (qty <= 0) return items.filter((i) => lineKey(i) !== key);
  return items.map((i) => (lineKey(i) === key ? { ...i, qty: Math.min(MAX_QTY, qty) } : i));
}

export function removeItem(items, key) {
  return items.filter((i) => lineKey(i) !== key);
}

export function itemCount(items) {
  return items.reduce((n, i) => n + i.qty, 0);
}

const round2 = (n) => Math.round(n * 100) / 100;

export function normalisePromo(code) {
  return (code || '').trim().toUpperCase();
}

/** Validate a promo code against a subtotal. Returns {ok, promo?, error?}. */
export function checkPromo(code, subtotal) {
  const c = normalisePromo(code);
  if (!c) return { ok: false, error: 'Enter a code' };
  const promo = PROMO_CODES[c];
  if (!promo) return { ok: false, error: 'That code is not valid' };
  if (promo.minSubtotal && subtotal < promo.minSubtotal) {
    return { ok: false, error: `This code needs a subtotal of at least $${promo.minSubtotal}` };
  }
  return { ok: true, code: c, promo };
}

/**
 * Compute totals.
 * @param items cart lines
 * @param priceOf (productId) => unit price
 * @param opts {shipping: key of SHIPPING_METHODS, promo: code}
 */
export function totals(items, priceOf, { shipping = 'standard', promo = '' } = {}) {
  const subtotal = round2(items.reduce((s, i) => s + priceOf(i.productId) * i.qty, 0));
  const check = promo ? checkPromo(promo, subtotal) : { ok: false };
  const active = check.ok ? check.promo : null;

  const discount = active && active.type === 'percent' ? round2((subtotal * active.value) / 100) : 0;

  const method = SHIPPING_METHODS[shipping] || SHIPPING_METHODS.standard;
  let shippingCost = method.price;
  if (items.length === 0) shippingCost = 0;
  else if (active && active.type === 'shipping') shippingCost = 0;
  else if (shipping === 'standard' && subtotal - discount >= FREE_SHIPPING_THRESHOLD) shippingCost = 0;

  const total = round2(Math.max(0, subtotal - discount + shippingCost));
  return {
    subtotal,
    discount,
    shipping: round2(shippingCost),
    total,
    promoApplied: check.ok ? check.code : null,
    promoError: promo && !check.ok ? check.error : null,
    toFreeShipping: round2(Math.max(0, FREE_SHIPPING_THRESHOLD - (subtotal - discount))),
  };
}

export function formatMoney(n) {
  return `$${n.toFixed(2)}`;
}
