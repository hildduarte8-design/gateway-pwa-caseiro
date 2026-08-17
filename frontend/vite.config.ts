import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig({
  plugins: [
    react(),
    
    // Analisador de Bundle (abre um mapa no navegador ao rodar npm run build)
    visualizer({
      open: true,
      gzipSize: true,
      brotliSize: true,
      filename: 'analise-bundle.html',
    }) as any,

    // Configuração do PWA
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
        display: 'standalone'
      }
    })
  ],
  server: {
    port: 5173
  },
  build: {
    // Quebra o sistema em pedaços menores (chunks) para não travar o navegador e melhorar o tempo de resposta
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom')) {
              return 'vendor-react'
            }
            if (id.includes('lucide-react')) {
              return 'vendor-icons'
            }
            return 'vendor-core'
          }
        }
      }
    }
  }
})
