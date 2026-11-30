import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5180 },
  // The Firebase SDK is its own ~570 kB file, loaded only for online play.
  build: { chunkSizeWarningLimit: 700 },
});
