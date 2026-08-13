import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

/**
 * Build config for the hosted single-file preview: everything (JS, CSS, fonts,
 * icons) is inlined into one HTML document so it can run from any static host
 * with a strict CSP and no external requests.
 */
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
  build: {
    outDir: 'dist-standalone',
    // inline every asset (fonts included) as a data URI
    assetsInlineLimit: 100 * 1024 * 1024,
    cssCodeSplit: false,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: path.resolve(__dirname, 'index.standalone.html'),
      output: { inlineDynamicImports: true },
    },
  },
})
