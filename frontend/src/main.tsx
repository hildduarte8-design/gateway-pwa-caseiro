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
// Executa apenas no build de produção (Vercel/Host)
// ============================================
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js')
      .then((registration) => {
        // 1. Se já houver uma nova versão aguardando ativação no navegador
        if (registration.waiting) {
          window.dispatchEvent(new CustomEvent('sw-atualizacao-disponivel'))
        }

        // 2. Dispara quando um Service Worker novo termina de instalar em segundo plano
        registration.addEventListener('updatefound', () => {
          const workerNovo = registration.installing
          if (!workerNovo) return

          workerNovo.addEventListener('statechange', () => {
            // "installed" + já existe um controller ativo = ATUALIZAÇÃO de versão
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
