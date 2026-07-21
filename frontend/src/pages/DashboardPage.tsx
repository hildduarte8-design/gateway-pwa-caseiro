import { useState, useEffect, useMemo } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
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

type FiltroFatura = 'TODAS' | 'PENDENTE' | 'PAGA' | 'ATRASADA' | 'CANCELADA'

// ============ PÁGINA: INÍCIO (DASHBOARD) ============
function PaginaInicio({
  usuario,
  saudacao,
  dataHoje,
  resumo,
  carregando,
  cobrancas,
  notificacoesAtivas,
  appInstalado,
  handleAtivarNotificacoes,
  handleDispararNotificacao,
  handleInstalarApp,
}: any) {
  return (
    <>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white transition-colors">
          {saudacao}, {usuario.nome?.split(' ')[0] || 'Cliente'}! 👋
        </h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm capitalize transition-colors">{dataHoje}</p>
      </div>

      {resumo.temAtrasada && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 border-2 border-red-300 dark:border-red-800 rounded-lg flex items-center gap-3 transition-colors">
          <span className="text-2xl">⚠️</span>
          <p className="text-sm text-red-800 dark:text-red-300 font-semibold transition-colors">
            Você tem cobranças atrasadas. Regularize para evitar interrupção do serviço.
          </p>
        </div>
      )}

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
            <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border-2 border-gray-100 dark:border-slate-800 shadow-sm transition-colors">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 transition-colors">Total em Aberto</p>
              <p className="text-2xl font-black text-gray-800 dark:text-white transition-colors">
                R$ {resumo.totalAberto.toFixed(2).replace('.', ',')}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border-2 border-gray-100 dark:border-slate-800 shadow-sm transition-colors">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 transition-colors">Faturas Pendentes</p>
              <p className="text-2xl font-black text-gray-800 dark:text-white transition-colors">{resumo.quantidadeAbertas}</p>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border-2 border-gray-100 dark:border-slate-800 shadow-sm transition-colors">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 transition-colors">Próximo Vencimento</p>
              <p className="text-2xl font-black text-gray-800 dark:text-white transition-colors">
                {resumo.proximoVencimento
                  ? resumo.proximoVencimento.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
                  : '—'}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border-2 border-gray-100 dark:border-slate-800 shadow-sm transition-colors">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 transition-colors">Faturas Pagas no Período</p>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden transition-colors">
                  <div
                    className="h-full bg-green-500 rounded-full transition-all"
                    style={{ width: `${resumo.percentualPago}%` }}
                  />
                </div>
                <span className="text-sm font-bold text-gray-700 dark:text-gray-300 transition-colors">{resumo.percentualPago}%</span>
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
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6 transition-colors">Cobranças Ativas</h2>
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
            {cobrancas.map((cobranca: Cobranca) => (
              <CobrancaCard 
                key={cobranca.id} 
                cobranca={cobranca}
                token={localStorage.getItem('token') || undefined}
              />
            ))}
          </div>
        )}
      </div>

      {(!notificacoesAtivas || !appInstalado) && (
        <div className="mt-12 p-6 bg-blue-50 dark:bg-indigo-900/30 border-2 border-blue-300 dark:border-indigo-800 rounded-lg transition-colors">
          <p className="text-sm text-blue-800 dark:text-indigo-200 transition-colors">
            <strong>💡 Dica:</strong>{' '}
            {!notificacoesAtivas && 'Ative as notificações para receber alertas quando suas cobranças vencerem. '}
            {!appInstalado && 'Instale o app para receber notificações mesmo com o navegador fechado.'}
          </p>
        </div>
      )}
    </>
  )
}

