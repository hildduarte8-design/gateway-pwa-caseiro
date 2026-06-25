import { useState, useEffect } from 'react'
import { Cobranca, Usuario } from '../types'
import CobrancaCard from '../components/CobrancaCard'
import Header from '../components/Header'
import NotificacaoStatus from '../components/NotificacaoStatus'
import {
  registerServiceWorker,
  subscribeToPushNotifications,
  sendSubscriptionToBackend,
  getVapidPublicKey,
  triggerTestNotification,
} from '../lib/push'

interface DashboardPageProps {
  usuario: Usuario
  onLogout: () => void
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function DashboardPage({ usuario, onLogout }: DashboardPageProps) {
  const [cobrancas] = useState<Cobranca[]>([
    {
      id: 1024,
      clienteId: 1,
      valor: 150.0,
      vencimento: 'Hoje',
      status: 'PENDENTE',
      descricao: 'Fatura #1024 — Serviços Prestados',
    },
    {
      id: 1025,
      clienteId: 1,
      valor: 250.0,
      vencimento: 'Em 5 dias',
      status: 'PENDENTE',
      descricao: 'Fatura #1025 — Consultoria',
    },
    {
      id: 1026,
      clienteId: 1,
      valor: 500.0,
      vencimento: 'Em 10 dias',
      status: 'PENDENTE',
      descricao: 'Fatura #1026 — Desenvolvimento',
    },
  ])

  const [notificacoesAtivas, setNotificacoesAtivas] = useState(false)
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)

  // Inicializar Service Worker
  useEffect(() => {
    const init = async () => {
      const reg = await registerServiceWorker()
      setSwRegistration(reg)
    }
    init()

    // Capturar evento de instalação do PWA
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
      console.log('PWA pronto para instalar!')
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
    }
  }, [])

  const handleAtivarNotificacoes = async () => {
    if (!swRegistration) {
      alert('Aguarde o app carregar completamente')
      return
    }

    try {
      const vapidPublicKey = await getVapidPublicKey()
      const subscription = await subscribeToPushNotifications(swRegistration, vapidPublicKey)

      if (subscription) {
        const success = await sendSubscriptionToBackend(subscription, String(usuario.id))
        if (success) {
          setNotificacoesAtivas(true)
        }
      }
    } catch (err) {
      console.error('Erro ao ativar notificações:', err)
      alert('Erro ao ativar notificações')
    }
  }

  const handleDispararNotificacao = async () => {
    try {
      await triggerTestNotification()
      alert('✅ Teste de notificação disparado!')
    } catch (err) {
      console.error('Erro:', err)
      alert('Erro ao disparar teste de notificação')
    }
  }

  const handleInstalarApp = async () => {
    if (!deferredPrompt) {
      alert('O navegador ainda não liberou a instalação. Tente novamente em alguns segundos.')
      return
    }

    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice

    if (outcome === 'accepted') {
      console.log('✅ Usuário aceitou instalar o PWA')
    } else {
      console.log('❌ Usuário recusou instalar o PWA')
    }

    setDeferredPrompt(null)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header usuario={usuario} onLogout={onLogout} />

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Status de Notificações */}
        <NotificacaoStatus
          ativa={notificacoesAtivas}
          onAtivar={handleAtivarNotificacoes}
          onDisparar={handleDispararNotificacao}
          onInstalar={handleInstalarApp}
        />

        {/* Seção de Cobranças */}
        <div className="mt-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Cobranças Ativas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cobrancas.map((cobranca) => (
              <CobrancaCard key={cobranca.id} cobranca={cobranca} backendUrl={BACKEND_URL} />
            ))}
          </div>
        </div>

        {/* Info Footer */}
        <div className="mt-12 p-6 bg-blue-50 border-2 border-blue-300 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>💡 Dica:</strong> Ative as notificações para receber alertas quando suas cobranças
            vencerem. Instale o app para receber notificações mesmo com o navegador fechado.
          </p>
        </div>
      </div>
    </div>
  )
}
