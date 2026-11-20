import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: {
    port: 3000,
    open: false,
    watch: {
      ignored: ['**/doc/**', '**/PDF/**', '**/sample-data/**', '**/*.csv', '**/*.pdf']
    }
  }
});
