/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The site is served from https://<user>.github.io/aws-data-engineering-map/,
// so every asset URL needs that prefix in production builds.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/aws-data-engineering-map/' : '/',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    css: false,
  },
}));
