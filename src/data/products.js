// Demo catalogue for Kraze Wear. Products and prices are illustrative (BDT).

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
  royal: { name: 'Royal Blue', hex: '#2f55c8' },
  dusty: { name: 'Dusty Blue', hex: '#6f93b8' },
  rose: { name: 'Dusty Rose', hex: '#d8a1b4' },
  midwash: { name: 'Mid Wash', hex: '#3f5f86' },
  darkwash: { name: 'Dark Wash', hex: '#2a3c58' },
  ivory: { name: 'Ivory', hex: '#f1ead2' },
  lemon: { name: 'Lemon', hex: '#f3d55b' },
};

const TOP_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const DRESS_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const KIDS_SIZES = ['4-5Y', '6-7Y', '8-9Y', '10-11Y', '12-13Y'];

export const CATEGORIES = ['T-Shirts', 'Tops', 'Shirts', 'Sweaters', 'Hoodies', 'Jackets', 'Dresses', 'Kids'];

export const PRODUCTS = [
  // ---- Kraze Wear signature pieces ----
  { id: 'kraze-logo-tee', fabric: 'jersey', print: { kind: 'wordmark', text: 'KRAZE', sub: 'WEAR', ink: '#ffffff' }, name: 'Kraze Logo Crew Tee', category: 'T-Shirts', type: 'tee', price: 1190, colors: [C.royal, C.black, C.white, C.forest], sizes: TOP_SIZES, tags: ['new', 'bestseller'], material: '100% combed cotton jersey, 180 gsm', fit: 'Regular fit', description: 'Our everyday crew tee with a bold Kraze wordmark and bolt printed across the chest in soft-hand ink.' },
  { id: 'kids-logo-tee', fabric: 'jersey', print: { kind: 'wordmark', text: 'KRAZE', ink: '#ffffff', ink2: '#1f2a44', twoTone: true }, name: 'Kids Two-Tone Logo Tee', category: 'Kids', type: 'tee', price: 790, colors: [C.dusty, C.coral, C.mustard], sizes: KIDS_SIZES, tags: ['new'], material: '100% cotton jersey, pre-shrunk', fit: 'Relaxed fit for play', description: 'A soft, roomy tee for kids with a two-tone Kraze logo that holds up to the wash.' },
  { id: 'kraze-logo-hoodie', fabric: 'fleece', print: { kind: 'wordmark', text: 'KRAZE', ink: '#ffffff' }, name: 'Kraze Logo Fleece Hoodie', category: 'Hoodies', type: 'hoodie', price: 2690, colors: [C.rose, C.grey, C.black, C.navy], sizes: TOP_SIZES, tags: ['new', 'bestseller'], material: '70% cotton, 30% polyester brushed fleece, 320 gsm', fit: 'Regular fit', description: 'A brushed-back fleece hoodie with a white Kraze chest print, kangaroo pocket and ribbed cuffs.' },
  { id: 'trucker-jacket', fabric: 'denim', variant: 'trucker', name: 'Classic Trucker Denim Jacket', category: 'Jackets', type: 'jacket', price: 4290, colors: [C.midwash, C.darkwash, C.black], sizes: TOP_SIZES, tags: ['new'], material: '100% cotton denim, 13 oz, stone washed', fit: 'Regular fit', description: 'The trucker jacket done properly: point collar, flap chest pockets, shank buttons and tonal contrast stitching on a stone-washed denim.' },
  { id: 'lace-slip-midi', fabric: 'satin', variant: 'lace', name: 'Lace-Trim Slip Midi Dress', category: 'Dresses', type: 'slipdress', price: 3490, colors: [C.ivory, C.black, C.blush], sizes: DRESS_SIZES, tags: ['new'], material: 'Satin-back crepe with cotton lace trim', fit: 'Bias cut, adjustable straps', description: 'A V-neck slip midi with fine straps, a scalloped lace band and a soft handkerchief hem.' },
  { id: 'tiered-maxi', fabric: 'chiffon', name: 'Tie-Strap Tiered Maxi Dress', category: 'Dresses', type: 'maxidress', price: 3190, compareAt: 3790, colors: [C.lemon, C.sky, C.blush], sizes: DRESS_SIZES, tags: ['sale'], material: 'Lined georgette chiffon', fit: 'Ruched bodice, flowing tiered skirt', description: 'A breezy maxi with tie shoulder straps, a ruched square-neck bodice and two gathered tiers.' },
  { id: 'essential-tee', fabric: 'jersey', name: 'Essential Crew Tee', category: 'T-Shirts', type: 'tee', price: 790, colors: [C.white, C.black, C.navy, C.grey, C.olive], sizes: TOP_SIZES, tags: ['bestseller'], material: '100% organic cotton, 180 gsm', fit: 'Regular fit', description: 'The everyday tee: a soft mid-weight jersey with a tidy crew neck that keeps its shape wash after wash.' },
  { id: 'heavyweight-tee', fabric: 'jersey', name: 'Heavyweight Boxy Tee', category: 'T-Shirts', type: 'tee', price: 1290, colors: [C.sand, C.charcoal, C.rust, C.cream], sizes: TOP_SIZES, tags: ['new'], material: '100% cotton, 260 gsm', fit: 'Boxy, dropped shoulder', description: 'A dense, structured tee with a relaxed boxy cut. Built to drape rather than cling.' },
  { id: 'breton-tee', name: 'Breton Stripe Tee', category: 'T-Shirts', type: 'tee', pattern: 'stripes', price: 990, compareAt: 1390, colors: [C.navy, C.burgundy, C.forest], sizes: TOP_SIZES, tags: ['sale'], material: '95% cotton, 5% elastane', fit: 'Slim fit', description: 'Classic sailor stripes on a slightly stretchy jersey. Pairs with everything from denim to linen.' },
  { id: 'polka-tee', name: 'Polka Dot Tee', category: 'T-Shirts', type: 'tee', pattern: 'dots', price: 890, colors: [C.black, C.cobalt, C.coral], sizes: TOP_SIZES, tags: [], material: '100% cotton', fit: 'Regular fit', description: 'A playful dot print on a breathable everyday cotton tee.' },
  { id: 'rib-tank', name: 'Ribbed Tank Top', category: 'Tops', type: 'tank', price: 590, colors: [C.white, C.black, C.sage, C.blush], sizes: TOP_SIZES, tags: ['bestseller'], material: '92% cotton, 8% elastane rib', fit: 'Fitted', description: 'A close-fitting rib tank for layering or wearing on its own in warm weather.' },
  { id: 'muscle-tank', name: 'Relaxed Muscle Tank', category: 'Tops', type: 'tank', price: 690, colors: [C.grey, C.olive, C.teal], sizes: TOP_SIZES, tags: [], material: '100% cotton slub', fit: 'Relaxed', description: 'Deep armholes and a loose body for training days or the beach.' },
  { id: 'waffle-longsleeve', fabric: 'waffle', name: 'Waffle Long Sleeve', category: 'Tops', type: 'longsleeve', price: 1350, colors: [C.cream, C.charcoal, C.sky], sizes: TOP_SIZES, tags: ['new'], material: '100% cotton waffle knit', fit: 'Regular fit', description: 'A textured waffle knit that traps warmth without the bulk. Great as a base layer.' },
  { id: 'striped-longsleeve', name: 'Striped Long Sleeve', category: 'Tops', type: 'longsleeve', pattern: 'stripes', price: 1190, colors: [C.cobalt, C.black, C.rust], sizes: TOP_SIZES, tags: [], material: '100% cotton jersey', fit: 'Regular fit', description: 'Bold stripes on a long-sleeve jersey for cooler days.' },
  { id: 'oxford-shirt', name: 'Oxford Button-Down', category: 'Shirts', type: 'shirt', price: 1890, colors: [C.white, C.sky, C.sand], sizes: TOP_SIZES, tags: ['bestseller'], material: '100% cotton oxford cloth', fit: 'Tailored fit', description: 'A button-down collar shirt in a soft oxford weave. Smart enough for work, easy enough for weekends.' },
  { id: 'flannel-shirt', fabric: 'flannel', name: 'Brushed Flannel Check', category: 'Shirts', type: 'shirt', pattern: 'check', price: 1990, compareAt: 2490, colors: [C.rust, C.forest, C.navy], sizes: TOP_SIZES, tags: ['sale'], material: '100% brushed cotton flannel', fit: 'Relaxed fit', description: 'A warm brushed flannel with a classic check. Wear it buttoned or open over a tee.' },
  { id: 'linen-shirt', fabric: 'linen', name: 'Linen Camp Shirt', category: 'Shirts', type: 'shirt', price: 2290, colors: [C.cream, C.sage, C.lilac], sizes: TOP_SIZES, tags: ['new'], material: '100% European linen', fit: 'Relaxed fit', description: 'Light, airy linen that softens with every wear. Made for hot afternoons.' },
  { id: 'denim-shirt', fabric: 'denim', name: 'Washed Denim Shirt', category: 'Shirts', type: 'shirt', price: 2390, colors: [C.denim, C.navy], sizes: TOP_SIZES, tags: [], material: '100% cotton denim, 8 oz', fit: 'Regular fit', description: 'A mid-weight denim shirt with a lived-in wash. Layer it like a light jacket.' },
  { id: 'merino-crew', fabric: 'knit', name: 'Merino Crew Sweater', category: 'Sweaters', type: 'sweater', price: 3190, colors: [C.charcoal, C.burgundy, C.forest, C.cream], sizes: TOP_SIZES, tags: ['bestseller'], material: '100% extra-fine merino wool', fit: 'Regular fit', description: 'A fine-gauge merino knit that regulates temperature and resists odour.' },
  { id: 'chunky-knit', fabric: 'knit', name: 'Chunky Knit Sweater', category: 'Sweaters', type: 'sweater', price: 3390, compareAt: 4290, colors: [C.cream, C.mustard, C.sage], sizes: TOP_SIZES, tags: ['sale'], material: '60% wool, 40% recycled polyamide', fit: 'Oversized', description: 'A cosy, generous knit for the coldest days. Ribbed cuffs and hem.' },
  { id: 'striped-sweater', fabric: 'knit', name: 'Striped Cotton Sweater', category: 'Sweaters', type: 'sweater', pattern: 'stripes', price: 2590, colors: [C.navy, C.charcoal], sizes: TOP_SIZES, tags: [], material: '100% cotton', fit: 'Regular fit', description: 'A breathable cotton knit with bold horizontal stripes.' },
  { id: 'everyday-hoodie', fabric: 'fleece', name: 'Everyday Hoodie', category: 'Hoodies', type: 'hoodie', price: 2190, colors: [C.grey, C.black, C.navy, C.olive, C.blush], sizes: TOP_SIZES, tags: ['bestseller'], material: '80% cotton, 20% recycled polyester fleece', fit: 'Regular fit', description: 'A brushed-back fleece hoodie with a roomy hood, kangaroo pocket and flat drawcords.' },
  { id: 'heavy-hoodie', fabric: 'fleece', name: 'Heavyweight Hoodie', category: 'Hoodies', type: 'hoodie', price: 2990, colors: [C.charcoal, C.rust, C.forest], sizes: TOP_SIZES, tags: ['new'], material: '100% cotton, 450 gsm', fit: 'Boxy fit', description: 'A dense, premium-weight hoodie with a structured hood that stays up.' },
  { id: 'colour-hoodie', fabric: 'fleece', name: 'Colour Pop Hoodie', category: 'Hoodies', type: 'hoodie', price: 1990, compareAt: 2590, colors: [C.cobalt, C.coral, C.mustard, C.lilac], sizes: TOP_SIZES, tags: ['sale'], material: '70% cotton, 30% polyester', fit: 'Relaxed fit', description: 'A lighter-weight hoodie in bright seasonal colours.' },
  { id: 'chore-jacket', fabric: 'canvas', name: 'Canvas Chore Jacket', category: 'Jackets', type: 'jacket', price: 4490, colors: [C.olive, C.navy, C.sand], sizes: TOP_SIZES, tags: ['bestseller'], material: '100% cotton canvas, 12 oz', fit: 'Regular fit', description: 'A workwear-inspired jacket in tough canvas with patch pockets. Gets better with age.' },
  { id: 'denim-jacket', fabric: 'denim', name: 'Classic Denim Jacket', category: 'Jackets', type: 'jacket', price: 3990, colors: [C.denim, C.black], sizes: TOP_SIZES, tags: [], material: '100% cotton denim, 12 oz', fit: 'Regular fit', description: 'The timeless trucker jacket in a mid-wash denim.' },
  { id: 'bomber-jacket', fabric: 'nylon', name: 'Nylon Bomber', category: 'Jackets', type: 'jacket', price: 4790, compareAt: 5990, colors: [C.black, C.forest, C.burgundy], sizes: TOP_SIZES, tags: ['sale'], material: 'Recycled nylon shell, polyester lining', fit: 'Regular fit', description: 'A lightweight bomber with a water-repellent finish and ribbed trims.' },
  { id: 'slip-dress', fabric: 'satin', name: 'Satin Midi Dress', category: 'Dresses', type: 'dress', price: 3290, colors: [C.black, C.burgundy, C.sage, C.blush], sizes: DRESS_SIZES, tags: ['new'], material: '100% recycled polyester satin', fit: 'Bias cut', description: 'A fluid satin midi that skims the body. Dress it up or layer it with a knit.' },
  { id: 'gingham-dress', name: 'Gingham Sundress', category: 'Dresses', type: 'dress', pattern: 'check', price: 2690, colors: [C.sky, C.coral, C.sage], sizes: DRESS_SIZES, tags: [], material: '100% cotton poplin', fit: 'Fitted waist, A-line skirt', description: 'A breezy cotton sundress with a fitted bodice and full skirt.' },
  { id: 'polka-dress', name: 'Polka Dot Tea Dress', category: 'Dresses', type: 'dress', pattern: 'dots', price: 2890, compareAt: 3490, colors: [C.navy, C.black, C.teal], sizes: DRESS_SIZES, tags: ['sale'], material: '100% viscose', fit: 'Fitted waist, flowing skirt', description: 'A vintage-inspired dot print in a soft, drapey viscose.' },
];

export function getProduct(id) {
  return PRODUCTS.find((p) => p.id === id);
}

/** Options for drawing a product's garment art in a given colour. */
export function garmentOptions(product, colorHex, extra = {}) {
  return { type: product.type, color: colorHex, pattern: product.pattern, fabric: product.fabric, print: product.print, variant: product.variant, ...extra };
}

export function colorByName(product, name) {
  return product.colors.find((c) => c.name === name) || product.colors[0];
}
