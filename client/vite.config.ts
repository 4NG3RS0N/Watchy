import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // One shared .env in the project root holds VITE_* values too.
  envDir: '..',
  server: {
    port: 5173,
    host: '127.0.0.1',
    proxy: {
      '/api': { target: 'http://127.0.0.1:4000', changeOrigin: false },
      '/img': { target: 'http://127.0.0.1:4000', changeOrigin: false },
      '/sitemap.xml': { target: 'http://127.0.0.1:4000', changeOrigin: false },
      '/robots.txt': { target: 'http://127.0.0.1:4000', changeOrigin: false },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
