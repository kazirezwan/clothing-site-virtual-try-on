// Demo catalogue. The brand, products and prices are fictional.

const C = {
  white: { name: 'White', hex: '#f4f2ee' },
  black: { name: 'Black', hex: '#23232a' },
  navy: { name: 'Navy', hex: '#24365c' },
  grey: { name: 'Heather Grey', hex: '#9a9ca3' },
  olive: { name: 'Olive', hex: '#6b7140' },
  sand: { name: 'Sand', hex: '#d9c4a0' },
  rust: { name: 'Rust', hex: '#b5532f' },
  sky: { name: 'Sky Blue', hex: '#8fb8de' },
  sage: { name: 'Sage', hex: '#9fb59a' },
  burgundy: { name: 'Burgundy', hex: '#6e2236' },
  mustard: { name: 'Mustard', hex: '#d6a23a' },
  blush: { name: 'Blush', hex: '#e7b7b0' },
  forest: { name: 'Forest', hex: '#2f5240' },
  cobalt: { name: 'Cobalt', hex: '#2f55b5' },
  lilac: { name: 'Lilac', hex: '#b6a3d6' },
  charcoal: { name: 'Charcoal', hex: '#45474d' },
  cream: { name: 'Cream', hex: '#efe6d2' },
  denim: { name: 'Denim', hex: '#4a6688' },
  coral: { name: 'Coral', hex: '#e9775d' },
  teal: { name: 'Teal', hex: '#1f7a78' },
};

const TOP_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const DRESS_SIZES = ['XS', 'S', 'M', 'L', 'XL'];

export const CATEGORIES = ['T-Shirts', 'Tops', 'Shirts', 'Sweaters', 'Hoodies', 'Jackets', 'Dresses'];

