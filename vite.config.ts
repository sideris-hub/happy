import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { handleCardApi, purgeExpired } from './server/cardStore.mjs'

const cardApi: Plugin = {
  name: 'happy-card-api',
  configureServer(server) {
    const timer = setInterval(() => { void purgeExpired().catch((error) => console.error('Card cleanup failed', error)); }, 60_000)
    server.httpServer?.once('close', () => clearInterval(timer))
    void purgeExpired().catch((error) => console.error('Card cleanup failed', error))
    server.middlewares.use((req, res, next) => {
      void handleCardApi(req, res).then((handled) => { if (!handled) next() }).catch(next)
    })
  },
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    cardApi,
  ],
})
