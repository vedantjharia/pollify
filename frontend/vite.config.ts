import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      '/api/users': { target: 'http://localhost:4001', changeOrigin: true },
      '/api/polls': { target: 'http://localhost:4002', changeOrigin: true },
      '/api/votes': { target: 'http://localhost:4003', changeOrigin: true },
      '/api/results': { target: 'http://localhost:4004', changeOrigin: true },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
});
