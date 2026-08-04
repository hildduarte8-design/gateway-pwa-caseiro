import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { Cobranca, Usuario } from '../types/cobranca'
import Header from '../components/Header'
import AdminPage from './AdminPage'
import { useToast } from '../contexts/ToastContext'
import {
  registerServiceWorker,
  subscribeToPushNotifications,
  sendSubscriptionToBackend,
  getVapidPublicKey,
  triggerTestNotification,
} from '../lib/push'
// Importa as páginas refatoradas
import ClientePaginaInicio from './ClientePaginaInicio'
import ClientePaginaFaturas from './ClientePaginaFaturas'
import ClientePaginaPlano from './ClientePaginaPlano'
import ClientePaginaPerfil from './ClientePaginaPerfil'
import ClientePaginaSuporte from './ClientePaginaSuporte'

interface DashboardPageProps {
  usuario: Usuario
  onLogout: () => void
  onAtualizarUsuario: (dadosParciais: Partial<Usuario>) => void
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

type FiltroFatura = 'TODAS' | 'PENDENTE' | 'PAGA' | 'ATRASADA' | 'CANCELADA'

export default function DashboardPage({ usuario, onLogout, onAtualizarUsuario }: DashboardPageProps) {
  const { mostrarToast } = useToast()
  const location = useLocation()
  const navigate = useNavigate()

  // ============ ESTADO DE COBRANÇAS ============
  const [cobrancas, setCobrancas] = useState<Cobranca[]>([])
  const [carregando, setCarregando] = useState(true)

  // ============ ESTADO DE NOTIFICAÇÕES ============
  const [notificacoesAtivas, setNotificacoesAtivas] = useState(false)
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [appInstalado, setAppInstalado] = useState(false)

  // ============ ESTADO DE FILTROS ============
  const [filtroFatura, setFiltroFatura] = useState<FiltroFatura>('TODAS')

  // ============ ESTADO DE PULL-TO-REFRESH ============
  const [pullStartPoint, setPullStartPoint] = useState(0)
  const [pullDistance, setPullDistance] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)
  // Referência pro elemento raiz deste componente — usada só pra achar,
  // subindo na árvore, o <main> que É o elemento que realmente rola hoje
  // (desde a reestruturação com Sidebar/AppLayout, a janela/document não
  // rola mais — quem rola é o <main overflow-y-auto> do AppLayout).
  const containerRef = useRef<HTMLDivElement>(null)

  const getScrollContainer = () => containerRef.current?.closest('main') || null

  // ============ SINCRONIZAÇÃO DE ROTA ============
  const paginaAtual = useMemo(() => {
    const path = location.pathname.split('/').pop() || 'inicio'
    if (path === 'inicio' || path === 'dashboard') return 'dashboard'
    return path
  }, [location.pathname])

  const setPaginaAtual = (pagina: string) => {
    const target = pagina === 'dashboard' ? 'inicio' : pagina
    navigate(`/cliente/${target}`)
  }

