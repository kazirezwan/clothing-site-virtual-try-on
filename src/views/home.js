import { PRODUCTS, CATEGORIES } from '../data/products.js';
import { productCard, wireCards } from '../components.js';
import { garmentDataURL } from '../garments.js';
import { ICONS } from '../ui.js';
import { getState } from '../store.js';
import { getProduct } from '../data/products.js';

const CATEGORY_ART = {
  'T-Shirts': { type: 'tee', color: '#2f55c8', fabric: 'jersey', print: { kind: 'wordmark', text: 'KRAZE', sub: 'WEAR', ink: '#ffffff' } },
  Tops: { type: 'tank', color: '#9fb59a' },
  Shirts: { type: 'shirt', color: '#8fb8de' },
  Sweaters: { type: 'sweater', color: '#6e2236' },
  Hoodies: { type: 'hoodie', color: '#d8a1b4', fabric: 'fleece', print: { kind: 'wordmark', text: 'KRAZE', ink: '#ffffff' } },
  Jackets: { type: 'jacket', color: '#3f5f86', fabric: 'denim', variant: 'trucker' },
  Dresses: { type: 'maxidress', color: '#f3d55b', fabric: 'chiffon' },
  Kids: { type: 'tee', color: '#6f93b8', fabric: 'jersey', print: { kind: 'wordmark', text: 'KRAZE', ink: '#ffffff', ink2: '#1f2a44', twoTone: true } },
};

export default function home() {
  const best = PRODUCTS.filter((p) => p.tags.includes('bestseller')).slice(0, 8);
  const fresh = PRODUCTS.filter((p) => p.tags.includes('new')).slice(0, 4);
  const recent = getState().recent.map(getProduct).filter(Boolean).slice(0, 4);

  return {
    title: 'Kraze Wear: everyday clothing with virtual try-on',
    html: `
    <section class="hero">
      <div class="hero-text">
        <p class="eyebrow">New season · Free delivery over ৳3,000</p>
        <h1>See it on you <em>before</em> it ships.</h1>
        <p class="lead">Browse everyday essentials and try them on live with your camera. The body tracking runs entirely in your browser, so no video ever leaves your device.</p>
        <div class="row gap wrap">
          <a class="btn lg" href="#/shop">Shop the collection</a>
          <a class="btn lg ghost" href="#/try-on">${ICONS.camera}<span>Open virtual try-on</span></a>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <img class="h1" src="${garmentDataURL({ type: 'hoodie', color: '#d8a1b4', fabric: 'fleece', print: { kind: 'wordmark', text: 'KRAZE', ink: '#ffffff' } })}" alt=""/>
        <img class="h2" src="${garmentDataURL({ type: 'jacket', color: '#3f5f86', fabric: 'denim', variant: 'trucker' })}" alt=""/>
        <img class="h3" src="${garmentDataURL({ type: 'maxidress', color: '#f3d55b', fabric: 'chiffon' })}" alt=""/>
      </div>
    </section>

    <section class="usp">
      <div><strong>Live try-on</strong><span>Camera-based fitting for every item</span></div>
      <div><strong>Free returns</strong><span>30 days, no questions asked</span></div>
      <div><strong>Fast delivery</strong><span>Express in 1–2 days</span></div>
      <div><strong>Better materials</strong><span>Organic and recycled fibres</span></div>
    </section>

    <section>
      <div class="section-head"><h2>Shop by category</h2><a class="link" href="#/shop">View all →</a></div>
      <div class="cats">${CATEGORIES.map((c) => {
        const a = CATEGORY_ART[c];
        return `<a class="cat" href="#/shop?category=${encodeURIComponent(c)}"><img src="${garmentDataURL(a)}" alt="" loading="lazy"/><span>${c}</span></a>`;
      }).join('')}</div>
    </section>

    <section>
      <div class="section-head"><h2>Bestsellers</h2><a class="link" href="#/shop?sort=featured">Shop bestsellers →</a></div>
      <div class="grid" data-role="cards">${best.map(productCard).join('')}</div>
    </section>

    <section class="promo">
      <div>
        <h2>Not sure about the fit?</h2>
        <p>Stand back from your webcam, pick a garment and see it follow your shoulders in real time. Snap a photo to compare colours side by side.</p>
        <p class="muted">Use code <strong>TRYON15</strong> for 15% off orders over ৳2,000.</p>
      </div>
      <a class="btn lg light" href="#/try-on">${ICONS.camera}<span>Start try-on</span></a>
    </section>

    <section>
      <div class="section-head"><h2>Just landed</h2><a class="link" href="#/shop?sort=newest">See what's new →</a></div>
      <div class="grid" data-role="cards">${fresh.map(productCard).join('')}</div>
    </section>

    ${recent.length ? `<section>
      <div class="section-head"><h2>Recently viewed</h2></div>
      <div class="grid" data-role="cards">${recent.map(productCard).join('')}</div>
    </section>` : ''}
    `,
    mount(root) {
      root.querySelectorAll('[data-role="cards"]').forEach(wireCards);
    },
  };
}