// ============ PÁGINA: FATURAS ============
function PaginaFaturas({
  carregando,
  faturasFiltradas,
  filtroFatura,
  setFiltroFatura,
  contagemPorStatus,
}: any) {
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
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-1 transition-colors">Minhas Faturas</h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm transition-colors">Histórico completo das suas cobranças, mais recentes primeiro.</p>
      </div>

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
                  : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300 hover:border-indigo-300 dark:hover:border-indigo-500'
              }`}
            >
              {f.label}
              <span className={`ml-2 ${ativo ? 'text-indigo-100' : 'text-gray-400 dark:text-slate-500'}`}>
                ({contagemPorStatus[f.chave]})
              </span>
            </button>
          )
        })}
      </div>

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
          {faturasFiltradas.map((cobranca: Cobranca) => (
            <CobrancaCard 
              key={cobranca.id} 
              cobranca={cobranca}
              token={localStorage.getItem('token') || undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ============ PÁGINA: PLANO ============
function PaginaPlano({ usuario }: { usuario: Usuario }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-8 shadow-sm border border-gray-100 dark:border-slate-800 transition-colors">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6 transition-colors">Meu Plano</h2>
      <div className="space-y-4">
        <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-100 dark:border-indigo-900 transition-colors">
          <p className="text-sm text-indigo-800 dark:text-indigo-300 mb-1 transition-colors">Serviço Contratado</p>
          <p className="font-bold text-indigo-900 dark:text-indigo-100 text-lg transition-colors">{usuario.servicoContratado || 'Nenhum plano definido'}</p>
        </div>
        <div className="p-4 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 transition-colors">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1 transition-colors">Dia do Vencimento</p>
          <p className="font-bold text-gray-800 dark:text-white text-lg transition-colors">Todo dia {usuario.diaVencimento || '--'}</p>
        </div>
      </div>
    </div>
  )
}

// ============ PÁGINA: PERFIL ============
function PaginaPerfil({
  usuario,
  fotoPreview,
  fotoUrlAtual,
  enviandoFoto,
  handleSelecionarFoto,
  editandoPerfil,
  setEditandoPerfil,
  nomeEdit,
  setNomeEdit,
  salvandoPerfil,
  mensagemPerfil,
  setMensagemPerfil,
  handleSalvarPerfil,
  mostrarFormSenha,
  setMostrarFormSenha,
  senhaAtual,
  setSenhaAtual,
  novaSenha,
  setNovaSenha,
  confirmarSenha,
  setConfirmarSenha,
  trocandoSenha,
  mensagemSenha,
  handleTrocarSenha,
}: any) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-8 shadow-sm border border-gray-100 dark:border-slate-800 transition-colors">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6 transition-colors">Meu Perfil</h2>

      <div className="flex flex-col items-center mb-8">
        <label htmlFor="upload-foto" className="relative cursor-pointer group">
          <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-indigo-100 dark:border-indigo-900 bg-indigo-600 flex items-center justify-center shadow-md transition-colors">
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
            <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-indigo-600 border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-md animate-pulse transition-colors">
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
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center max-w-[180px] transition-colors">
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
                ? 'bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
                : 'bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-800 text-green-800 dark:text-green-300'
            }`}
          >
            {mensagemPerfil.texto}
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 transition-colors">Nome</label>
          {editandoPerfil ? (
            <input
              value={nomeEdit}
              onChange={(e) => setNomeEdit(e.target.value)}
              className="w-full px-4 py-2 border-2 border-indigo-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-white rounded-lg focus:border-indigo-500 focus:outline-none transition-colors"
            />
          ) : (
            <div className="w-full px-4 py-2 border-2 border-gray-200 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800 text-gray-800 dark:text-white transition-colors">{usuario.nome}</div>
          )}
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 transition-colors">Email</label>
          <div className="w-full px-4 py-2 border-2 border-gray-200 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800 text-gray-800 dark:text-white transition-colors">{usuario.email}</div>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 transition-colors">O email de login não pode ser alterado por aqui.</p>
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 transition-colors">WhatsApp</label>
          <div className="w-full px-4 py-2 border-2 border-gray-200 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800 text-gray-800 dark:text-white transition-colors">{usuario.telefone || 'Não cadastrado'}</div>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1 transition-colors">
            Para alterar seu WhatsApp, fale com o suporte na aba "Falar com a Agência".
          </p>
        </div>

        {editandoPerfil ? (
          <div className="flex gap-2">
            <button
              onClick={handleSalvarPerfil}
              disabled={salvandoPerfil}
              className="flex-1 bg-indigo-600 text-white font-semibold py-2 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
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
              className="flex-1 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-semibold py-2 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-700 transition"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button
            onClick={() => setEditandoPerfil(true)}
            className="mt-4 w-full bg-indigo-600 text-white font-semibold py-2 rounded-lg hover:bg-indigo-700 transition shadow-sm"
          >
            Editar Dados
          </button>
        )}
      </div>

      <div className="mt-10 max-w-md border-t border-gray-100 dark:border-slate-800 pt-6 transition-colors">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-800 dark:text-white transition-colors">Senha</h3>
          {!mostrarFormSenha && (
            <button
              onClick={() => setMostrarFormSenha(true)}
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition"
            >
              Alterar Senha
            </button>
          )}
        </div>

        {mostrarFormSenha && (
          <form onSubmit={handleTrocarSenha} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 transition-colors">Senha Atual</label>
              <input
                type="password"
                value={senhaAtual}
                onChange={(e) => setSenhaAtual(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-white rounded-lg focus:border-indigo-500 focus:outline-none transition-colors"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 transition-colors">Nova Senha</label>
              <input
                type="password"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-white rounded-lg focus:border-indigo-500 focus:outline-none transition-colors"
                minLength={6}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1 transition-colors">Confirmar Nova Senha</label>
              <input
                type="password"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-800 dark:text-white rounded-lg focus:border-indigo-500 focus:outline-none transition-colors"
                minLength={6}
                required
              />
            </div>

            {mensagemSenha && (
              <div
                className={`px-4 py-2 rounded-lg text-sm border-2 ${
                  mensagemSenha.tipo === 'erro'
                    ? 'bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
                    : 'bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-800 text-green-800 dark:text-green-300'
                }`}
              >
                {mensagemSenha.texto}
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={trocandoSenha}
                className="flex-1 bg-indigo-600 text-white font-semibold py-2 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50"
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
                className="flex-1 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-semibold py-2 rounded-lg hover:bg-gray-200 dark:hover:bg-slate-700 transition"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

// ============ PÁGINA: SUPORTE ============
function PaginaSuporte({ handleAbrirSuporte }: { handleAbrirSuporte: () => void }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-8 shadow-sm border border-gray-100 dark:border-slate-800 text-center max-w-lg mx-auto transition-colors">
      <div className="text-6xl mb-4">🎧</div>
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4 transition-colors">Precisa de Ajuda?</h2>
      <p className="text-gray-600 dark:text-gray-400 mb-8 transition-colors">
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
}

// ============ COMPONENTE PRINCIPAL ============
export default function DashboardPage({ usuario, onLogout, onAtualizarUsuario }: DashboardPageProps) {
  const { mostrarToast } = useToast()
  const [cobrancas, setCobrancas] = useState<Cobranca[]>([])
  const [carregando, setCarregando] = useState(true)
  const [notificacoesAtivas, setNotificacoesAtivas] = useState(false)
  const [swRegistration, setSwRegistration] = useState<ServiceWorkerRegistration | null>(null)
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [appInstalado, setAppInstalado] = useState(false)

  const location = useLocation()
  const navigate = useNavigate()

  // Sincroniza a rota atual com a aba ativa do Header
  const paginaAtual = useMemo(() => {
    const path = location.pathname.split('/').pop() || 'inicio'
    if (path === 'inicio' || path === 'dashboard') return 'dashboard'
    return path
  }, [location.pathname])

  const setPaginaAtual = (pagina: string) => {
    const target = pagina === 'dashboard' ? 'inicio' : pagina
    navigate(`/cliente/${target}`)
  }

  // ============ LÓGICA DO PULL TO REFRESH ============
  const [pullStartPoint, setPullStartPoint] = useState(0)
  const [pullDistance, setPullDistance] = useState(0)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const onTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY <= 0) {
      setPullStartPoint(e.touches[0].clientY)
    } else {
      setPullStartPoint(0)
    }
  }

  const onTouchMove = (e: React.TouchEvent) => {
    if (!pullStartPoint) return
    const currentY = e.touches[0].clientY
    const diff = currentY - pullStartPoint
    
    if (diff > 0 && window.scrollY <= 0) {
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

  // ============ BUSCA DE COBRANÇAS ============
  const buscarCobrancas = async (isAtualizacaoSilenciosa = false) => {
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
  }

  useEffect(() => {
    buscarCobrancas()
  }, [usuario.id, usuario.clienteId])

  // ============ RESTANTE DOS ESTADOS ============
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [enviandoFoto, setEnviandoFoto] = useState(false)
  const [fotoUrlAtual, setFotoUrlAtual] = useState<string | undefined>(usuario.fotoUrl)

  const [mostrarFormSenha, setMostrarFormSenha] = useState(false)
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [trocandoSenha, setTrocandoSenha] = useState(false)
  const [mensagemSenha, setMensagemSenha] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)

  const [editandoPerfil, setEditandoPerfil] = useState(false)
  const [nomeEdit, setNomeEdit] = useState(usuario.nome || '')
  const [salvandoPerfil, setSalvandoPerfil] = useState(false)
  const [mensagemPerfil, setMensagemPerfil] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)

  const [filtroFatura, setFiltroFatura] = useState<FiltroFatura>('TODAS')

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

  const faturasFiltradas = useMemo(() => {
    const filtradas =
      filtroFatura === 'TODAS' ? cobrancas : cobrancas.filter((c) => c.status === filtroFatura)

    return [...filtradas].sort(
      (a, b) => new Date(b.vencimento).getTime() - new Date(a.vencimento).getTime()
    )
  }, [cobrancas, filtroFatura])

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
      `Olá! Sou ${usuario.nome} e preciso de ajuda com minha conta.`
    )
    window.open(`https://wa.me/${WHATSAPP_SUPORTE}?text=${mensagem}`, '_blank')
  }

  return (
    <div 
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
        style={{ transform: `translateY(${pullDistance > 0 ? pullDistance + 60 : -100}px)`, opacity: pullDistance > 0 ? 1 : 0 }}
      >
        <div className="bg-white dark:bg-slate-800 shadow-lg rounded-full p-2 border border-gray-100 dark:border-slate-700">
          <svg 
            className={`w-6 h-6 text-indigo-600 dark:text-indigo-400 ${isRefreshing ? 'animate-spin' : ''}`} 
            style={{ transform: `rotate(${pullDistance * 4}deg)` }}
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <Routes>
          <Route 
            path="/inicio" 
            element={
              <PaginaInicio 
                usuario={usuario}
                saudacao={saudacao}
                dataHoje={dataHoje}
                resumo={resumo}
                carregando={carregando}
                cobrancas={cobrancas}
                notificacoesAtivas={notificacoesAtivas}
                appInstalado={appInstalado}
                handleAtivarNotificacoes={handleAtivarNotificacoes}
                handleDispararNotificacao={handleDispararNotificacao}
                handleInstalarApp={handleInstalarApp}
              />
            } 
          />
          <Route 
            path="/faturas" 
            element={
              <PaginaFaturas 
                carregando={carregando}
                faturasFiltradas={faturasFiltradas}
                filtroFatura={filtroFatura}
                setFiltroFatura={setFiltroFatura}
                contagemPorStatus={contagemPorStatus}
              />
            } 
          />
          <Route 
            path="/plano" 
            element={<PaginaPlano usuario={usuario} />} 
          />
          <Route 
            path="/perfil" 
            element={
              <PaginaPerfil 
                usuario={usuario}
                fotoPreview={fotoPreview}
                fotoUrlAtual={fotoUrlAtual}
                enviandoFoto={enviandoFoto}
                handleSelecionarFoto={handleSelecionarFoto}
                editandoPerfil={editandoPerfil}
                setEditandoPerfil={setEditandoPerfil}
                nomeEdit={nomeEdit}
                setNomeEdit={setNomeEdit}
                salvandoPerfil={salvandoPerfil}
                mensagemPerfil={mensagemPerfil}
                setMensagemPerfil={setMensagemPerfil}
                handleSalvarPerfil={handleSalvarPerfil}
                mostrarFormSenha={mostrarFormSenha}
                setMostrarFormSenha={setMostrarFormSenha}
                senhaAtual={senhaAtual}
                setSenhaAtual={setSenhaAtual}
                novaSenha={novaSenha}
                setNovaSenha={setNovaSenha}
                confirmarSenha={confirmarSenha}
                setConfirmarSenha={setConfirmarSenha}
                trocandoSenha={trocandoSenha}
                mensagemSenha={mensagemSenha}
                handleTrocarSenha={handleTrocarSenha}
              />
            } 
          />
          <Route 
            path="/suporte" 
            element={<PaginaSuporte handleAbrirSuporte={handleAbrirSuporte} />} 
          />
          <Route 
            path="/admin" 
            element={<AdminPage />} 
          />
          <Route path="/" element={<Navigate to="/cliente/inicio" replace />} />
          <Route path="*" element={<Navigate to="/cliente/inicio" replace />} />
        </Routes>
      </div>
    </div>
  )
}
