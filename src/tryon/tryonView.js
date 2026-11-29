// Virtual try-on page.
//
// Sources: live camera, an uploaded photo, or a drawn mannequin.
// Placement: automatic (MediaPipe Pose, shoulders + hips) or manual
// (drag / scroll / sliders). Everything runs in the browser; frames are never
// uploaded anywhere.

import { PRODUCTS, CATEGORIES, getProduct, colorByName, garmentOptions } from '../data/products.js';
import { garmentImage } from '../garments.js';
import { addToCart, sizePicker } from '../components.js';
import { esc, $, $$, ICONS, toast, productImageURL, priceHTML } from '../ui.js';
import { computePlacement, drawGarment, clamp } from './fit.js';
import { buildRig, drawRiggedGarment, LandmarkSmoother } from './rig.js';
import { loadPoseLandmarker, detectOnImage } from './pose.js';
import { mannequinImage, mannequinLandmarks, MANNEQUIN } from './mannequin.js';

const LOST_AFTER_MS = 700;

export function cameraErrorMessage(err) {
  const name = err?.name || '';
  if (!window.isSecureContext) return 'The camera only works on a secure (https) page or on localhost.';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'Camera access was blocked. Allow it from the camera icon in your address bar, or use a photo or the mannequin instead.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No camera was found on this device. Try a photo or the mannequin instead.';
  if (name === 'NotReadableError') return 'Your camera is being used by another app. Close it and try again.';
  return 'Could not start the camera. Try a photo or the mannequin instead.';
}

