import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'prompt',
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}']
      },
      manifest: {
        name: 'Gateway Imperial',
        short_name: 'Gateway',
        description: 'Painel de Gestão e Assinaturas',
        theme_color: '#4f46e5',
        background_color: '#0f172a',
        display: 'standalone',
        version: '1.0.1' // Incremente isso a cada deploy
      }
    })
  ],
  server: {
    port: 5173
  }
})
