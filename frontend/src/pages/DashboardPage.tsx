import { useState, useEffect, useMemo } from 'react'
import { Cobranca, Usuario } from '../types/cobranca'
import CobrancaCard from '../components/CobrancaCard'
import SkeletonCard, { SkeletonResumoCard } from '../components/SkeletonCard'
import EmptyState from '../components/EmptyState'
import Header from '../components/Header'
import NotificacaoStatus from '../components/NotificacaoStatus'
import AdminPage from './AdminPage'
import { useToast } from '../contexts/ToastContext'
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
  onAtualizarUsuario: (dadosParciais: Partial<Usuario>) => void
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'
const WHATSAPP_SUPORTE = import.meta.env.VITE_WHATSAPP_SUPORTE || '5511999999999'

// 👉 Opções de filtro da aba "Minhas Faturas"
type FiltroFatura = 'TODAS' | 'PENDENTE' | 'PAGA' | 'ATRASADA' | 'CANCELADA'

export default function DashboardPage({ usuario, onLogout, onAtualizarUsuario }: DashboardPageProps) {
  const { mostrarToast } = useToast()
  const [cobrancas, setCobrancas] = useState<Cobranca[]>([])
  const [carregando, setCarregando] = useState(true)
  const [notificacoesAtivas, setNotificacoesAtivas] = useState(false)
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [appInstalado, setAppInstalado] = useState(false)

  // 👉 NOVO ESTADO: Controla qual página está aparecendo
  // Inicializa a partir da URL (#faturas, #perfil, etc.) para sobreviver a refresh
  const [paginaAtual, setPaginaAtualState] = useState(() => {
    const hash = window.location.hash.replace('#', '')
    return hash || 'dashboard'
  })

  // Muda a página E registra no histórico do navegador, para que o botão "voltar"
  // do celular navegue entre as abas do app em vez de sair do app
  const setPaginaAtual = (pagina: string) => {
    setPaginaAtualState(pagina)
    window.history.pushState({ pagina }, '', `#${pagina}`)
  }

  // Escuta o botão "voltar" do navegador/celular
  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      const pagina = e.state?.pagina || 'dashboard'
      setPaginaAtualState(pagina)
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  // 👉 Estado do upload de foto de perfil
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [enviandoFoto, setEnviandoFoto] = useState(false)
  const [fotoUrlAtual, setFotoUrlAtual] = useState<string | undefined>(usuario.fotoUrl)

  // 👉 Estado da troca de senha
  const [mostrarFormSenha, setMostrarFormSenha] = useState(false)
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [trocandoSenha, setTrocandoSenha] = useState(false)
  const [mensagemSenha, setMensagemSenha] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)

  // 👉 Estado da edição de dados do perfil
  const [editandoPerfil, setEditandoPerfil] = useState(false)
  const [nomeEdit, setNomeEdit] = useState(usuario.nome || '')
  const [salvandoPerfil, setSalvandoPerfil] = useState(false)
  const [mensagemPerfil, setMensagemPerfil] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)

  // 👉 Estado da aba "Minhas Faturas": qual filtro de status está selecionado
  const [filtroFatura, setFiltroFatura] = useState<FiltroFatura>('TODAS')

  // Buscar cobranças do backend
  useEffect(() => {
    const buscarCobrancas = async () => {
      // Proteção: nunca faz o fetch se o clienteId não estiver disponível
      // (evita requisições tipo /api/cobrancas/undefined, ex: sessão antiga em cache)
      if (!usuario.clienteId) {
        console.warn('clienteId ausente — sessão pode estar desatualizada. Faça login novamente.')
        setCarregando(false)
        return
      }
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
        setCarregando(false)
      }
    }
    buscarCobrancas()
  }, [usuario.id]) // Nota: Como ajustamos no passo anterior, o endpoint já usa usuario.clienteId

  // Inicializar Service Worker e PWA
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

  // 👉 Resumo calculado a partir das cobranças (cards da tela inicial)
  const resumo = useMemo(() => {
    const abertas = cobrancas.filter((c) => c.status === 'PENDENTE' || c.status === 'ATRASADA')
    const totalAberto = abertas.reduce((soma, c) => soma + Number(c.valor), 0)
    const temAtrasada = cobrancas.some((c) => c.status === 'ATRASADA')

    const proximaAberta = [...abertas].sort(
      (a, b) => new Date(a.vencimento).getTime() - new Date(b.vencimento).getTime()
    )[0]

    const pagas = cobrancas.filter((c) => c.status === 'PAGA').length
    const totalCobrancas = cobrancas.length
    const percentualPago = totalCobrancas > 0 ? Math.round((pagas / totalCobrancas) * 100) : 0

    return {
      totalAberto,
      quantidadeAbertas: abertas.length,
      temAtrasada,
      proximoVencimento: proximaAberta ? new Date(proximaAberta.vencimento) : null,
      percentualPago,
    }
  }, [cobrancas])

  // 👉 Lista de faturas já filtrada (pelo status escolhido) e ordenada
  // por vencimento mais recente primeiro — usada na aba "Minhas Faturas"
  const faturasFiltradas = useMemo(() => {
    const filtradas =
      filtroFatura === 'TODAS' ? cobrancas : cobrancas.filter((c) => c.status === filtroFatura)

    return [...filtradas].sort(
      (a, b) => new Date(b.vencimento).getTime() - new Date(a.vencimento).getTime()
    )
  }, [cobrancas, filtroFatura])

  // 👉 Contagem de faturas por status, para mostrar nos botões de filtro
  const contagemPorStatus = useMemo(() => {
    return {
      TODAS: cobrancas.length,
      PENDENTE: cobrancas.filter((c) => c.status === 'PENDENTE').length,
      PAGA: cobrancas.filter((c) => c.status === 'PAGA').length,
      ATRASADA: cobrancas.filter((c) => c.status === 'ATRASADA').length,
      CANCELADA: cobrancas.filter((c) => c.status === 'CANCELADA').length,
    }
  }, [cobrancas])

  const saudacao = useMemo(() => {
    const hora = new Date().getHours()
    if (hora < 12) return 'Bom dia'
    if (hora < 18) return 'Boa tarde'
    return 'Boa noite'
  }, [])

  const dataHoje = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  const handleAtivarNotificacoes = async () => {
    if (!swRegistration) {
      mostrarToast('Aguarde o app carregar completamente', 'info')
      return
    }
    try {
      const vapidPublicKey = await getVapidPublicKey()
      const subscription = await subscribeToPushNotifications(swRegistration, vapidPublicKey)
      if (subscription) {
        const success = await sendSubscriptionToBackend(subscription, String(usuario.id))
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
      await triggerTestNotification()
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

  const handleSelecionarFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0]
    if (!arquivo) return

    if (!arquivo.type.startsWith('image/')) {
      mostrarToast('Por favor, selecione um arquivo de imagem.', 'erro')
      return
    }
    if (arquivo.size > 5 * 1024 * 1024) {
      mostrarToast('A imagem deve ter no máximo 5MB.', 'erro')
      return
    }

    // Preview local imediato
    const previewUrl = URL.createObjectURL(arquivo)
    setFotoPreview(previewUrl)
    setEnviandoFoto(true)

    try {
      const token = localStorage.getItem('token')
      const formData = new FormData()
      formData.append('foto', arquivo)

      const response = await fetch(`${BACKEND_URL}/api/auth/foto`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })

      if (!response.ok) {
        throw new Error('Falha no upload')
      }

      const data = await response.json()
      setFotoUrlAtual(data.fotoUrl)
      onAtualizarUsuario({ fotoUrl: data.fotoUrl })
      mostrarToast('Foto de perfil atualizada!', 'sucesso')
    } catch (err) {
      console.error('Erro ao enviar foto:', err)
      mostrarToast('Erro ao enviar a foto. Tente novamente.', 'erro')
      setFotoPreview(null)
    } finally {
      setEnviandoFoto(false)
    }
  }

  const handleSalvarPerfil = async () => {
    setMensagemPerfil(null)
    if (!nomeEdit.trim()) {
      setMensagemPerfil({ tipo: 'erro', texto: 'O nome não pode ficar vazio.' })
      return
    }

    setSalvandoPerfil(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${BACKEND_URL}/api/auth/perfil`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nome: nomeEdit }),
      })
      const data = await response.json()

      if (!response.ok) {
        setMensagemPerfil({ tipo: 'erro', texto: data.message || 'Erro ao salvar.' })
        return
      }

      // Atualiza o usuário em memória (Header reflete na hora, sem precisar relogar)
      onAtualizarUsuario({ nome: nomeEdit })

      setMensagemPerfil({ tipo: 'sucesso', texto: 'Dados atualizados com sucesso!' })
      setEditandoPerfil(false)
    } catch (err) {
      console.error('Erro ao salvar perfil:', err)
      setMensagemPerfil({ tipo: 'erro', texto: 'Erro de conexão. Tente novamente.' })
    } finally {
      setSalvandoPerfil(false)
    }
  }

  const handleTrocarSenha = async (e: React.FormEvent) => {
    e.preventDefault()
    setMensagemSenha(null)

    if (novaSenha.length < 6) {
      setMensagemSenha({ tipo: 'erro', texto: 'A nova senha deve ter no mínimo 6 caracteres.' })
      return
    }
    if (novaSenha !== confirmarSenha) {
      setMensagemSenha({ tipo: 'erro', texto: 'A confirmação não corresponde à nova senha.' })
      return
    }

    setTrocandoSenha(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${BACKEND_URL}/api/auth/senha`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ senhaAtual, novaSenha }),
      })
      const data = await response.json()

      if (!response.ok) {
        setMensagemSenha({ tipo: 'erro', texto: data.message || 'Erro ao trocar senha.' })
        return
      }

      setMensagemSenha({ tipo: 'sucesso', texto: 'Senha alterada com sucesso!' })
      setSenhaAtual('')
      setNovaSenha('')
      setConfirmarSenha('')
      setTimeout(() => {
        setMostrarFormSenha(false)
        setMensagemSenha(null)
      }, 2000)
    } catch (err) {
      console.error('Erro ao trocar senha:', err)
      setMensagemSenha({ tipo: 'erro', texto: 'Erro de conexão. Tente novamente.' })
    } finally {
      setTrocandoSenha(false)
    }
  }

  const handleAbrirSuporte = () => {
    const mensagem = encodeURIComponent(
      `Olá! Sou ${usuario.nome} e preciso de ajuda com minha conta no Gateway Imperial.`
    )
    window.open(`https://wa.me/${WHATSAPP_SUPORTE}?text=${mensagem}`, '_blank')
  }

  // 👉 NOVA LÓGICA: Decide o que desenhar na tela com base na aba selecionada
  const renderConteudo = () => {
    switch (paginaAtual) {
      case 'dashboard':
        return (
          <>
            {/* 👉 Saudação personalizada */}
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-800">
                {saudacao}, {usuario.nome?.split(' ')[0] || 'Cliente'}! 👋
              </h2>
              <p className="text-gray-500 text-sm capitalize">{dataHoje}</p>
            </div>

            {/* 👉 Alerta de cobrança atrasada */}
            {resumo.temAtrasada && (
              <div className="mb-6 p-4 bg-red-50 border-2 border-red-300 rounded-lg flex items-center gap-3">
                <span className="text-2xl">⚠️</span>
                <p className="text-sm text-red-800 font-semibold">
                  Você tem cobranças atrasadas. Regularize para evitar interrupção do serviço.
                </p>
              </div>
            )}

            {/* 👉 Cards de resumo: skeleton enquanto carrega, dados reais depois */}
            {carregando ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <SkeletonResumoCard />
                <SkeletonResumoCard />
                <SkeletonResumoCard />
                <SkeletonResumoCard />
              </div>
            ) : (
              cobrancas.length > 0 && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                  <div className="bg-white rounded-xl p-4 border-2 border-gray-100 shadow-sm">
                    <p className="text-xs text-gray-500 mb-1">Total em Aberto</p>
                    <p className="text-2xl font-black text-gray-800">
                      R$ {resumo.totalAberto.toFixed(2).replace('.', ',')}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl p-4 border-2 border-gray-100 shadow-sm">
                    <p className="text-xs text-gray-500 mb-1">Faturas Pendentes</p>
                    <p className="text-2xl font-black text-gray-800">{resumo.quantidadeAbertas}</p>
                  </div>
                  <div className="bg-white rounded-xl p-4 border-2 border-gray-100 shadow-sm">
                    <p className="text-xs text-gray-500 mb-1">Próximo Vencimento</p>
                    <p className="text-2xl font-black text-gray-800">
                      {resumo.proximoVencimento
                        ? resumo.proximoVencimento.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
                        : '—'}
                    </p>
                  </div>
                  <div className="bg-white rounded-xl p-4 border-2 border-gray-100 shadow-sm">
                    <p className="text-xs text-gray-500 mb-1">Faturas Pagas no Período</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded-full transition-all"
                          style={{ width: `${resumo.percentualPago}%` }}
                        />
                      </div>
                      <span className="text-sm font-bold text-gray-700">{resumo.percentualPago}%</span>
                    </div>
                  </div>
                </div>
              )
            )}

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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                </div>
              ) : cobrancas.length === 0 ? (
                <EmptyState
                  icone="🎉"
                  titulo="Nenhuma cobrança ativa no momento"
                  subtitulo="Assim que uma nova fatura for gerada, ela vai aparecer aqui."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {cobrancas.map((cobranca) => (
                    <CobrancaCard key={cobranca.id} cobranca={cobranca} />
                  ))}
                </div>
              )}
            </div>

            {(!notificacoesAtivas || !appInstalado) && (
              <div className="mt-12 p-6 bg-blue-50 border-2 border-blue-300 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>💡 Dica:</strong>{' '}
                  {!notificacoesAtivas && 'Ative as notificações para receber alertas quando suas cobranças vencerem. '}
                  {!appInstalado && 'Instale o app para receber notificações mesmo com o navegador fechado.'}
                </p>
              </div>
            )}
          </>
        )

      case 'faturas': {
        // 👉 Configuração dos botões de filtro (rótulo + status correspondente)
        const filtros: { chave: FiltroFatura; label: string }[] = [
          { chave: 'TODAS', label: 'Todas' },
          { chave: 'PENDENTE', label: 'Pendentes' },
          { chave: 'ATRASADA', label: 'Atrasadas' },
          { chave: 'PAGA', label: 'Pagas' },
          { chave: 'CANCELADA', label: 'Canceladas' },
        ]

        return (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-1">Minhas Faturas</h2>
              <p className="text-gray-500 text-sm">Histórico completo das suas cobranças, mais recentes primeiro.</p>
            </div>

            {/* 👉 Abas de filtro por status */}
            <div className="flex flex-wrap gap-2 mb-6">
              {filtros.map((f) => {
                const ativo = filtroFatura === f.chave
                return (
                  <button
                    key={f.chave}
                    onClick={() => setFiltroFatura(f.chave)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold border-2 transition-colors ${
                      ativo
                        ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-indigo-300'
                    }`}
                  >
                    {f.label}
                    <span className={`ml-2 ${ativo ? 'text-indigo-100' : 'text-gray-400'}`}>
                      ({contagemPorStatus[f.chave]})
                    </span>
                  </button>
                )
              })}
            </div>

            {/* 👉 Lista de faturas filtradas */}
            {carregando ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </div>
            ) : faturasFiltradas.length === 0 ? (
              <EmptyState
                icone="📭"
                titulo={
                  filtroFatura === 'TODAS'
                    ? 'Você ainda não tem nenhuma fatura registrada'
                    : `Nenhuma fatura "${filtros.find((f) => f.chave === filtroFatura)?.label}" no momento`
                }
                subtitulo={
                  filtroFatura === 'TODAS'
                    ? undefined
                    : 'Tente outro filtro para ver suas demais faturas.'
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {faturasFiltradas.map((cobranca) => (
                  <CobrancaCard key={cobranca.id} cobranca={cobranca} />
                ))}
              </div>
            )}
          </div>
        )
      }

      case 'plano':
        return (
          <div className="bg-white rounded-lg p-8 shadow-sm border border-gray-100">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Meu Plano</h2>
            <div className="space-y-4">
              <div className="p-4 bg-indigo-50 rounded-lg border border-indigo-100">
                <p className="text-sm text-indigo-800 mb-1">Serviço Contratado</p>
                <p className="font-bold text-indigo-900 text-lg">{usuario.servicoContratado || 'Nenhum plano definido'}</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-sm text-gray-600 mb-1">Dia do Vencimento</p>
                <p className="font-bold text-gray-800 text-lg">Todo dia {usuario.diaVencimento || '--'}</p>
              </div>
            </div>
          </div>
        )

      case 'perfil':
        return (
          <div className="bg-white rounded-lg p-8 shadow-sm border border-gray-100">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Meu Perfil</h2>

            <div className="flex flex-col items-center mb-8">
              <label htmlFor="upload-foto" className="relative cursor-pointer group">
                <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-indigo-100 bg-indigo-600 flex items-center justify-center shadow-md">
                  {fotoPreview || fotoUrlAtual ? (
                    <img
                      src={fotoPreview || fotoUrlAtual}
                      alt="Foto de perfil"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-4xl font-bold text-white">
                      {usuario.nome?.charAt(0).toUpperCase() || '?'}
                    </span>
                  )}
                </div>
                <div className="absolute inset-0 rounded-full bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all flex items-center justify-center">
                  <span className="text-white text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                    {enviandoFoto ? '⏳' : '📷 Trocar'}
                  </span>
                </div>
                {!fotoPreview && !fotoUrlAtual && !enviandoFoto && (
                  <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-indigo-600 border-2 border-white flex items-center justify-center shadow-md animate-pulse">
                    <span className="text-white text-base leading-none">+</span>
                  </div>
                )}
                <input
                  id="upload-foto"
                  type="file"
                  accept="image/*"
                  onChange={handleSelecionarFoto}
                  disabled={enviandoFoto}
                  className="hidden"
                />
              </label>
              <p className="text-xs text-gray-500 mt-2 text-center max-w-[180px]">
                {enviandoFoto
                  ? 'Enviando foto...'
                  : fotoPreview || fotoUrlAtual
                    ? 'Clique na foto para trocar'
                    : '📸 Adicione sua foto de perfil'}
              </p>
            </div>

            <div className="space-y-4 max-w-md">
              {mensagemPerfil && (
                <div
                  className={`px-4 py-2 rounded-lg text-sm border-2 ${
                    mensagemPerfil.tipo === 'erro'
                      ? 'bg-red-100 border-red-300 text-red-800'
                      : 'bg-green-100 border-green-300 text-green-800'
                  }`}
                >
                  {mensagemPerfil.texto}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Nome</label>
                {editandoPerfil ? (
                  <input
                    value={nomeEdit}
                    onChange={(e) => setNomeEdit(e.target.value)}
                    className="w-full px-4 py-2 border-2 border-indigo-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                  />
                ) : (
                  <div className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg bg-gray-50">{usuario.nome}</div>
                )}
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Email</label>
                <div className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg bg-gray-50">{usuario.email}</div>
                <p className="text-xs text-gray-400 mt-1">O email de login não pode ser alterado por aqui.</p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">WhatsApp</label>
                <div className="w-full px-4 py-2 border-2 border-gray-200 rounded-lg bg-gray-50">{usuario.telefone || 'Não cadastrado'}</div>
                <p className="text-xs text-gray-400 mt-1">
                  Para alterar seu WhatsApp, fale com o suporte na aba "Falar com a Agência".
                </p>
              </div>

              {editandoPerfil ? (
                <div className="flex gap-2">
                  <button
                    onClick={handleSalvarPerfil}
                    disabled={salvandoPerfil}
                    className="flex-1 bg-indigo-600 text-white font-semibold py-2 rounded-lg hover:shadow-lg transition disabled:opacity-50"
                  >
                    {salvandoPerfil ? '⏳ Salvando...' : 'Salvar'}
                  </button>
                  <button
                    onClick={() => {
                      setEditandoPerfil(false)
                      setNomeEdit(usuario.nome || '')
                      setMensagemPerfil(null)
                    }}
                    disabled={salvandoPerfil}
                    className="flex-1 bg-gray-100 text-gray-700 font-semibold py-2 rounded-lg hover:bg-gray-200 transition"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setEditandoPerfil(true)}
                  className="mt-4 w-full bg-indigo-600 text-white font-semibold py-2 rounded-lg hover:shadow-lg transition"
                >
                  Editar Dados
                </button>
              )}
            </div>

            <div className="mt-10 max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-800">Senha</h3>
                {!mostrarFormSenha && (
                  <button
                    onClick={() => setMostrarFormSenha(true)}
                    className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition"
                  >
                    Alterar Senha
                  </button>
                )}
              </div>

              {mostrarFormSenha && (
                <form onSubmit={handleTrocarSenha} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Senha Atual</label>
                    <input
                      type="password"
                      value={senhaAtual}
                      onChange={(e) => setSenhaAtual(e.target.value)}
                      className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Nova Senha</label>
                    <input
                      type="password"
                      value={novaSenha}
                      onChange={(e) => setNovaSenha(e.target.value)}
                      className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                      minLength={6}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Confirmar Nova Senha</label>
                    <input
                      type="password"
                      value={confirmarSenha}
                      onChange={(e) => setConfirmarSenha(e.target.value)}
                      className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                      minLength={6}
                      required
                    />
                  </div>

                  {mensagemSenha && (
                    <div
                      className={`px-4 py-2 rounded-lg text-sm border-2 ${
                        mensagemSenha.tipo === 'erro'
                          ? 'bg-red-100 border-red-300 text-red-800'
                          : 'bg-green-100 border-green-300 text-green-800'
                      }`}
                    >
                      {mensagemSenha.texto}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={trocandoSenha}
                      className="flex-1 bg-indigo-600 text-white font-semibold py-2 rounded-lg hover:shadow-lg transition disabled:opacity-50"
                    >
                      {trocandoSenha ? '⏳ Alterando...' : 'Salvar Nova Senha'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMostrarFormSenha(false)
                        setSenhaAtual('')
                        setNovaSenha('')
                        setConfirmarSenha('')
                        setMensagemSenha(null)
                      }}
                      disabled={trocandoSenha}
                      className="flex-1 bg-gray-100 text-gray-700 font-semibold py-2 rounded-lg hover:bg-gray-200 transition"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )

      case 'suporte':
        return (
          <div className="bg-white rounded-lg p-8 shadow-sm border border-gray-100 text-center max-w-lg mx-auto">
            <div className="text-6xl mb-4">🎧</div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Precisa de Ajuda?</h2>
            <p className="text-gray-600 mb-8">
              Nossa equipe está pronta para te atender. Clique no botão abaixo para falar diretamente com o suporte financeiro via WhatsApp.
            </p>
            <button
              onClick={handleAbrirSuporte}
              className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition shadow-md"
            >
              <span className="text-xl">📱</span> Chamar no WhatsApp
            </button>
          </div>
        )

      case 'admin':
        return <AdminPage />

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 👉 HEADER AGORA RECEBE O CONTROLE DE NAVEGAÇÃO */}
      <Header
        usuario={usuario}
        onLogout={onLogout}
        paginaAtual={paginaAtual}
        onNavegar={setPaginaAtual}
      />

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Renderiza a aba correspondente */}
        {renderConteudo()}
      </div>
    </div>
  )
}
