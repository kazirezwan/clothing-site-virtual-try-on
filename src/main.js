import './styles.css';
import { subscribe } from './store.js';
import { renderCounters, renderDrawer, openDrawer, closeDrawer, wireCartLines } from './components.js';
import { $, ICONS } from './ui.js';
import home from './views/home.js';
import shop from './views/shop.js';
import product from './views/product.js';
import cartView from './views/cart.js';
import checkout from './views/checkout.js';
import { orderView, ordersView, wishlistView, notFound } from './views/misc.js';

// Route table: pattern -> view factory. The try-on view is loaded on demand so
// the MediaPipe bundle is only fetched when someone opens it.
const routes = [
  ['', home],
  ['shop', shop],
  ['product/:id', product],
  ['cart', cartView],
  ['checkout', checkout],
  ['order/:id', orderView],
  ['orders', ordersView],
  ['wishlist', wishlistView],
  ['try-on', () => import('./tryon/tryonView.js').then((m) => m.default)],
];

export function matchRoute(path) {
  const parts = path.split('/').filter(Boolean);
  for (const [pattern, view] of routes) {
    const pp = pattern.split('/').filter(Boolean);
    if (pp.length !== parts.length) continue;
    const params = {};
    if (pp.every((seg, i) => (seg.startsWith(':') ? ((params[seg.slice(1)] = decodeURIComponent(parts[i])), true) : seg === parts[i]))) {
      return { view, params, lazy: pattern === 'try-on' };
    }
  }
  return null;
}

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, qs = ''] = raw.split('?');
  return { path, query: new URLSearchParams(qs) };
}

let current = null;

async function render() {
  const { path, query } = parseHash();
  const app = $('#app');
  current?.destroy?.();
  current = null;
  closeDrawer();
  $('#filters')?.classList.remove('open');

  const m = matchRoute(path);
  let factory = m?.view;
  if (m?.lazy) {
    app.innerHTML = '<div class="loading">Loading try-on…</div>';
    factory = await m.view();
  }
  let v = factory ? factory({ params: m.params, query }) : null;
  if (!v) v = notFound();
  document.title = v.title || 'Kraze Wear';
  // Render into a fresh container so listeners from the previous view are
  // discarded together with its DOM.
  const host = document.createElement('div');
  host.className = 'view';
  host.innerHTML = v.html;
  app.replaceChildren(host);
  const mounted = v.mount?.(host) || {};
  current = { destroy: mounted.destroy, rerender: mounted.rerender };

  // Highlight the active nav link.
  document.querySelectorAll('.nav a').forEach((a) => {
    const target = a.getAttribute('href').replace(/^#\/?/, '').split('?')[0];
    a.classList.toggle('active', target === path.split('/')[0] && (a.dataset.exact ? location.hash === a.getAttribute('href') : true));
  });
  const search = $('#search-input');
  if (search && path === 'shop') search.value = query.get('q') || '';
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  app.focus({ preventScroll: true });
}

function shell() {
  document.body.insertAdjacentHTML(
    'afterbegin',
    `<a class="skip" href="#app">Skip to content</a>
    <div class="topbar">Demo store · Free delivery over ৳3,000 · bKash, Nagad, Bangla QR &amp; cards · Code <strong>WELCOME10</strong> for 10% off</div>
    <header class="header">
      <button class="icon-btn only-mobile" id="menu-btn" aria-label="Menu" aria-expanded="false">${ICONS.menu}</button>
      <a class="logo" href="#/" aria-label="Kraze Wear home">Kraze<span>Wear</span></a>
      <nav class="nav" id="nav" aria-label="Main">
        <a href="#/shop">Shop all</a>
        <a href="#/shop?sort=newest" data-exact="1">New in</a>
        <a href="#/shop?category=Hoodies" data-exact="1">Hoodies</a>
        <a href="#/shop?category=Dresses" data-exact="1">Dresses</a>
        <a href="#/shop?category=Kids" data-exact="1">Kids</a>
        <a href="#/shop?sale=1" data-exact="1" class="sale-link">Sale</a>
        <a href="#/try-on" class="tryon-link">${ICONS.camera}<span>Try-on</span></a>
      </nav>
      <form class="search" role="search" id="search-form">
        <label class="sr-only" for="search-input">Search products</label>
        <input id="search-input" type="search" placeholder="Search hoodies, linen, navy…" autocomplete="off"/>
        <button class="icon-btn" aria-label="Search">${ICONS.search}</button>
      </form>
      <div class="header-actions">
        <a class="icon-btn" href="#/wishlist" aria-label="Wishlist">${ICONS.heart}<span class="count" id="wish-count" hidden>0</span></a>
        <button class="icon-btn" id="cart-btn" aria-label="Shopping bag">${ICONS.cart}<span class="count" id="cart-count" hidden>0</span></button>
      </div>
    </header>
    <main id="app" tabindex="-1"></main>
    <footer class="footer">
      <div>
        <a class="logo" href="#/">Kraze<span>Wear</span></a>
        <p class="muted">A demo clothing store with an in-browser virtual try-on. Products, prices and orders are fictional; nothing is charged or shipped.</p>
      </div>
      <div><h3>Shop</h3><a href="#/shop">All clothing</a><a href="#/shop?sort=newest">New in</a><a href="#/shop?sale=1">Sale</a></div>
      <div><h3>Help</h3><a href="#/try-on">Virtual try-on</a><a href="#/orders">My orders</a><a href="#/wishlist">Wishlist</a></div>
      <div><h3>Privacy</h3><p class="muted small">Camera frames are processed locally with MediaPipe and never leave your device. Your bag and orders are kept in this browser only.</p></div>
    </footer>
    <div class="scrim" id="drawer-scrim" hidden></div>
    <aside class="drawer" id="drawer" aria-label="Shopping bag" aria-hidden="true">
      <div class="drawer-head"><h2>Your bag</h2><button class="icon-btn" id="drawer-close" aria-label="Close bag">${ICONS.close}</button></div>
      <div class="drawer-body"></div>
      <div class="drawer-foot"></div>
    </aside>`,
  );

  $('#cart-btn').addEventListener('click', openDrawer);
  $('#drawer-close').addEventListener('click', closeDrawer);
  $('#drawer-scrim').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => e.key === 'Escape' && closeDrawer());
  $('#drawer').addEventListener('click', (e) => {
    if (e.target.closest('a')) closeDrawer();
  });
  $('#search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('#search-input').value.trim();
    location.hash = q ? `#/shop?q=${encodeURIComponent(q)}` : '#/shop';
  });
  $('#menu-btn').addEventListener('click', () => {
    const nav = $('#nav');
    const open = nav.classList.toggle('open');
    $('#menu-btn').setAttribute('aria-expanded', open);
  });
  $('#nav').addEventListener('click', (e) => {
    if (e.target.closest('a')) $('#nav').classList.remove('open');
  });
}

function boot() {
  shell();
  wireCartLines($('#drawer .drawer-body'));
  renderCounters();
  subscribe(() => {
    renderCounters();
    if ($('#drawer').classList.contains('open')) renderDrawer();
    current?.rerender?.();
  });
  window.addEventListener('hashchange', render);
  render();
}

boot();
