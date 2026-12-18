import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import { sharedPublicAssets } from './build/shared-public-assets.js'

const root = fileURLToPath(new URL('.', import.meta.url))
const agenda = fileURLToPath(new URL('../../public/assets/js/features/agenda.js', import.meta.url))

export default defineConfig({
  root,
  publicDir: false,
  plugins: [
    vue(),
    sharedPublicAssets(fileURLToPath(new URL('../../public', import.meta.url))),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@agenda': agenda,
    },
  },
  base: './',
  build: {
    outDir: fileURLToPath(new URL('../../dist/vue', import.meta.url)),
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    open: false,
    fs: {
      allow: [root, agenda, fileURLToPath(new URL('../../node_modules', import.meta.url))],
    },
  },
})
