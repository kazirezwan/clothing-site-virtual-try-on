import { describe, it, expect } from 'vitest';
import { PRODUCTS, CATEGORIES } from '../src/data/products.js';
import { filterProducts, sortProducts, filtersFromParams, paramsFromFilters, allColors } from '../src/lib/catalog.js';
import { validateCheckout, orderNumber } from '../src/lib/checkout.js';
import { garmentSVG } from '../src/garments.js';
import { recommendSize } from '../src/views/product.js';

describe('catalogue data', () => {
  it('has unique ids and valid categories', () => {
    const ids = PRODUCTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PRODUCTS) {
      expect(CATEGORIES).toContain(p.category);
      expect(p.colors.length).toBeGreaterThan(0);
      expect(p.price).toBeGreaterThan(0);
      if (p.compareAt) expect(p.compareAt).toBeGreaterThan(p.price);
    }
  });

  it('renders every product as SVG', () => {
    for (const p of PRODUCTS) {
      const svg = garmentSVG({ type: p.type, color: p.colors[0].hex, pattern: p.pattern });
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg).toContain('</svg>');
    }
  });
});

describe('filters', () => {
  it('filters by category, colour, size, sale and price', () => {
    expect(filterProducts(PRODUCTS, { category: 'Hoodies' }).every((p) => p.category === 'Hoodies')).toBe(true);
    expect(filterProducts(PRODUCTS, { color: 'Navy' }).every((p) => p.colors.some((c) => c.name === 'Navy'))).toBe(true);
    expect(filterProducts(PRODUCTS, { size: 'XXL' }).every((p) => p.sizes.includes('XXL'))).toBe(true);
    expect(filterProducts(PRODUCTS, { sale: true }).every((p) => p.compareAt)).toBe(true);
    const band = filterProducts(PRODUCTS, { minPrice: 30, maxPrice: 60 });
    expect(band.length).toBeGreaterThan(0);
    expect(band.every((p) => p.price >= 30 && p.price <= 60)).toBe(true);
  });

  it('searches across name, description and colour, all words required', () => {
    const r = filterProducts(PRODUCTS, { q: 'navy hoodie' });
    expect(r.map((p) => p.id)).toContain('everyday-hoodie');
    expect(r.every((p) => p.type === 'hoodie' || p.category === 'Hoodies')).toBe(true);
    expect(filterProducts(PRODUCTS, { q: 'zzzz' })).toHaveLength(0);
  });

  it('sorts by price both ways', () => {
    const asc = sortProducts(PRODUCTS, 'price-asc').map((p) => p.price);
    expect(asc).toEqual([...asc].sort((a, b) => a - b));
    const desc = sortProducts(PRODUCTS, 'price-desc').map((p) => p.price);
    expect(desc).toEqual([...desc].sort((a, b) => b - a));
  });

  it('round-trips filters through the URL', () => {
    const f = { q: 'linen', category: 'Shirts', color: 'Sage', size: 'M', sale: true, minPrice: 30, maxPrice: 60, sort: 'price-asc' };
    const back = filtersFromParams(paramsFromFilters(f));
    expect(back).toEqual(f);
  });

  it('lists each colour once', () => {
    const names = allColors(PRODUCTS).map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('checkout', () => {
  const good = { fullName: 'Ada Lovelace', email: 'ada@example.com', address: '1 Main St', city: 'Brno', postalCode: '602 00', country: 'Czech Republic', terms: true };

  it('accepts a complete form', () => {
    expect(validateCheckout(good).valid).toBe(true);
  });

  it('flags missing and malformed fields', () => {
    const { valid, errors } = validateCheckout({ ...good, email: 'nope', fullName: ' ', terms: false, phone: 'abc' });
    expect(valid).toBe(false);
    expect(Object.keys(errors).sort()).toEqual(['email', 'fullName', 'phone', 'terms']);
  });

  it('makes readable order numbers', () => {
    expect(orderNumber(new Date('2026-11-30T10:00:00Z'), () => 0.5)).toMatch(/^TF-261130-[0-9A-Z]{4}$/);
  });
});

describe('size recommendation', () => {
  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  it('maps a chest measurement to a size', () => {
    expect(recommendSize(96, sizes)).toBe('M');
    expect(recommendSize(70, sizes)).toBe('XS');
    expect(recommendSize(130, sizes)).toBe('XXL');
    expect(recommendSize(NaN, sizes)).toBeNull();
  });
  it('sizes up when between bands', () => {
    expect(recommendSize(99.5, sizes)).toBe('L');
  });
});
