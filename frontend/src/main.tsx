import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)

// ============================================
// PWA: registro do Service Worker
// A checagem periódica agora é feita de forma segura
// dentro do ciclo de vida do React (no App.tsx)
// ============================================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').then((registration) => {
      
      // Dispara quando um Service Worker novo termina de instalar.
      registration.addEventListener('updatefound', () => {
        const workerNovo = registration.installing
        if (!workerNovo) return
        
        workerNovo.addEventListener('statechange', () => {
          // "installed" + já existe um controller ativo = isto é uma
          // ATUALIZAÇÃO de uma versão anterior.
          if (workerNovo.state === 'installed' && navigator.serviceWorker.controller) {
            window.dispatchEvent(new CustomEvent('sw-atualizacao-disponivel'))
          }
        })
      })
      
    }).catch((err) => {
      console.error('Erro ao registrar Service Worker:', err)
    })
  })
}
