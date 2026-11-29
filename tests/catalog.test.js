import { describe, it, expect } from 'vitest';
import { PRODUCTS, CATEGORIES, garmentOptions } from '../src/data/products.js';
import { filterProducts, sortProducts, filtersFromParams, paramsFromFilters, allColors } from '../src/lib/catalog.js';
import { validateCheckout, orderNumber, PAYMENT_METHODS, demoQrPayload } from '../src/lib/checkout.js';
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

  it('has a wordmark print on the signature pieces and no third-party marks', () => {
    const svg = garmentSVG(garmentOptions(PRODUCTS.find((p) => p.id === 'kraze-logo-tee'), '#2f55c8'));
    expect(svg).toContain('KRAZE');
    for (const p of PRODUCTS) expect(JSON.stringify(p).toLowerCase()).not.toMatch(/puma|nike|adidas/);
  });

  it('renders every product as SVG', () => {
    for (const p of PRODUCTS) {
      const svg = garmentSVG(garmentOptions(p, p.colors[0].hex));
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
    const band = filterProducts(PRODUCTS, { minPrice: 1000, maxPrice: 2000 });
    expect(band.length).toBeGreaterThan(0);
    expect(band.every((p) => p.price >= 1000 && p.price <= 2000)).toBe(true);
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
    const f = { q: 'linen', category: 'Shirts', color: 'Sage', size: 'M', sale: true, minPrice: 1000, maxPrice: 2000, sort: 'price-asc' };
    const back = filtersFromParams(paramsFromFilters(f));
    expect(back).toEqual(f);
  });

  it('lists each colour once', () => {
    const names = allColors(PRODUCTS).map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('checkout (Bangladesh)', () => {
  const good = { fullName: 'Kazi Rezwan', phone: '01712-345678', address: 'House 12, Road 5', area: 'Dhanmondi', city: 'Dhaka', shipping: 'dhaka', payment: 'bkash', terms: true };

  it('accepts a complete form', () => {
    expect(validateCheckout(good).valid).toBe(true);
    expect(validateCheckout({ ...good, phone: '+8801912345678', email: 'kazi@example.com', postalCode: '1209' }).valid).toBe(true);
  });

  it('flags missing and malformed fields', () => {
    const { valid, errors } = validateCheckout({ ...good, phone: '12345', fullName: ' ', terms: false, email: 'nope', postalCode: '12' });
    expect(valid).toBe(false);
    expect(Object.keys(errors).sort()).toEqual(['email', 'fullName', 'phone', 'postalCode', 'terms']);
  });

  it('rejects inside-Dhaka delivery to another district', () => {
    expect(validateCheckout({ ...good, city: 'Sylhet' }).errors.city).toMatch(/Outside Dhaka/);
    expect(validateCheckout({ ...good, city: 'Sylhet', shipping: 'outside' }).valid).toBe(true);
  });

  it('knows every payment method', () => {
    for (const m of ['bkash', 'nagad', 'banglaqr', 'card', 'cod']) expect(validateCheckout({ ...good, payment: m }).valid).toBe(true);
    expect(validateCheckout({ ...good, payment: 'paypal' }).errors.payment).toBeTruthy();
    expect(PAYMENT_METHODS.cod.online).toBe(false);
  });

  it('makes readable order numbers and a clearly fake QR payload', () => {
    expect(orderNumber(new Date('2026-11-30T10:00:00Z'), () => 0.5)).toMatch(/^KW-261130-[0-9A-Z]{4}$/);
    expect(demoQrPayload(2490)).toMatch(/NOT A REAL PAYMENT CODE.*BDT 2490/);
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
