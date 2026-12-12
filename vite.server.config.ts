import { defineConfig } from 'vite'

/** Bundles the API server, including the booking rules it shares with the browser app. */
export default defineConfig({
  publicDir: false,
  build: { ssr: 'server/index.ts', outDir: 'dist-server', target: 'node22' },
})
