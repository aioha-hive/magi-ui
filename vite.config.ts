import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  plugins: [tailwindcss()],
  resolve: {
    alias: {
      '@aioha/lit-ui': here('../lit-ui/build/index.js'),
      '@aioha/providers/magi/lit': here('../providers/dist/magi/lit/index.js'),
      '@aioha/providers/lit': here('../providers/dist/lit/index.js')
    },
    dedupe: ['@aioha/i18n-keys', '@aioha/lit-ui', '@aioha/providers', 'lit', '@lit/context']
  },
  optimizeDeps: {
    force: true
  }
})
