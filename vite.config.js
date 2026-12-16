import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import seoPages from './scripts/seoPages.mjs'

export default defineConfig({
  plugins: [react(), seoPages()],
  base: '/calculadora-price/',
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
})
