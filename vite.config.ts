import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
export default defineConfig({
  base: './',
  plugins: [react(), tailwind()],
  build: { assetsInlineLimit: 100000, modulePreload: false, cssCodeSplit: false, target: 'es2022' },
})
