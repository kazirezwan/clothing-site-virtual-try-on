import { defineConfig } from 'vite';
import { readFileSync, cpSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const tasksPkg = JSON.parse(
  readFileSync(resolve(__dirname, 'node_modules/@mediapipe/tasks-vision/package.json'), 'utf8'),
);

// Copy the MediaPipe WASM runtime into the build so the try-on does not
// depend on a third-party CDN in production.
function copyMediapipeWasm() {
  return {
    name: 'copy-mediapipe-wasm',
    apply: 'build',
    closeBundle() {
      const src = resolve(__dirname, 'node_modules/@mediapipe/tasks-vision/wasm');
      const dest = resolve(__dirname, 'dist/mediapipe/wasm');
      if (!existsSync(src)) return;
      mkdirSync(dest, { recursive: true });
      cpSync(src, dest, { recursive: true });
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    __TASKS_VERSION__: JSON.stringify(tasksPkg.version),
  },
  plugins: [copyMediapipeWasm()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});