export default function tryonView({ query }) {
  let product = getProduct(query.get('product')) || PRODUCTS[0];
  let color = colorByName(product, query.get('color')).name;
  let size = null;
  let category = 'All';

  // runtime state
  const S = {
    source: 'none', // 'camera' | 'photo' | 'mannequin' | 'none'
    tracking: 'auto', // 'auto' | 'manual'
    mirror: true,
    facing: 'user',
    stream: null,
    raf: 0,
    landmarker: null,
    rig: null, // body rig from the latest tracked frame
    lastLandmarks: null,
    lastSeen: 0,
    smoother: new LandmarkSmoother(),
    torso: null, // torso-only garment image for the rigged renderer
    manual: null, // {x, y, s, rot} in canvas pixels
    scale: 1,
    offsetY: 0,
    opacity: 0.96,
    garment: null,
    photo: null,
    staticLandmarks: null,
    lastVideoTime: -1,
    snapshots: [],
    destroyed: false,
  };

  const listHTML = () => {
    const list = PRODUCTS.filter((p) => category === 'All' || p.category === category);
    return list
      .map((p) => `<button class="pick ${p.id === product.id ? 'on' : ''}" data-pick="${p.id}" aria-pressed="${p.id === product.id}" title="${esc(p.name)}">
        <img src="${productImageURL(p, p.id === product.id ? color : p.colors[0].name)}" alt="" loading="lazy"/><span>${esc(p.name)}</span></button>`)
      .join('');
  };

  const productPanelHTML = () => `
    <div class="tp-product">
      <img src="${productImageURL(product, color)}" alt="" width="72" height="90"/>
      <div><a href="#/product/${product.id}" class="line-name">${esc(product.name)}</a><div class="card-meta">${priceHTML(product)}</div></div>
    </div>
    <p class="label">Colour: <strong>${esc(color)}</strong></p>
    <div class="swatches" role="radiogroup" aria-label="Colour">${product.colors.map((c) => `<button type="button" role="radio" class="swatch ${c.name === color ? 'on' : ''}" aria-checked="${c.name === color}" data-tcolor="${esc(c.name)}" style="--c:${c.hex}" aria-label="${esc(c.name)}" title="${esc(c.name)}"></button>`).join('')}</div>
    <p class="label">Size</p>
    ${sizePicker(product, size)}
    <p class="form-error" data-role="size-err" hidden>Please choose a size</p>
    <button class="btn block" data-role="add">Add to bag</button>`;

  return {
    title: 'Virtual try-on · Kraze Wear',
    html: `
    <div class="tryon">
      <div class="stage-col">
        <div class="stage" data-role="stage">
          <canvas data-role="canvas" aria-label="Try-on preview"></canvas>
          <video data-role="video" playsinline muted hidden></video>
          <div class="stage-intro" data-role="intro">
            <h1>Virtual try-on</h1>
            <p>Stand about 1.5–2 m from your camera with your head, shoulders and hips in view. The garment follows your shoulders and stretches to your torso.</p>
            <div class="row gap wrap center">
              <button class="btn lg" data-role="start-camera">${ICONS.camera}<span>Start camera</span></button>
              <label class="btn lg ghost file-btn">Use a photo<input type="file" accept="image/*" data-role="file" hidden/></label>
              <button class="btn lg ghost" data-role="mannequin">Try on a mannequin</button>
            </div>
            <p class="muted small">🔒 Video is processed on your device only. Nothing is uploaded or recorded.</p>
          </div>
          <div class="pill" data-role="status" hidden></div>
          <div class="stage-error" data-role="error" hidden></div>
        </div>
        <div class="stage-bar" data-role="bar" hidden>
          <div class="seg" role="group" aria-label="Placement mode">
            <button class="seg-btn on" data-mode="auto" aria-pressed="true">Auto fit</button>
            <button class="seg-btn" data-mode="manual" aria-pressed="false">Manual</button>
          </div>
          <button class="btn small ghost" data-role="mirror" aria-pressed="true">Mirror</button>
          <button class="btn small ghost" data-role="flip" hidden>Switch camera</button>
          <label class="btn small ghost file-btn">Photo<input type="file" accept="image/*" data-role="file2" hidden/></label>
          <button class="btn small ghost" data-role="mannequin2">Mannequin</button>
          <button class="btn small" data-role="snap">${ICONS.camera}<span>Snapshot</span></button>
          <button class="btn small ghost" data-role="stop">Stop</button>
        </div>
        <p class="muted small hint" data-role="hint" hidden>Manual mode: drag the garment to move it, scroll or use the sliders to resize.</p>
      </div>

      <aside class="tp-panel">
        <section>
          <h2>Choose a garment</h2>
          <div class="chips scroll">${['All', ...CATEGORIES].map((c) => `<button class="chip ${c === category ? 'on' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
          <div class="picks" data-role="picks">${listHTML()}</div>
        </section>
        <section data-role="product">${productPanelHTML()}</section>
        <section>
          <h2>Adjust the fit</h2>
          <label class="slider">Size <input type="range" min="0.7" max="1.4" step="0.01" value="1" data-role="scale"/><output data-role="scale-out">100%</output></label>
          <label class="slider">Height <input type="range" min="-0.5" max="0.5" step="0.01" value="0" data-role="offset"/><output data-role="offset-out">0</output></label>
          <label class="slider">Opacity <input type="range" min="0.4" max="1" step="0.01" value="0.96" data-role="opacity"/><output data-role="opacity-out">96%</output></label>
          <label class="slider" data-role="rot-wrap" hidden>Rotate <input type="range" min="-30" max="30" step="1" value="0" data-role="rot"/><output data-role="rot-out">0°</output></label>
          <button class="link" data-role="reset">Reset fit</button>
        </section>
        <section data-role="snaps-wrap" hidden>
          <h2>Your snapshots</h2>
          <div class="snaps" data-role="snaps"></div>
        </section>
      </aside>
    </div>`,

    mount(root) {
      const canvas = $('[data-role="canvas"]', root);
      const ctx = canvas.getContext('2d');
      const video = $('[data-role="video"]', root);
      const statusEl = $('[data-role="status"]', root);
      const errorEl = $('[data-role="error"]', root);
      const intro = $('[data-role="intro"]', root);
      const bar = $('[data-role="bar"]', root);
      canvas.width = MANNEQUIN.width;
      canvas.height = MANNEQUIN.height;

      const setStatus = (msg, kind = '') => {
        statusEl.hidden = !msg;
        statusEl.textContent = msg || '';
        statusEl.className = `pill ${kind}`;
      };
      const setError = (msg) => {
        errorEl.hidden = !msg;
        errorEl.textContent = msg || '';
      };

      const loadGarment = async () => {
        const c = colorByName(product, color);
        const opts = garmentOptions(product, c.hex);
        [S.garment, S.torso] = await Promise.all([garmentImage(opts), garmentImage({ ...opts, part: 'torso' })]);
        if (S.source === 'photo' || S.source === 'mannequin') drawStatic();
      };

      const syncURL = () => {
        const q = new URLSearchParams({ product: product.id, color });
        history.replaceState(null, '', `#/try-on?${q}`);
      };

      const renderProductPanel = () => {
        $('[data-role="product"]', root).innerHTML = productPanelHTML();
        $('[data-role="picks"]', root).innerHTML = listHTML();
      };

      const defaultManual = () => ({ x: canvas.width / 2, y: canvas.height * 0.3, s: (canvas.width * 0.42) / 140, rot: 0 });

      const frame = () => ({ width: canvas.width, height: canvas.height });
      const placementFor = (landmarks) =>
        computePlacement(landmarks, frame(), { type: product.type, scale: S.scale, offsetY: S.offsetY });

      // The garment is rendered on its own layer, then composited with the
      // chosen opacity (so overlapping pieces never look darker at the seams).
      const layer = document.createElement('canvas');
      const lctx = layer.getContext('2d');
      function drawRigLayer(rig) {
        if (layer.width !== canvas.width || layer.height !== canvas.height) {
          layer.width = canvas.width;
          layer.height = canvas.height;
        }
        lctx.clearRect(0, 0, layer.width, layer.height);
        const c = colorByName(product, color);
        drawRiggedGarment(lctx, S.torso, rig, { type: product.type, color: c.hex, pattern: product.pattern, fabric: product.fabric, scale: S.scale, offsetY: S.offsetY });
        return layer;
      }

      const manualPlacement = () => {
        const m = S.manual || (S.manual = defaultManual());
        const s = m.s * S.scale;
        return { x: m.x, y: m.y + S.offsetY * 140 * s, angle: (m.rot * Math.PI) / 180, sx: s, sy: s };
      };

      // ---------- drawing ----------
      function drawFrame(background, rig) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const mirrorNow = S.mirror && S.source === 'camera';
        ctx.save();
        if (mirrorNow) {
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
        }
        if (background) ctx.drawImage(background, 0, 0, canvas.width, canvas.height);
        if (S.torso && S.tracking === 'auto' && rig) {
          ctx.globalAlpha = S.opacity;
          ctx.drawImage(drawRigLayer(rig), 0, 0);
          ctx.globalAlpha = 1;
        }
        ctx.restore();
        if (S.garment && S.tracking === 'manual') drawGarment(ctx, S.garment, manualPlacement(), S.opacity);
      }

      function drawStatic() {
        const bg = S.source === 'photo' ? S.photo : S.mannequinImg;
        if (!bg) return;
        const p = S.tracking === 'auto' && S.staticLandmarks ? buildRig(S.staticLandmarks, frame()) : null;
        drawFrame(bg, p);
        if (S.tracking === 'auto') {
          if (!S.staticLandmarks) setStatus(S.source === 'photo' ? 'No body found in this photo. Switch to Manual to place the garment.' : '', 'warn');
          else if (!p) setStatus('Shoulders not clearly visible. Try Manual mode.', 'warn');
          else setStatus(`${S.source === 'mannequin' ? 'Mannequin' : 'Photo'} · auto fit${p.hipsEstimated ? ' (hips estimated)' : ''}`, 'ok');
        } else setStatus('Manual placement', '');
      }

      function loop() {
        if (S.destroyed || S.source !== 'camera') return;
        S.raf = requestAnimationFrame(loop);
        if (video.readyState < 2) return;
        if (S.tracking === 'auto' && S.landmarker && video.currentTime !== S.lastVideoTime) {
          S.lastVideoTime = video.currentTime;
          try {
            const now = performance.now();
            const res = S.landmarker.detectForVideo(video, now);
            const lm = res.landmarks?.[0];
            if (lm) {
              if (now - S.lastSeen > LOST_AFTER_MS) S.smoother.reset(); // re-entering the frame: don't glide in
              const smooth = S.smoother.smooth(lm, frame(), now / 1000);
              const rig = buildRig(smooth, frame());
              if (rig) {
                S.rig = rig;
                S.lastLandmarks = smooth;
                S.lastSeen = now;
              }
            }
          } catch {
            /* a dropped frame is fine */
          }
        }
        const fresh = S.rig && performance.now() - S.lastSeen < LOST_AFTER_MS;
        if (S.tracking === 'auto') {
          if (!S.landmarker) setStatus('Loading body tracking…', '');
          else if (!fresh) setStatus('Step back so your head and shoulders are in view', 'warn');
          else setStatus(S.rig.hipsEstimated ? 'Tracking · step back so your hips are in view for a better fit' : `Tracking body${S.landmarker.modelName === 'full' ? ' · high accuracy' : ''}`, 'ok');
        } else setStatus('Manual placement', '');
        drawFrame(video, fresh ? S.rig : null);
      }

      // ---------- sources ----------
      async function ensureLandmarker() {
        if (S.landmarker) return S.landmarker;
        try {
          S.landmarker = await loadPoseLandmarker((m) => S.tracking === 'auto' && setStatus(m));
          return S.landmarker;
        } catch (err) {
          console.warn('Pose model failed to load', err);
          setMode('manual');
          toast('Body tracking could not load here, so switched to manual placement.');
          return null;
        }
      }

      function stopCamera() {
        cancelAnimationFrame(S.raf);
        S.stream?.getTracks().forEach((t) => t.stop());
        S.stream = null;
        video.srcObject = null;
      }

      function showStage() {
        intro.hidden = true;
        bar.hidden = false;
        setError('');
      }

      async function startCamera() {
        setError('');
        if (!navigator.mediaDevices?.getUserMedia) {
          setError(cameraErrorMessage({ name: 'NotFoundError' }));
          return;
        }
        stopCamera();
        try {
          S.stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: S.facing, width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: false,
          });
        } catch (err) {
          setError(cameraErrorMessage(err));
          return;
        }
        if (S.destroyed) return stopCamera();
        video.srcObject = S.stream;
        await video.play().catch(() => {});
        await new Promise((r) => (video.videoWidth ? r() : video.addEventListener('loadedmetadata', r, { once: true })));
        canvas.width = video.videoWidth || 1280;
        canvas.height = video.videoHeight || 720;
        S.source = 'camera';
        S.rig = null;
        S.lastLandmarks = null;
        S.smoother.reset();
        S.manual = null;
        showStage();
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        $('[data-role="flip"]', root).hidden = devices.filter((d) => d.kind === 'videoinput').length < 2;
        loop();
        if (S.tracking === 'auto') ensureLandmarker();
      }

      async function usePhoto(file) {
        if (!file || !file.type.startsWith('image/')) return;
        stopCamera();
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.src = url;
        await img.decode().catch(() => {});
        URL.revokeObjectURL(url);
        // Fit the photo into at most 1280px on the long edge.
        const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
        canvas.width = Math.round(img.naturalWidth * k);
        canvas.height = Math.round(img.naturalHeight * k);
        S.photo = img;
        S.source = 'photo';
        S.staticLandmarks = null;
        S.manual = null;
        showStage();
        drawStatic();
        if (S.tracking === 'auto') {
          setStatus('Finding your shoulders…');
          const lmk = await ensureLandmarker();
          if (lmk && S.source === 'photo') {
            try {
              S.staticLandmarks = await detectOnImage(lmk, img);
            } catch {
              S.staticLandmarks = null;
            }
            drawStatic();
          }
        }
      }

      async function useMannequin() {
        stopCamera();
        S.mannequinImg = await mannequinImage();
        canvas.width = MANNEQUIN.width;
        canvas.height = MANNEQUIN.height;
        S.source = 'mannequin';
        S.staticLandmarks = mannequinLandmarks();
        S.manual = null;
        showStage();
        drawStatic();
      }

      function setMode(mode) {
        S.tracking = mode;
        $$('[data-mode]', root).forEach((b) => {
          b.classList.toggle('on', b.dataset.mode === mode);
          b.setAttribute('aria-pressed', b.dataset.mode === mode);
        });
        $('[data-role="hint"]', root).hidden = mode !== 'manual';
        $('[data-role="rot-wrap"]', root).hidden = mode !== 'manual';
        canvas.classList.toggle('draggable', mode === 'manual');
        if (mode === 'manual' && !S.manual) {
          // Start manual mode from the current auto placement if there is one.
          const lmk = S.source === 'camera' ? S.lastLandmarks : S.staticLandmarks;
          const p = lmk && placementFor(lmk);
          S.manual = defaultManual();
          if (p) {
            const mirrored = S.mirror && S.source === 'camera';
            S.manual = { x: mirrored ? canvas.width - p.x : p.x, y: p.y, s: p.sx / S.scale, rot: 0 };
          }
        }
        if (mode === 'auto' && S.source !== 'none' && S.source !== 'mannequin') ensureLandmarker();
        if (S.source === 'photo' || S.source === 'mannequin') drawStatic();
      }

      // ---------- snapshots ----------
      function snapshot() {
        if (S.source === 'none') return;
        canvas.toBlob((blob) => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          S.snapshots.unshift({ url, name: `${product.name} · ${color}` });
          if (S.snapshots.length > 6) URL.revokeObjectURL(S.snapshots.pop().url);
          $('[data-role="snaps-wrap"]', root).hidden = false;
          $('[data-role="snaps"]', root).innerHTML = S.snapshots
            .map((s, i) => `<figure><img src="${s.url}" alt="Snapshot: ${esc(s.name)}"/><figcaption>${esc(s.name)}</figcaption><a class="link small" href="${s.url}" download="krazewear-tryon-${i + 1}.png">Download</a></figure>`)
            .join('');
          const stage = $('[data-role="stage"]', root);
          stage.classList.remove('flash');
          void stage.offsetWidth;
          stage.classList.add('flash');
        }, 'image/png');
      }

      // ---------- manual dragging ----------
      const toCanvas = (e) => {
        const r = canvas.getBoundingClientRect();
        return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
      };
      let drag = null;
      canvas.addEventListener('pointerdown', (e) => {
        if (S.tracking !== 'manual' || S.source === 'none') return;
        const p = toCanvas(e);
        drag = { dx: p.x - S.manual.x, dy: p.y - S.manual.y };
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const p = toCanvas(e);
        S.manual.x = clamp(p.x - drag.dx, 0, canvas.width);
        S.manual.y = clamp(p.y - drag.dy, 0, canvas.height);
        if (S.source !== 'camera') drawStatic();
      });
      canvas.addEventListener('pointerup', () => (drag = null));
      canvas.addEventListener('pointercancel', () => (drag = null));
      canvas.addEventListener(
        'wheel',
        (e) => {
          if (S.tracking !== 'manual' || S.source === 'none') return;
          e.preventDefault();
          S.manual.s = clamp(S.manual.s * (e.deltaY < 0 ? 1.05 : 0.95), 0.3, 8);
          if (S.source !== 'camera') drawStatic();
        },
        { passive: false },
      );

      // ---------- controls ----------
      const sliders = () => {
        $('[data-role="scale-out"]', root).textContent = `${Math.round(S.scale * 100)}%`;
        $('[data-role="offset-out"]', root).textContent = S.offsetY > 0 ? `↓${Math.round(S.offsetY * 100)}` : S.offsetY < 0 ? `↑${Math.round(-S.offsetY * 100)}` : '0';
        $('[data-role="opacity-out"]', root).textContent = `${Math.round(S.opacity * 100)}%`;
        $('[data-role="rot-out"]', root).textContent = `${S.manual?.rot ?? 0}°`;
        if (S.source === 'photo' || S.source === 'mannequin') drawStatic();
      };

      root.addEventListener('input', (e) => {
        const r = e.target.dataset.role;
        if (r === 'scale') S.scale = Number(e.target.value);
        if (r === 'offset') S.offsetY = Number(e.target.value);
        if (r === 'opacity') S.opacity = Number(e.target.value);
        if (r === 'rot') {
          S.manual = S.manual || defaultManual();
          S.manual.rot = Number(e.target.value);
        }
        if (r === 'scale' || r === 'offset' || r === 'opacity' || r === 'rot') sliders();
      });

      root.addEventListener('change', (e) => {
        const r = e.target.dataset.role;
        if (r === 'file' || r === 'file2') {
          usePhoto(e.target.files?.[0]);
          e.target.value = '';
        }
      });

      root.addEventListener('click', (e) => {
        const t = e.target.closest('button, [data-pick]');
        if (!t) return;
        const r = t.dataset.role;
        if (r === 'start-camera') startCamera();
        if (r === 'mannequin' || r === 'mannequin2') useMannequin();
        if (r === 'snap') snapshot();
        if (r === 'stop') {
          stopCamera();
          S.source = 'none';
          intro.hidden = false;
          bar.hidden = true;
          setStatus('');
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        if (r === 'mirror') {
          S.mirror = !S.mirror;
          t.setAttribute('aria-pressed', S.mirror);
          t.classList.toggle('on', S.mirror);
        }
        if (r === 'flip') {
          S.facing = S.facing === 'user' ? 'environment' : 'user';
          S.mirror = S.facing === 'user';
          startCamera();
        }
        if (r === 'reset') {
          S.scale = 1;
          S.offsetY = 0;
          S.opacity = 0.96;
          S.manual = null;
          $('[data-role="scale"]', root).value = 1;
          $('[data-role="offset"]', root).value = 0;
          $('[data-role="opacity"]', root).value = 0.96;
          $('[data-role="rot"]', root).value = 0;
          if (S.tracking === 'manual') S.manual = defaultManual();
          sliders();
        }
        if (t.dataset.mode) setMode(t.dataset.mode);
        if (t.dataset.cat) {
          category = t.dataset.cat;
          $$('[data-cat]', root).forEach((b) => b.classList.toggle('on', b.dataset.cat === category));
          $('[data-role="picks"]', root).innerHTML = listHTML();
        }
        if (t.dataset.pick) {
          product = getProduct(t.dataset.pick);
          color = product.colors[0].name;
          size = null;
          renderProductPanel();
          loadGarment();
          syncURL();
        }
        if (t.dataset.tcolor) {
          color = t.dataset.tcolor;
          renderProductPanel();
          loadGarment();
          syncURL();
        }
        if (t.classList.contains('size') && t.closest('[data-role="product"]')) {
          size = t.dataset.size;
          renderProductPanel();
        }
        if (r === 'add') {
          if (!size) {
            $('[data-role="size-err"]', root).hidden = false;
            return;
          }
          addToCart(product.id, color, size);
        }
      });

      loadGarment();

      // Start straight away with the mannequin if requested (handy for demos).
      if (query.get('source') === 'mannequin') useMannequin();

      return {
        destroy() {
          S.destroyed = true;
          stopCamera();
          S.snapshots.forEach((s) => URL.revokeObjectURL(s.url));
        },
      };
    },
  };
}
