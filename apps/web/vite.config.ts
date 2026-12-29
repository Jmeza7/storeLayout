import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const proxy = { '/api': process.env['API_URL'] ?? 'http://127.0.0.1:3001' };

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@store-layout/core': fileURLToPath(new URL('../../packages/core/src/index.ts', import.meta.url)),
    },
  },
  server: { proxy },
  preview: { proxy },
});