  // ============ BUSCA DE COBRANÇAS ============
  // 🔒 CORREÇÃO: envolvido em useCallback com dependência em usuario.clienteId.
  // Antes, buscarCobrancas era recriada a cada render (nova referência de função),
  // o que podia disparar loops de re-renderização e requisições de rede
  // desnecessárias em componentes filhos/efeitos que dependessem dela.
  // Agora a função só muda de referência quando usuario.clienteId muda de fato.
  const buscarCobrancas = useCallback(
    async (isAtualizacaoSilenciosa = false) => {
      if (!usuario.clienteId) {
        setCarregando(false)
        return
      }
      if (!isAtualizacaoSilenciosa) setCarregando(true)

      try {
        const token = localStorage.getItem('token')
        const response = await fetch(`${BACKEND_URL}/api/cobrancas/${usuario.clienteId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        const data = await response.json()
        setCobrancas(data.data || [])
      } catch (err) {
        console.error('Erro ao buscar cobranças:', err)
      } finally {
        if (!isAtualizacaoSilenciosa) setCarregando(false)
      }
    },
    [usuario.clienteId]
  )

  // ============ EFEITO: BUSCAR COBRANÇAS AO MONTAR ============
  useEffect(() => {
    buscarCobrancas()
  }, [buscarCobrancas])

  // ============ EFEITO: INICIALIZAR SERVICE WORKER E NOTIFICAÇÕES ============
  useEffect(() => {
    const init = async () => {
      const reg = await registerServiceWorker()
      setSwRegistration(reg)
    }
    init()

    if ('Notification' in window && Notification.permission === 'granted') {
      setNotificacoesAtivas(true)
    }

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

  // ============ LÓGICA: PULL-TO-REFRESH ============
  // Agora verifica o scrollTop do <main> real (via getScrollContainer()),
  // não mais window.scrollY — que sempre valia 0 e fazia o gesto disparar
  // em qualquer arrasto pra baixo, em qualquer parte da tela.
  const onTouchStart = (e: React.TouchEvent) => {
    const scrollEl = getScrollContainer()
    if (scrollEl && scrollEl.scrollTop <= 0) {
      setPullStartPoint(e.touches[0].clientY)
    } else {
      setPullStartPoint(0)
    }
  }

  const onTouchMove = (e: React.TouchEvent) => {
    if (!pullStartPoint) return
    const scrollEl = getScrollContainer()
    if (!scrollEl || scrollEl.scrollTop > 0) {
      // Usuário já rolou a lista pra baixo no meio do gesto — cancela
      setPullStartPoint(0)
      setPullDistance(0)
      return
    }
    const currentY = e.touches[0].clientY
    const diff = currentY - pullStartPoint

    if (diff > 0) {
      setPullDistance(Math.min(diff, 80))
    }
  }

  const onTouchEnd = async () => {
    if (pullDistance > 60 && !isRefreshing) {
      setIsRefreshing(true)
      setPullDistance(60)
      await buscarCobrancas(true)
      setIsRefreshing(false)
    }
    setPullStartPoint(0)
    setPullDistance(0)
  }

  //// ============ HANDLERS: NOTIFICAÇÕES ============
  const handleAtivarNotificacoes = async () => {
    if (!swRegistration) {
      mostrarToast('Aguarde o app carregar completamente', 'info')
      return
    }
    try {
      const vapidPublicKey = await getVapidPublicKey()
      const subscription = await subscribeToPushNotifications(swRegistration, vapidPublicKey)
      if (subscription) {
        // 🔑 Pegamos o token para validar a requisição
        const token = localStorage.getItem('token') || ''
        const success = await sendSubscriptionToBackend(subscription, token)
        if (success) {
          setNotificacoesAtivas(true)
          mostrarToast('Notificações ativadas com sucesso!', 'sucesso')
        }
      }
    } catch (err) {
      console.error('Erro ao ativar notificações:', err)
      mostrarToast('Erro ao ativar notificações', 'erro')
    }
  }

  const handleDispararNotificacao = async () => {
    try {
      // 🔑 Pegamos o token para validar a requisição
      const token = localStorage.getItem('token') || ''
      await triggerTestNotification(token)
      mostrarToast('Teste de notificação disparado!', 'sucesso')
    } catch (err) {
      console.error('Erro:', err)
      mostrarToast('Erro ao disparar teste de notificação', 'erro')
    }
  }

  const handleInstalarApp = async () => {
    if (!deferredPrompt) {
      mostrarToast('O navegador ainda não liberou a instalação. Tente novamente em alguns segundos.', 'info')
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
    <div
      ref={containerRef}
      className="min-h-screen bg-gray-50 dark:bg-slate-950 transition-colors duration-300"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <Header
        usuario={usuario}
        onLogout={onLogout}
        paginaAtual={paginaAtual}
        onNavegar={setPaginaAtual}
      />

      {/* ============ INDICADOR VISUAL DO PULL-TO-REFRESH ============ */}
      <div
        className="fixed top-0 left-0 right-0 flex justify-center z-50 pointer-events-none transition-transform duration-200"
        style={{
          transform: `translateY(${pullDistance > 0 ? pullDistance + 60 : -100}px)`,
          opacity: pullDistance > 0 ? 1 : 0,
        }}
      >
        <div className="bg-white dark:bg-slate-800 shadow-lg rounded-full p-2 border border-gray-100 dark:border-slate-700">
          <svg
            className={`w-6 h-6 text-indigo-600 dark:text-indigo-400 ${isRefreshing ? 'animate-spin' : ''}`}
            style={{ transform: `rotate(${pullDistance * 4}deg)` }}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <Routes>
          <Route
            path="/inicio"
            element={
              <ClientePaginaInicio
                usuario={usuario}
                carregando={carregando}
                cobrancas={cobrancas}
                notificacoesAtivas={notificacoesAtivas}
                appInstalado={appInstalado}
                onAtivarNotificacoes={handleAtivarNotificacoes}
                onDispararNotificacao={handleDispararNotificacao}
                onInstalarApp={handleInstalarApp}
              />
            }
          />

          <Route
            path="/faturas"
            element={
              <ClientePaginaFaturas
                carregando={carregando}
                cobrancas={cobrancas}
                filtroFatura={filtroFatura}
                onFiltroChange={setFiltroFatura}
              />
            }
          />

          <Route
            path="/plano"
            element={<ClientePaginaPlano usuario={usuario} />}
          />

          <Route
            path="/perfil"
            element={
              <ClientePaginaPerfil usuario={usuario} onAtualizarUsuario={onAtualizarUsuario} />
            }
          />

          <Route
            path="/suporte"
            element={<ClientePaginaSuporte usuario={usuario} />}
          />

          <Route path="/admin/*" element={<AdminPage />} />

          <Route path="/" element={<Navigate to="/cliente/inicio" replace />} />
          <Route path="*" element={<Navigate to="/cliente/inicio" replace />} />
        </Routes>
      </div>
    </div>
  )
}
