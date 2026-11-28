import { describe, it, expect } from 'vitest';
import { addItem, setQty, removeItem, itemCount, totals, checkPromo, lineKey, MAX_QTY } from '../src/lib/cart.js';

const prices = { a: 20, b: 50 };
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
    const key = lineKey(c[0]);
    c = setQty(c, key, 0);
    expect(c).toHaveLength(0);
  });

  it('removes a line by key', () => {
    let c = addItem([], { productId: 'a', color: 'Black', size: 'M' });
    c = addItem(c, { productId: 'b', color: 'Navy', size: 'S' });
    c = removeItem(c, 'a|Black|M');
    expect(c.map((i) => i.productId)).toEqual(['b']);
  });
});

describe('totals', () => {
  it('charges standard shipping under the threshold', () => {
    const t = totals([{ productId: 'a', color: 'x', size: 'M', qty: 2 }], priceOf);
    expect(t.subtotal).toBe(40);
    expect(t.shipping).toBe(4.99);
    expect(t.total).toBe(44.99);
    expect(t.toFreeShipping).toBe(35);
  });

  it('gives free standard shipping at or above $75', () => {
    const t = totals([{ productId: 'b', color: 'x', size: 'M', qty: 2 }], priceOf);
    expect(t.shipping).toBe(0);
    expect(t.total).toBe(100);
  });

  it('still charges for express above the threshold', () => {
    const t = totals([{ productId: 'b', color: 'x', size: 'M', qty: 2 }], priceOf, { shipping: 'express' });
    expect(t.shipping).toBe(12.99);
  });

  it('applies a percentage promo before the free-shipping check', () => {
    // 80 - 10% = 72 -> below 75, so shipping is charged again
    const items = [{ productId: 'a', color: 'x', size: 'M', qty: 4 }];
    const t = totals(items, priceOf, { promo: 'welcome10' });
    expect(t.discount).toBe(8);
    expect(t.shipping).toBe(4.99);
    expect(t.total).toBe(76.99);
    expect(t.promoApplied).toBe('WELCOME10');
  });

  it('FREESHIP removes shipping even for express', () => {
    const t = totals([{ productId: 'a', color: 'x', size: 'M', qty: 1 }], priceOf, { shipping: 'express', promo: 'FREESHIP' });
    expect(t.shipping).toBe(0);
    expect(t.total).toBe(20);
  });

  it('reports invalid and below-minimum codes', () => {
    expect(checkPromo('NOPE', 100).ok).toBe(false);
    expect(checkPromo('TRYON15', 40).error).toMatch(/at least \$50/);
    expect(checkPromo(' tryon15 ', 60).ok).toBe(true);
    const t = totals([{ productId: 'a', color: 'x', size: 'M', qty: 1 }], priceOf, { promo: 'NOPE' });
    expect(t.promoError).toBe('That code is not valid');
    expect(t.discount).toBe(0);
  });

  it('is zero for an empty cart', () => {
    expect(totals([], priceOf).total).toBe(0);
  });
});
