import { useState, useEffect } from 'react'
import { Cobranca, Usuario } from '../types/cobranca'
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
  const [cobrancas, setCobrancas] = useState<Cobranca[]>([])
  const [carregando, setCarregando] = useState(true)
  const [notificacoesAtivas, setNotificacoesAtivas] = useState(false)
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [appInstalado, setAppInstalado] = useState(false)

  // Buscar cobranças do backend
  useEffect(() => {
    const buscarCobrancas = async () => {
      try {
        const response = await fetch(`${BACKEND_URL}/api/cobrancas/${usuario.clienteId}`)
        const data = await response.json()
        setCobrancas(data.data || [])
      } catch (err) {
        console.error('Erro ao buscar cobranças:', err)
      } finally {
        setCarregando(false)
      }
    }
    buscarCobrancas()
  }, [usuario.id])

 // Inicializar Service Worker e PWA
  useEffect(() => {
    const init = async () => {
      const reg = await registerServiceWorker()
      setSwRegistration(reg)
    }
    init()

    // 👇 AS 3 LINHAS NOVAS QUE CURAM A AMNÉSIA DAS NOTIFICAÇÕES 👇
    if ('Notification' in window && Notification.permission === 'granted') {
      setNotificacoesAtivas(true)
    }

    // Esconde botão se já está instalado
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setAppInstalado(true)
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
    }

    const handleAppInstalled = () => {
      setAppInstalado(true)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstall)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall)
      window.removeEventListener('appinstalled', handleAppInstalled)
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
        if (success) setNotificacoesAtivas(true)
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
    }
    setDeferredPrompt(null)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header usuario={usuario} onLogout={onLogout} />

      <div className="max-w-6xl mx-auto px-4 py-8">
        <NotificacaoStatus
          ativa={notificacoesAtivas}
          appInstalado={appInstalado}
          onAtivar={handleAtivarNotificacoes}
          onDisparar={handleDispararNotificacao}
          onInstalar={handleInstalarApp}
        />

        <div className="mt-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Cobranças Ativas</h2>
          {carregando ? (
            <p className="text-gray-500">Carregando cobranças...</p>
          ) : cobrancas.length === 0 ? (
            <p className="text-gray-500">Nenhuma cobrança encontrada.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {cobrancas.map((cobranca) => (
                <CobrancaCard key={cobranca.id} cobranca={cobranca} backendUrl={BACKEND_URL} />
              ))}
            </div>
          )}
        </div>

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
