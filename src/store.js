// App state with localStorage persistence and a tiny pub/sub.

const KEY = 'krazewear:v2'; // v2: prices in taka

function safeLoad() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const defaults = { cart: [], wishlist: [], orders: [], recent: [], promo: '', shipping: 'dhaka', payment: 'bkash' };

const state = { ...defaults, ...(safeLoad() || {}) };
const listeners = new Set();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}

export function getState() {
  return state;
}

export function update(patch) {
  Object.assign(state, typeof patch === 'function' ? patch(state) : patch);
  persist();
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function toggleWishlist(id) {
  const has = state.wishlist.includes(id);
  update({ wishlist: has ? state.wishlist.filter((x) => x !== id) : [...state.wishlist, id] });
  return !has;
}

export function pushRecent(id) {
  update({ recent: [id, ...state.recent.filter((x) => x !== id)].slice(0, 8) });
}
