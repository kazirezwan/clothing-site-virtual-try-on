// Pure filtering / sorting for the shop page.

export const SORTS = {
  featured: 'Featured',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
  newest: 'New arrivals',
  name: 'Name A–Z',
};

export function filterProducts(products, f = {}) {
  const q = (f.q || '').trim().toLowerCase();
  return products.filter((p) => {
    if (f.category && f.category !== 'All' && p.category !== f.category) return false;
    if (f.color && !p.colors.some((c) => c.name === f.color)) return false;
    if (f.size && !p.sizes.includes(f.size)) return false;
    if (f.sale && !p.compareAt) return false;
    if (f.minPrice != null && p.price < f.minPrice) return false;
    if (f.maxPrice != null && p.price > f.maxPrice) return false;
    if (q) {
      const hay = `${p.name} ${p.category} ${p.type} ${p.description} ${p.colors.map((c) => c.name).join(' ')}`.toLowerCase();
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    return true;
  });
}

export function sortProducts(products, sort = 'featured') {
  const list = [...products];
  switch (sort) {
    case 'price-asc':
      return list.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return list.sort((a, b) => b.price - a.price);
    case 'newest':
      return list.sort((a, b) => Number(b.tags.includes('new')) - Number(a.tags.includes('new')));
    case 'name':
      return list.sort((a, b) => a.name.localeCompare(b.name));
    default:
      return list.sort(
        (a, b) => Number(b.tags.includes('bestseller')) - Number(a.tags.includes('bestseller')),
      );
  }
}

export function allColors(products) {
  const seen = new Map();
  for (const p of products) for (const c of p.colors) if (!seen.has(c.name)) seen.set(c.name, c.hex);
  return [...seen.entries()].map(([name, hex]) => ({ name, hex }));
}

/** Parse filters from a URLSearchParams (hash query). */
export function filtersFromParams(params) {
  const num = (k) => (params.get(k) !== null && params.get(k) !== '' ? Number(params.get(k)) : null);
  return {
    q: params.get('q') || '',
    category: params.get('category') || 'All',
    color: params.get('color') || '',
    size: params.get('size') || '',
    sale: params.get('sale') === '1',
    minPrice: num('min'),
    maxPrice: num('max'),
    sort: params.get('sort') || 'featured',
  };
}

export function paramsFromFilters(f) {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  if (f.category && f.category !== 'All') p.set('category', f.category);
  if (f.color) p.set('color', f.color);
  if (f.size) p.set('size', f.size);
  if (f.sale) p.set('sale', '1');
  if (f.minPrice != null) p.set('min', String(f.minPrice));
  if (f.maxPrice != null) p.set('max', String(f.maxPrice));
  if (f.sort && f.sort !== 'featured') p.set('sort', f.sort);
  return p;
}
