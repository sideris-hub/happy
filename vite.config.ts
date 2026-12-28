import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './', // works from a domain root and from a GitHub Pages subfolder
  plugins: [react()],
})
