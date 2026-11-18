/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'

// Same toolchain as CCPL-ERP-Frontend and the teleconsult app; its own port so all can run at once.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: true }), react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    port: 5177,
    // The member API (ccpl-api member module) once it exists; the app uses its mock until VITE_API_MODE=live.
    proxy: { '/api': { target: process.env.MEMBER_API_TARGET || 'http://localhost:3001', changeOrigin: true } },
  },
  test: { include: ['src/**/*.test.{ts,tsx}'], environment: 'jsdom', passWithNoTests: true },
})
