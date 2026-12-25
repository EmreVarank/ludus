import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: {
    outDir: 'build',
    target: 'es2022',
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
