/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { tanstackRouter } from '@tanstack/router-plugin/vite'

// Same toolchain as CCPL-ERP-Frontend and the teleconsult app; its own port so all can run at once.
// `--mode prototype` (npm run build:prototype) builds the whole app as one bundle with every asset inlined, which
// prototype/build.mjs then packs into the single file prototype/member-portal.html (opens from disk, demo data).
// `--mode whitelabel` (npm run build:whitelabel) builds the portal for the white-label server ("white labeling/
// whitelabel/server.py"), which serves it at /member/ with each partner's name, logo and colours (lib/whitelabel.ts).
export default defineConfig(({ mode }) => {
  const prototype = mode === 'prototype'
  const whitelabel = mode === 'whitelabel'
  return {
    base: prototype ? './' : whitelabel ? '/member/' : process.env.VITE_BASE_PATH || '/',
    // `--host` (testing on a phone over Wi-Fi) serves HTTPS: phones only give location (Near me) and install the PWA on a secure page
    plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: !prototype }), react(), ...(process.argv.includes('--host') ? [basicSsl()] : [])],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: {
      port: 5177,
      // HTTPS tunnel for testing on a phone (npx cloudflared tunnel --url http://localhost:5177): Web Share with
      // files and the clipboard only work over https or on localhost.
      allowedHosts: ['.trycloudflare.com'],
      // ccpl-api (member module) for `npm run dev:live`; local ccpl-api runs on PORT=3011. MEMBER_API_TARGET overrides.
      proxy: { '/api': { target: process.env.MEMBER_API_TARGET || 'http://localhost:3011', changeOrigin: true } },
    },
    ...(whitelabel && {
      // demo data until the white-label server and ccpl-api share accounts; kept apart from the normal dist/
      define: { 'import.meta.env.VITE_API_MODE': JSON.stringify('mock') },
      build: { outDir: 'dist-whitelabel' },
    }),
    ...(prototype && {
      // the prototype always runs on the in-browser demo data, whatever a local .env says
      define: { 'import.meta.env.VITE_API_MODE': JSON.stringify('mock') },
      build: {
        outDir: 'dist-prototype',
        assetsInlineLimit: () => true,
        cssCodeSplit: false,
        rolldownOptions: { output: { inlineDynamicImports: true } },
      },
    }),
    test: { include: ['src/**/*.test.{ts,tsx}'], environment: 'jsdom', passWithNoTests: true },
  }
})
