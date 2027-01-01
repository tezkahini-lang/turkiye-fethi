import { gameOutput } from './gameChunks'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// Universal standalone offline game build for Apple iOS (Capacitor), Windows / Steam / Epic (Tauri), and Web PWA
export default defineConfig({
  root: 'phone',
  base: './',
  publicDir: false,
  plugins: [vue()],
  build: {
    rollupOptions: { output: gameOutput },
    outDir: '../dist-app',
    emptyOutDir: true,
    target: ['es2020', 'safari14', 'chrome90'],
  },
})
