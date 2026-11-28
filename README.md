# Clothing site with virtual try-on

**Threadfold** is a demo online clothing store with a live virtual try-on. It turns on your camera, tracks your shoulders and hips in the browser with MediaPipe Pose, and draws the garment you picked on top of you in real time.

**Live demo:** https://kazirezwan.github.io/clothing-site-virtual-try-on/

> This is a demo store. The brand, products and prices are fictional. No payment is taken, no card details are collected and nothing ships.

![Home page](docs/home.png)

| Try-on: jacket on the mannequin | Try-on: dress, colour switch | Mobile |
|---|---|---|
| ![Jacket try-on](docs/tryon-jacket.png) | ![Dress try-on](docs/tryon-dress.png) | ![Mobile try-on](docs/mobile-tryon.png) |

## Features

### Shop
- **Catalogue:** 24 products across 7 categories, each in several colours. Patterns include stripes, check and dots.
- **Filters:** category, colour, size, price band and on-sale. Free-text search covers names, descriptions and colours. Five sort orders are available. All filters live in the URL, so a filtered page can be shared or bookmarked.
- **Product page:**
  - Colour gallery and size picker with validation.
  - Quantity stepper and wishlist button.
  - Size guide with a "find my size" helper.
  - Related products.
- **Quick view:** a pop-up from the product grid, so you can add to the bag without leaving the page.
- **Bag:**
  - Slide-out bag and full bag page with quantity changes.
  - Free-shipping progress bar.
  - Promo codes: `WELCOME10`, `TRYON15` (orders over $50) and `FREESHIP`.
- **Checkout:**
  - Inline form validation.
  - Delivery options: standard, express and pickup.
  - Demo payment methods only.
  - Order confirmation and an order history page.
- **Saved data:** bag, wishlist, recently viewed items and orders are kept in `localStorage`.
- **Layout and accessibility:**
  - Responsive layout with mobile menu and filter panel.
  - Keyboard and screen-reader friendly controls.
  - Respects reduced-motion settings.

### Virtual try-on (`#/try-on`)
- **Live camera:** uses `getUserMedia`. You can mirror the view or switch between front and back cameras.
- **Auto fit:**
  - MediaPipe Pose Landmarker finds 33 body landmarks on every frame.
  - The garment is positioned from both shoulders. It is scaled to shoulder width, with per-garment allowances (a jacket sits wider than a tank top).
  - It rotates with your body.
  - If your hips are visible, it stretches to your torso length, within limits.
  - Smoothing keeps the overlay steady. If you step out of view, the app tells you.
- **Manual mode:** drag to move, scroll to resize, sliders for size, height, rotation and opacity. The app switches to manual automatically if body tracking can't load.
- **Photo mode:** upload a picture instead of using the camera. Pose detection runs on the still image.
- **Mannequin mode:** a drawn figure, so you can explore the feature without a camera.
- **Snapshots:** save PNG snapshots of your look, change colours on the fly, and add the item to your bag directly from the try-on page.
- **Privacy:** frames never leave your device. Nothing is uploaded or recorded.

## How the fitting works

Every garment is drawn as an SVG in a 400 × 500 box with fixed anchor points: the shoulder seams at (130, 90) and (270, 90), and a hip line at y = 330. `src/tryon/fit.js` maps the anchors onto the detected landmarks:

```
shoulder distance d = |shoulder_R − shoulder_L|      (pixels)
scale_x             = d × widen(type) / 140 × user_scale
angle               = atan2(Δy, Δx) of the shoulder line
scale_y             = torso length × 1.05 / 240, clamped to [0.85, 1.35] × scale_x
                      (or scale_x if the hips are not visible)
anchor              = shoulder midpoint, lifted along the body's "up" direction
```

Placements are smoothed between frames, and angles are blended along the shortest arc. The same SVG is used for the product photos, so what you see in the shop is what you try on.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests (cart, promos, filters, checkout validation, fitting geometry)
npm run build      # production build in dist/
```

The camera only works on `https://` pages or on `localhost`.

Body-tracking files are loaded only when you open the try-on page:
- **Runtime:** the production build includes a local copy of the MediaPipe WASM runtime.
- **Model:** the deploy workflow downloads `pose_landmarker_lite.task` into `dist/models/`.
- **Fallback:** if either is missing, the app loads them from jsDelivr and Google's model storage instead.

## Project structure

```
src/
  main.js            hash router, header, cart drawer
  store.js           state + localStorage persistence
  garments.js        procedural SVG garments and their anchor points
  data/products.js   demo catalogue
  lib/               pure logic: cart & promos, catalogue filters, checkout validation
  views/             home, shop, product, cart, checkout, orders, wishlist
  tryon/
    tryonView.js     try-on page: camera, photo, mannequin, controls, snapshots
    pose.js          lazy MediaPipe Pose Landmarker loader
    fit.js           landmark → garment placement, smoothing, drawing
    mannequin.js     drawn mannequin with known landmarks
tests/               Vitest unit tests
.github/workflows/   test, build and deploy to GitHub Pages
```

## Tech
- Vanilla JavaScript (ES modules) and CSS, bundled with [Vite](https://vitejs.dev/)
- [MediaPipe Tasks Vision: Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) (Apache-2.0)
- [Vitest](https://vitest.dev/) for unit tests
- GitHub Actions and GitHub Pages for deployment

## Limitations
- The overlay is a flat 2D garment warped to your shoulders, not 3D cloth simulation. It works best facing the camera, with your arms slightly away from your body.
- Garment art is drawn in code, so it is illustrative rather than photographic.
- Orders exist only in your browser. There is no backend.

## License

MIT © Kazi Rezwan Rashid
