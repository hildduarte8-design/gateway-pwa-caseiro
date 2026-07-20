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
// PWA: registro do Service Worker + checagem periódica de versão nova
//
// Sem isso, o navegador só percebe que existe uma versão nova do
// service-worker.js quando o usuário fecha e reabre o app "do zero"
// (nem sempre acontece, principalmente em quem deixa o app aberto em
// segundo plano por dias). Aqui a gente força uma checagem a cada
// 30 minutos e avisa o usuário quando uma atualização é instalada,
// oferecendo recarregar a página na hora.
// ============================================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').then((registration) => {
      // Checa por versão nova a cada 30 minutos, enquanto o app
      // estiver aberto — não depende do usuário fechar e abrir de novo.
      setInterval(() => {
        registration.update().catch((err) => {
          console.warn('Falha ao checar atualização do Service Worker:', err)
        })
      }, 30 * 60 * 1000)
      // Dispara quando um Service Worker novo termina de instalar.
      registration.addEventListener('updatefound', () => {
        const workerNovo = registration.installing
        if (!workerNovo) return
        workerNovo.addEventListener('statechange', () => {
          // "installed" + já existe um controller ativo = isto é uma
          // ATUALIZAÇÃO de uma versão anterior, não a primeira instalação
          // do app (nesse caso não existe controller ainda).
          // Em vez de confirm() nativo, dispara um evento que o
          // componente <SwUpdateToast /> escuta pra mostrar um toast
          // com botão "Atualizar agora" (ver src/components/SwUpdateToast.tsx).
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
