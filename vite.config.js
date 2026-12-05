import { defineConfig } from 'vite';

export default defineConfig({
  // './' lets the built site (dist/) be hosted from any folder or sub-path.
  base: './',
  // three.js alone is ~560 kB, so the default 500 kB warning would always fire.
  build: { chunkSizeWarningLimit: 800 },
});
