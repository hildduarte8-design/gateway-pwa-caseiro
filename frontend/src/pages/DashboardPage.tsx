import { useState, useEffect } from 'react'
import { Cobranca } from '../types'
import CobrancaCard from '../components/CobrancaCard'
import Header from '../components/Header'
import NotificacaoStatus from '../components/NotificacaoStatus'

interface DashboardPageProps {
  usuario: any
  onLogout: () => void
}

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'https://gateway-backend-imperial.onrender.com'

export default function DashboardPage({ usuario, onLogout }: DashboardPageProps) {
  const [cobrancas] = useState<Cobranca[]>([
    {
      id: 1024,
      valor: 150.00,
      vencimento: 'Hoje',
      status: 'PENDENTE',
      descricao: 'Fatura #1024 — Serviços Prestados'
    }
  ])
  const [notificacoesAtivas, setNotificacoesAtivas] = useState(false)
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)

  useEffect(() => {
    // Registrar Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/service-worker.js')
        .then(reg => {
          setSwRegistration(reg)
          console.log('Service Worker registrado')
        })
        .catch(err => console.error('Erro ao registrar SW:', err))
    }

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
    const permission = await Notification.requestPermission()
    if (permission === 'granted') {
      setNotificacoesAtivas(true)
      await registrarTokenPush(swRegistration)
    }
  }

  const handleInstalarApp = async () => {
    if (!deferredPrompt) {
      alert('O navegador ainda não liberou a instalação. Verifique se o app já não está instalado.')
      return
    }

    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    
    if (outcome === 'accepted') {
      console.log('Usuário aceitou instalar o PWA')
    } else {
      console.log('Usuário recusou instalar o PWA')
    }
    
    setDeferredPrompt(null)
  }

  const registrarTokenPush = async (reg: ServiceWorkerRegistration) => {
    const publicKey = 'BMeZlwdKrpA7LEhd8ssFPC8wst9s7HhSsBRRHB76o0euCWLsom7bDeVIU0E8kHoJ3bT8hmLzBLsIuYYLZ4lSBXo'
    const applicationServerKey = urlBase64ToUint8Array(publicKey)
    try {
      const subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey
      })
      await fetch(`${BACKEND_URL}/api/registar-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(subscription)
      })
      console.log('Token registrado com sucesso')
    } catch (err) {
      console.error('Erro ao registrar token:', err)
    }
  }

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = '='.repeat((4 - base64String.length % 4) % 4)
    const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
    const rawData = window.atob(base64)
    const outputArray = new Uint8Array(rawData.length)
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i)
    }
    return outputArray
  }

  const handleDispararNotificacao = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/simular-cron-vencimento`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      const data = await response.json()
      alert(data.message)
    } catch (err) {
      console.error('Erro:', err)
      alert('Erro ao disparar notificação')
    }
  }

  return (
    <div className="min-h-screen">
      <Header usuario={usuario} onLogout={onLogout} />
      <div className="max-w-6xl mx-auto px-4 py-8">
        <NotificacaoStatus 
          ativa={notificacoesAtivas}
          onAtivar={handleAtivarNotificacoes}
          onDisparar={handleDispararNotificacao}
          onInstalar={handleInstalarApp}
        />
        <div className="mt-8">
          <h2 className="text-2xl font-bold text-white mb-6">Cobranças Ativas</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cobrancas.map(cobranca => (
              <CobrancaCard 
                key={cobranca.id} 
                cobranca={cobranca}
                backendUrl={BACKEND_URL}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
