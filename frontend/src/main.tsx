import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

// Importação dos Contextos Globais
import { AuthProvider } from './contexts/AuthContext'
import { PermissionsProvider } from './contexts/PermissionsContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { ToastProvider } from './contexts/ToastContext'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PermissionsProvider>
          <ThemeProvider>
            <ToastProvider>
              <App />
            </ToastProvider>
          </ThemeProvider>
        </PermissionsProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)

// ============================================
// PWA: Registro do Service Worker
// ============================================
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js')
      .then((registration) => {
        
        // 1. Se já existe uma versão aguardando quando a página carrega
        if (registration.waiting) {
          // Checa se acabamos de clicar no botão de atualizar
          if (sessionStorage.getItem('atualizando-pwa')) {
            sessionStorage.removeItem('atualizando-pwa') // Limpa o aviso e segue a vida
          } else {
            window.dispatchEvent(new CustomEvent('sw-atualizacao-disponivel'))
          }
        }

        // 2. Dispara quando baixa uma nova versão em segundo plano
        registration.addEventListener('updatefound', () => {
          const workerNovo = registration.installing
          if (!workerNovo) return

          workerNovo.addEventListener('statechange', () => {
            if (workerNovo.state === 'installed' && navigator.serviceWorker.controller) {
              window.dispatchEvent(new CustomEvent('sw-atualizacao-disponivel'))
            }
          })
        })
      })
      .catch((err) => {
        console.error('Erro ao registrar Service Worker:', err)
      })
  })
}
