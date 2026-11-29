import { describe, it, expect } from 'vitest';
import { addItem, setQty, removeItem, itemCount, totals, checkPromo, lineKey, MAX_QTY, formatMoney } from '../src/lib/cart.js';

// Prices in taka
const prices = { a: 800, b: 1600 };
const priceOf = (id) => prices[id];

describe('cart lines', () => {
  it('merges the same product, colour and size into one line', () => {
    let c = addItem([], { productId: 'a', color: 'Black', size: 'M' });
    c = addItem(c, { productId: 'a', color: 'Black', size: 'M', qty: 2 });
    expect(c).toHaveLength(1);
    expect(c[0].qty).toBe(3);
  });

  it('keeps different sizes as separate lines', () => {
    let c = addItem([], { productId: 'a', color: 'Black', size: 'M' });
    c = addItem(c, { productId: 'a', color: 'Black', size: 'L' });
    expect(c).toHaveLength(2);
    expect(itemCount(c)).toBe(2);
  });

  it('caps quantity and removes a line at zero', () => {
    let c = addItem([], { productId: 'a', color: 'Black', size: 'M', qty: 50 });
    expect(c[0].qty).toBe(MAX_QTY);
    c = setQty(c, lineKey(c[0]), 0);
    expect(c).toHaveLength(0);
  });

  it('removes a line by key', () => {
    let c = addItem([], { productId: 'a', color: 'Black', size: 'M' });
    c = addItem(c, { productId: 'b', color: 'Navy', size: 'S' });
    c = removeItem(c, 'a|Black|M');
    expect(c.map((i) => i.productId)).toEqual(['b']);
  });
});

describe('formatMoney', () => {
  it('shows whole taka with South Asian grouping', () => {
    expect(formatMoney(1290)).toBe('৳1,290');
    expect(formatMoney(125000)).toBe('৳1,25,000');
    expect(formatMoney(70.4)).toBe('৳70');
  });
});

describe('totals (BDT)', () => {
  it('charges inside-Dhaka delivery under the threshold', () => {
    const t = totals([{ productId: 'a', color: 'x', size: 'M', qty: 2 }], priceOf);
    expect(t.subtotal).toBe(1600);
    expect(t.shipping).toBe(70);
    expect(t.total).toBe(1670);
    expect(t.toFreeShipping).toBe(1400);
  });

  it('charges more outside Dhaka', () => {
    const t = totals([{ productId: 'a', color: 'x', size: 'M', qty: 1 }], priceOf, { shipping: 'outside' });
    expect(t.shipping).toBe(130);
  });

  it('gives free delivery at or above ৳3,000 inside and outside Dhaka', () => {
    const items = [{ productId: 'b', color: 'x', size: 'M', qty: 2 }];
    expect(totals(items, priceOf).shipping).toBe(0);
    expect(totals(items, priceOf, { shipping: 'outside' }).shipping).toBe(0);
    expect(totals(items, priceOf).total).toBe(3200);
  });

  it('still charges for same-day express above the threshold', () => {
    const t = totals([{ productId: 'b', color: 'x', size: 'M', qty: 2 }], priceOf, { shipping: 'express' });
    expect(t.shipping).toBe(200);
  });

  it('applies a percentage promo before the free-delivery check', () => {
    // 3200 - 10% = 2880 -> below 3000, so delivery is charged again
    const t = totals([{ productId: 'a', color: 'x', size: 'M', qty: 4 }], priceOf, { promo: 'welcome10' });
    expect(t.discount).toBe(320);
    expect(t.shipping).toBe(70);
    expect(t.total).toBe(2950);
    expect(t.promoApplied).toBe('WELCOME10');
  });

  it('FREESHIP removes delivery even for express', () => {
    const t = totals([{ productId: 'a', color: 'x', size: 'M', qty: 1 }], priceOf, { shipping: 'express', promo: 'FREESHIP' });
    expect(t.shipping).toBe(0);
    expect(t.total).toBe(800);
  });

  it('reports invalid and below-minimum codes', () => {
    expect(checkPromo('NOPE', 5000).ok).toBe(false);
    expect(checkPromo('TRYON15', 1500).error).toMatch(/৳2,000/);
    expect(checkPromo(' tryon15 ', 2400).ok).toBe(true);
    const t = totals([{ productId: 'a', color: 'x', size: 'M', qty: 1 }], priceOf, { promo: 'NOPE' });
    expect(t.promoError).toBe('That code is not valid');
    expect(t.discount).toBe(0);
  });

  it('falls back to inside-Dhaka for an unknown shipping key', () => {
    const t = totals([{ productId: 'a', color: 'x', size: 'M', qty: 1 }], priceOf, { shipping: 'standard' });
    expect(t.shipping).toBe(70);
  });

  it('is zero for an empty cart', () => {
    expect(totals([], priceOf).total).toBe(0);
  });
});
