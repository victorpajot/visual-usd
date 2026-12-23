import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  appType: 'spa',
  test: { include: ['tests/**/*.test.ts'] },
});
