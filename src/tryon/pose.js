// Lazy loader for the MediaPipe Pose Landmarker.
//
// The WASM runtime and the model are fetched on first use only, so shoppers
// who never open the try-on do not download them. The production build ships
// a local copy (see vite.config.js and the deploy workflow); if it is missing
// we fall back to public CDNs.

// Injected by vite.config.js from the installed package version.
// eslint-disable-next-line no-undef
const TASKS_VERSION = typeof __TASKS_VERSION__ !== 'undefined' ? __TASKS_VERSION__ : 'latest';
const abs = (p) => new URL(p, document.baseURI).href;
const BASE = import.meta.env.BASE_URL || './';
const WASM_SOURCES = [
  abs(`${BASE}mediapipe/wasm`),
  `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VERSION}/wasm`,
];
const GCS = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker';

/**
 * The "full" model is noticeably more accurate (especially for elbows, wrists
 * and hips) and still runs in real time on laptops. Phones and low-core
 * devices get the "lite" model for speed.
 */
export function preferredModel() {
  if (typeof window === 'undefined') return 'full';
  const smallScreen = window.matchMedia?.('(max-width: 700px)').matches;
  const fewCores = (navigator.hardwareConcurrency || 8) <= 4;
  return smallScreen || fewCores ? 'lite' : 'full';
}

function modelSources(kind) {
  const other = kind === 'full' ? 'lite' : 'full';
  return [
    abs(`${BASE}models/pose_landmarker_${kind}.task`),
    `${GCS}/pose_landmarker_${kind}/float16/latest/pose_landmarker_${kind}.task`,
    abs(`${BASE}models/pose_landmarker_${other}.task`),
    `${GCS}/pose_landmarker_${other}/float16/latest/pose_landmarker_${other}.task`,
  ];
}

async function firstReachable(urls, probe) {
  for (const u of urls) {
    try {
      const res = await fetch(probe(u), { method: 'HEAD' });
      // Dev servers answer unknown paths with index.html, so reject HTML.
      const type = res.headers.get('content-type') || '';
      if (res.ok && !type.includes('text/html')) return u;
    } catch {
      /* try next */
    }
  }
  return urls[urls.length - 1];
}

let landmarkerPromise = null;

/**
 * Returns a PoseLandmarker in VIDEO mode. Rejects if the browser cannot load
 * WebAssembly / the model (the UI then switches to manual placement).
 */
export function loadPoseLandmarker(onStatus = () => {}) {
  if (landmarkerPromise) return landmarkerPromise;
  landmarkerPromise = (async () => {
    onStatus('Loading body tracking…');
    const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
    const wasmBase = await firstReachable(WASM_SOURCES, (u) => `${u}/vision_wasm_internal.js`);
    const modelUrl = await firstReachable(modelSources(preferredModel()), (u) => u);
    const fileset = await FilesetResolver.forVisionTasks(wasmBase);
    const make = (delegate) =>
      PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: modelUrl, delegate },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.6,
        minPosePresenceConfidence: 0.6,
        minTrackingConfidence: 0.6,
      });
    // Prefer the GPU, but some drivers hang instead of failing: give it 8 s,
    // then fall back to the CPU (which runs the model in real time too).
    const timeout = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error('GPU init timed out')), ms));
    let lm;
    try {
      lm = await Promise.race([make('GPU'), timeout(8000)]);
    } catch {
      lm = await make('CPU');
    }
    onStatus('Body tracking ready');
    lm.modelName = modelUrl.includes('_full') ? 'full' : 'lite';
    return lm;
  })();
  landmarkerPromise.catch(() => {
    landmarkerPromise = null; // allow a retry later
  });
  return landmarkerPromise;
}

/** Detect on a still image (uploaded photo). Switches mode temporarily. */
export async function detectOnImage(landmarker, image) {
  await landmarker.setOptions({ runningMode: 'IMAGE' });
  try {
    const res = landmarker.detect(image);
    return res.landmarks?.[0] || null;
  } finally {
    await landmarker.setOptions({ runningMode: 'VIDEO' });
  }
}