export const PRODUCTS = [
  { id: 'essential-tee', name: 'Essential Crew Tee', category: 'T-Shirts', type: 'tee', price: 22, colors: [C.white, C.black, C.navy, C.grey, C.olive], sizes: TOP_SIZES, tags: ['bestseller'], material: '100% organic cotton, 180 gsm', fit: 'Regular fit', description: 'The everyday tee: a soft mid-weight jersey with a tidy crew neck that keeps its shape wash after wash.' },
  { id: 'heavyweight-tee', name: 'Heavyweight Boxy Tee', category: 'T-Shirts', type: 'tee', price: 34, colors: [C.sand, C.charcoal, C.rust, C.cream], sizes: TOP_SIZES, tags: ['new'], material: '100% cotton, 260 gsm', fit: 'Boxy, dropped shoulder', description: 'A dense, structured tee with a relaxed boxy cut. Built to drape rather than cling.' },
  { id: 'breton-tee', name: 'Breton Stripe Tee', category: 'T-Shirts', type: 'tee', pattern: 'stripes', price: 29, compareAt: 38, colors: [C.navy, C.burgundy, C.forest], sizes: TOP_SIZES, tags: ['sale'], material: '95% cotton, 5% elastane', fit: 'Slim fit', description: 'Classic sailor stripes on a slightly stretchy jersey. Pairs with everything from denim to linen.' },
  { id: 'polka-tee', name: 'Polka Dot Tee', category: 'T-Shirts', type: 'tee', pattern: 'dots', price: 26, colors: [C.black, C.cobalt, C.coral], sizes: TOP_SIZES, tags: [], material: '100% cotton', fit: 'Regular fit', description: 'A playful dot print on a breathable everyday cotton tee.' },
  { id: 'rib-tank', name: 'Ribbed Tank Top', category: 'Tops', type: 'tank', price: 18, colors: [C.white, C.black, C.sage, C.blush], sizes: TOP_SIZES, tags: ['bestseller'], material: '92% cotton, 8% elastane rib', fit: 'Fitted', description: 'A close-fitting rib tank for layering or wearing on its own in warm weather.' },
  { id: 'muscle-tank', name: 'Relaxed Muscle Tank', category: 'Tops', type: 'tank', price: 21, colors: [C.grey, C.olive, C.teal], sizes: TOP_SIZES, tags: [], material: '100% cotton slub', fit: 'Relaxed', description: 'Deep armholes and a loose body for training days or the beach.' },
  { id: 'waffle-longsleeve', name: 'Waffle Long Sleeve', category: 'Tops', type: 'longsleeve', price: 36, colors: [C.cream, C.charcoal, C.sky], sizes: TOP_SIZES, tags: ['new'], material: '100% cotton waffle knit', fit: 'Regular fit', description: 'A textured waffle knit that traps warmth without the bulk. Great as a base layer.' },
  { id: 'striped-longsleeve', name: 'Striped Long Sleeve', category: 'Tops', type: 'longsleeve', pattern: 'stripes', price: 32, colors: [C.cobalt, C.black, C.rust], sizes: TOP_SIZES, tags: [], material: '100% cotton jersey', fit: 'Regular fit', description: 'Bold stripes on a long-sleeve jersey for cooler days.' },
  { id: 'oxford-shirt', name: 'Oxford Button-Down', category: 'Shirts', type: 'shirt', price: 48, colors: [C.white, C.sky, C.sand], sizes: TOP_SIZES, tags: ['bestseller'], material: '100% cotton oxford cloth', fit: 'Tailored fit', description: 'A button-down collar shirt in a soft oxford weave. Smart enough for work, easy enough for weekends.' },
  { id: 'flannel-shirt', name: 'Brushed Flannel Check', category: 'Shirts', type: 'shirt', pattern: 'check', price: 52, compareAt: 64, colors: [C.rust, C.forest, C.navy], sizes: TOP_SIZES, tags: ['sale'], material: '100% brushed cotton flannel', fit: 'Relaxed fit', description: 'A warm brushed flannel with a classic check. Wear it buttoned or open over a tee.' },
  { id: 'linen-shirt', name: 'Linen Camp Shirt', category: 'Shirts', type: 'shirt', price: 58, colors: [C.cream, C.sage, C.lilac], sizes: TOP_SIZES, tags: ['new'], material: '100% European linen', fit: 'Relaxed fit', description: 'Light, airy linen that softens with every wear. Made for hot afternoons.' },
  { id: 'denim-shirt', name: 'Washed Denim Shirt', category: 'Shirts', type: 'shirt', price: 62, colors: [C.denim, C.navy], sizes: TOP_SIZES, tags: [], material: '100% cotton denim, 8 oz', fit: 'Regular fit', description: 'A mid-weight denim shirt with a lived-in wash. Layer it like a light jacket.' },
  { id: 'merino-crew', name: 'Merino Crew Sweater', category: 'Sweaters', type: 'sweater', price: 79, colors: [C.charcoal, C.burgundy, C.forest, C.cream], sizes: TOP_SIZES, tags: ['bestseller'], material: '100% extra-fine merino wool', fit: 'Regular fit', description: 'A fine-gauge merino knit that regulates temperature and resists odour.' },
  { id: 'chunky-knit', name: 'Chunky Knit Sweater', category: 'Sweaters', type: 'sweater', price: 89, compareAt: 110, colors: [C.cream, C.mustard, C.sage], sizes: TOP_SIZES, tags: ['sale'], material: '60% wool, 40% recycled polyamide', fit: 'Oversized', description: 'A cosy, generous knit for the coldest days. Ribbed cuffs and hem.' },
  { id: 'striped-sweater', name: 'Striped Cotton Sweater', category: 'Sweaters', type: 'sweater', pattern: 'stripes', price: 68, colors: [C.navy, C.charcoal], sizes: TOP_SIZES, tags: [], material: '100% cotton', fit: 'Regular fit', description: 'A breathable cotton knit with bold horizontal stripes.' },
  { id: 'everyday-hoodie', name: 'Everyday Hoodie', category: 'Hoodies', type: 'hoodie', price: 64, colors: [C.grey, C.black, C.navy, C.olive, C.blush], sizes: TOP_SIZES, tags: ['bestseller'], material: '80% cotton, 20% recycled polyester fleece', fit: 'Regular fit', description: 'A brushed-back fleece hoodie with a roomy hood, kangaroo pocket and flat drawcords.' },
  { id: 'heavy-hoodie', name: 'Heavyweight Hoodie', category: 'Hoodies', type: 'hoodie', price: 82, colors: [C.charcoal, C.rust, C.forest], sizes: TOP_SIZES, tags: ['new'], material: '100% cotton, 450 gsm', fit: 'Boxy fit', description: 'A dense, premium-weight hoodie with a structured hood that stays up.' },
  { id: 'colour-hoodie', name: 'Colour Pop Hoodie', category: 'Hoodies', type: 'hoodie', price: 58, compareAt: 72, colors: [C.cobalt, C.coral, C.mustard, C.lilac], sizes: TOP_SIZES, tags: ['sale'], material: '70% cotton, 30% polyester', fit: 'Relaxed fit', description: 'A lighter-weight hoodie in bright seasonal colours.' },
  { id: 'chore-jacket', name: 'Canvas Chore Jacket', category: 'Jackets', type: 'jacket', price: 119, colors: [C.olive, C.navy, C.sand], sizes: TOP_SIZES, tags: ['bestseller'], material: '100% cotton canvas, 12 oz', fit: 'Regular fit', description: 'A workwear-inspired jacket in tough canvas with patch pockets. Gets better with age.' },
  { id: 'denim-jacket', name: 'Classic Denim Jacket', category: 'Jackets', type: 'jacket', price: 105, colors: [C.denim, C.black], sizes: TOP_SIZES, tags: [], material: '100% cotton denim, 12 oz', fit: 'Regular fit', description: 'The timeless trucker jacket in a mid-wash denim.' },
  { id: 'bomber-jacket', name: 'Nylon Bomber', category: 'Jackets', type: 'jacket', price: 129, compareAt: 159, colors: [C.black, C.forest, C.burgundy], sizes: TOP_SIZES, tags: ['sale'], material: 'Recycled nylon shell, polyester lining', fit: 'Regular fit', description: 'A lightweight bomber with a water-repellent finish and ribbed trims.' },
  { id: 'slip-dress', name: 'Satin Midi Dress', category: 'Dresses', type: 'dress', price: 89, colors: [C.black, C.burgundy, C.sage, C.blush], sizes: DRESS_SIZES, tags: ['new'], material: '100% recycled polyester satin', fit: 'Bias cut', description: 'A fluid satin midi that skims the body. Dress it up or layer it with a knit.' },
  { id: 'gingham-dress', name: 'Gingham Sundress', category: 'Dresses', type: 'dress', pattern: 'check', price: 74, colors: [C.sky, C.coral, C.sage], sizes: DRESS_SIZES, tags: [], material: '100% cotton poplin', fit: 'Fitted waist, A-line skirt', description: 'A breezy cotton sundress with a fitted bodice and full skirt.' },
  { id: 'polka-dress', name: 'Polka Dot Tea Dress', category: 'Dresses', type: 'dress', pattern: 'dots', price: 79, compareAt: 95, colors: [C.navy, C.black, C.teal], sizes: DRESS_SIZES, tags: ['sale'], material: '100% viscose', fit: 'Fitted waist, flowing skirt', description: 'A vintage-inspired dot print in a soft, drapey viscose.' },
];

export function getProduct(id) {
  return PRODUCTS.find((p) => p.id === id);
}

export function colorByName(product, name) {
  return product.colors.find((c) => c.name === name) || product.colors[0];
}
