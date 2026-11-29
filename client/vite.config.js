import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { prerenderHead } from './scripts/prerender-head.mjs'

// After each build, write every route's title, description, canonical and
// structured data into dist as static HTML (see scripts/prerender-head.mjs).
const prerenderSeoHead = () => {
  let distDir
  return {
    name: 'sourceline:prerender-seo-head',
    apply: 'build',
    configResolved(config) {
      distDir = path.resolve(config.root, config.build.outDir)
    },
    async closeBundle() {
      try {
        const files = await prerenderHead(distDir)
        console.log(`\nPre-rendered search tags for ${files.length} route(s).`)
      } catch (err) {
        // Never let this step fail a deploy: without it the site still works,
        // it just serves one shared set of tags as it did before.
        console.warn(`\n[sourceline] Search-tag pre-render SKIPPED: ${err.message}`)
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), prerenderSeoHead()],
  build: {
    chunkSizeWarningLimit: 1000,
  },
  test: {
    globals: true,
    environment: 'node',
  },
})
