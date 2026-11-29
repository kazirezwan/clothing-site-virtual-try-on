# Clothing site with virtual try-on

**Kraze Wear** is a demo online clothing store with a live virtual try-on. It turns on your camera, tracks your shoulders and hips in the browser with MediaPipe Pose, and draws the garment you picked on top of you in real time.

**Live demo:** https://kazirezwan.github.io/clothing-site-virtual-try-on/

> This is a demo store. Prices are shown in Bangladeshi taka (৳). Payments are simulated: nothing is charged, no card, PIN or wallet details are ever collected, and nothing ships.

![Home page](docs/home.png)

| Try-on: jacket on the mannequin | Try-on: dress, colour switch | Mobile |
|---|---|---|
| ![Jacket try-on](docs/tryon-jacket.png) | ![Dress try-on](docs/tryon-dress.png) | ![Mobile try-on](docs/mobile-tryon.png) |

![Signature pieces and fabric textures](docs/signature-pieces.png)

## Features

### Shop
- **Catalogue:**
  - 30 products across 8 categories (including Kids), each in several colours.
  - Six Kraze Wear signature pieces: logo tee, kids two-tone tee, logo fleece hoodie, trucker denim jacket, lace-trim slip midi and tie-strap tiered maxi.
  - Garment art drawn in code, with fabric textures (jersey, fleece, rib knit, waffle, denim twill, canvas, satin and nylon sheen, chiffon, linen, flannel), prints, stitching and hardware.
- **Prices in taka:** shown in whole taka with South Asian digit grouping (৳1,25,000).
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
  - Promo codes: `WELCOME10`, `TRYON15` (orders over ৳2,000) and `FREESHIP`.
- **Checkout for Bangladesh:**
  - Bangladeshi mobile number check, area/thana and district fields with suggestions.
  - Delivery inside Dhaka ৳70, outside Dhaka ৳130 (free over ৳3,000), same-day express ৳200, or store pickup. The option switches automatically to match the district.
  - Payment options: **bKash, Nagad, Bangla QR, credit/debit card** and cash on delivery.
  - All online payments are *simulated*. The Bangla QR code is a labelled demo QR that only contains text, and the card option explains that card details belong on the gateway's own secure page.
  - Order confirmation shows the payment method and status, and there is an order history page.
- **Saved data:** bag, wishlist, recently viewed items and orders are kept in `localStorage`.
- **Layout and accessibility:**
  - Responsive layout with mobile menu and filter panel.
  - Keyboard and screen-reader friendly controls.
  - Respects reduced-motion settings.

### Virtual try-on (`#/try-on`)
- **Live camera:** uses `getUserMedia`. You can mirror the view or switch between front and back cameras.
- **Auto fit (body-rigged):**
  - MediaPipe Pose Landmarker finds 33 body landmarks on every frame. Laptops use the more accurate *full* model; phones use *lite* for speed.
  - The torso is warped piece by piece onto your shoulder line and hip line, so it follows leaning, twisting and your own shoulder-to-hip proportions.
  - Sleeves are drawn along your upper arms and forearms, so they bend at the elbow when you raise or cross your arms. Forearms held in front of the body stay in front.
  - Each garment type has its own fit allowances: a jacket sits wider than a tank top, and loose cuts hang straight rather than hugging the hips.
  - If your hips are out of view, their position is estimated from your shoulders, and the app asks you to step back.
  - A One Euro filter smooths the landmarks: steady when you stand still, quick to follow when you move.
- **Manual mode:** drag to move, scroll to resize, sliders for size, height, rotation and opacity. The app switches to manual automatically if body tracking can't load.
- **Photo mode:** upload a picture instead of using the camera. Pose detection runs on the still image.
- **Mannequin mode:** a drawn figure, so you can explore the feature without a camera.
- **Snapshots:** save PNG snapshots of your look, change colours on the fly, and add the item to your bag directly from the try-on page.
- **Privacy:** frames never leave your device. Nothing is uploaded or recorded.

## How the fitting works

![Rigged garments: standing poses on the mannequin (top) and a raised arm, a bent arm and a lean (bottom)](docs/rig-poses.png)

Every garment is drawn as an SVG in a 400 × 500 box. The shoulder seams sit at (130, 90) and (270, 90), and the hip line at y = 330. The try-on uses a sleeveless "torso" version of the same art, plus sleeves drawn in code. All of this is in `src/tryon/rig.js`.

1. **Body rig:**
   - Shoulders, elbows, wrists and hips are taken from the smoothed landmarks, in pixels.
   - Missing hips are estimated at 1.55 shoulder-widths below the shoulders.
2. **Garment grid:** four rows of the SVG are mapped into the image:
   - y = 0 and y = 90: the shoulder line, scaled by the seam allowance.
   - y = 330: the hip line, at least as wide as the cut allows.
   - y = 500: the hem, extrapolated down the torso.
   - Torso stretch is limited to 0.6–1.5× so the garment keeps believable proportions.
3. **Piecewise affine warp:** the grid is split into 24 triangles. Each one is drawn with its own affine transform, so the torso bends with the body instead of moving as a rigid picture.
4. **Sleeves:**
   - Each sleeve is a tapered tube from the armhole to the elbow and on to the wrist, with a rounded shoulder cap, cylindrical shading and cuffs.
   - The fabric pattern continues onto the sleeves.
   - Short, cap and long sleeves are all supported.
5. **Compositing:** the garment is drawn on its own layer and blended once at the chosen opacity, so the pieces never show seams.

Manual mode still places the complete garment as one rigid picture, for when no body is detected.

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
- **Models:** the deploy workflow downloads `pose_landmarker_full.task` and `pose_landmarker_lite.task` into `dist/models/`.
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
    rig.js           body rig, piecewise-affine torso warp, sleeves, One Euro smoothing
    fit.js           rigid placement used by manual mode
    mannequin.js     drawn mannequin with known landmarks
tests/               Vitest unit tests
.github/workflows/   test, build and deploy to GitHub Pages
```

## Tech
- Vanilla JavaScript (ES modules) and CSS, bundled with [Vite](https://vitejs.dev/)
- [MediaPipe Tasks Vision: Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) (Apache-2.0)
- [Vitest](https://vitest.dev/) for unit tests
- GitHub Actions and GitHub Pages for deployment

## Taking real payments

![Payment step with bKash, Nagad, Bangla QR, card and cash on delivery](docs/checkout-payment.png)

A live store needs merchant accounts and a small backend, because payment secrets must never sit in browser code. Options include the bKash Tokenized Checkout API, the Nagad merchant API, or a gateway such as SSLCommerz that covers cards, mobile wallets and QR. The checkout here is laid out for that flow: choose a method, the server creates a payment and redirects to the provider, then the provider redirects back to the order page.

## Limitations
- The overlay is a 2D garment warped to your body, not 3D cloth simulation. It works best facing the camera in good light, with your shoulders and hips in view.
- Garment art is drawn in code, so it is illustrative rather than photographic.
- Orders exist only in your browser. There is no backend.

## License

MIT © Kazi Rezwan Rashid
