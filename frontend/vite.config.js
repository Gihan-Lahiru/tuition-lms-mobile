import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/lms/',
  plugins: [react()],
  server: {
    host: true,
    port: 5174,
    // Proxy only when explicitly targeting local backend (VITE_USE_LOCAL_BACKEND=true)
    ...(process.env.VITE_USE_LOCAL_BACKEND === 'true' ? {
      proxy: {
        '/api': {
          target: process.env.VITE_BACKEND_ORIGIN || 'http://localhost:5001',
          changeOrigin: true,
        },
      },
    } : {}),
  },
});

