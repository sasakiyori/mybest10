/// <reference types="vitest/config" />
import { defineConfig, type ViteDevServer, type PreviewServer } from 'vite'
import react from '@vitejs/plugin-react'
import books from './api/books.js'

function setup(server: ViteDevServer | PreviewServer) {
  server.middlewares.use('/api/books', books)
}

export default defineConfig({
  base: process.env.VERCEL ? '/' : '/mybest10/',
  plugins: [
    react(),
    { name: 'books', configureServer: setup, configurePreviewServer: setup },
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
