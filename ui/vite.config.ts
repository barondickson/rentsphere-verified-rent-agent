import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    // Local dev: the Rent Agent runs with `cd agent && npm run rent:server`
    proxy: { '/api': { target: 'http://localhost:8402', rewrite: (p) => p.replace(/^\/api/, '') } },
  },
})
