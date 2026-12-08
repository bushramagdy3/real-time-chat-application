import { defineConfig } from 'vite';

const proxy = {
  '/api': {
    target: 'http://127.0.0.1:3000',
    rewrite: (path) => path.replace(/^\/api/, ''),
  },
  '/ws': {
    target: 'http://127.0.0.1:3000',
    ws: true,
  },
};

export default defineConfig({
  server: { proxy },
  preview: { proxy },
});
