import { useState, useEffect, useRef } from 'react'
import { THEME } from '../config/theme'
import { Usuario } from '../types/cobranca'
import { GatewayStatus } from './GatewayStatus'
import { Tooltip } from './Tooltip'

interface NotificationItem {
  id: string
  titulo: string
  descricao: string
  tipo?: 'update' | 'info'
  acaoTexto?: string
  onAcao?: () => void
}

interface HeaderProps {
  usuario?: Usuario
  onLogout?: () => void
  paginaAtual?: string
  onNavegar?: (pagina: string) => void
  token?: string
  BACKEND_URL?: string
}

export default function Header({ token = '', BACKEND_URL = '' }: HeaderProps) {
  const [notificacoes, setNotificacoes] = useState<NotificationItem[]>([])
  const [menuAberto, setMenuAberto] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const removerNotificacao = (id: string) => {
    setNotificacoes((prev) => prev.filter((n) => n.id !== id))
  }

  // Escuta o evento de atualizações do PWA
  useEffect(() => {
    const handleAtualizacao = () => {
      const novaNotificacao: NotificationItem = {
        id: 'pwa-update',
        titulo: '🚀 Nova Atualização Disponível',
        descricao: 'Uma versão mais recente do sistema foi baixada e está pronta para uso.',
        tipo: 'update',
        acaoTexto: 'Atualizar Agora',
        onAcao: () => {
          // 1. Remove da tela e avisa a sessão que estamos atualizando
          removerNotificacao('pwa-update')
          sessionStorage.setItem('atualizando-pwa', 'true')

          if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistration().then((reg) => {
              if (reg && reg.waiting) {
                let refreshing = false

                // Quando o novo Service Worker assumir, recarregamos com segurança
                navigator.serviceWorker.addEventListener('controllerchange', () => {
                  if (!refreshing) {
                    refreshing = true
                    window.location.reload()
                  }
                })

                // Tenta acordar o Service Worker (Funciona perfeitamente nas versões novas)
                reg.waiting.postMessage({ type: 'SKIP_WAITING' })

                // 👑 O Pulo do Gato: Se ele for surdo e não responder em 1 segundo, nós o derrubamos.
                setTimeout(() => {
                  if (!refreshing) {
                    console.warn('Service Worker antigo não respondeu. Forçando atualização...')
                    reg.unregister().then(() => {
                      window.location.reload()
                    })
                  }
                }, 1000)

              } else {
                window.location.reload()
              }
            }).catch(() => {
              window.location.reload()
            })
          } else {
            window.location.reload()
          }
        }
      }

      setNotificacoes((prev) => {
        if (prev.some((n) => n.id === 'pwa-update')) return prev
        return [novaNotificacao, ...prev]
      })
    }

    window.addEventListener('sw-atualizacao-disponivel', handleAtualizacao)
    return () => window.removeEventListener('sw-atualizacao-disponivel', handleAtualizacao)
  }, [])

  // Fecha o menu de notificações ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuAberto(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header className="fixed top-0 left-0 right-0 z-40 w-full h-16 bg-white/70 dark:bg-[#0b0f19]/70 backdrop-blur-md border-b border-gray-200/60 dark:border-slate-800/80 transition-all">
      <div className="flex items-center justify-between w-full h-full pl-14 pr-4 md:px-6 gap-2">
        
        {/* Lado Esquerdo: Marca Fixa */}
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="flex flex-col min-w-0">
            <h1 className="text-base md:text-lg font-extrabold text-gray-900 dark:text-white leading-tight truncate">
              👑 {THEME.appName}
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-[9px] md:text-[10px] font-bold tracking-wider uppercase hidden sm:block truncate">
              Sistema de Cobranças
            </p>
          </div>
        </div>

        {/* Lado Direito: Status e Central de Notificações */}
        <div className="flex items-center gap-1 md:gap-3 shrink-0 text-gray-900 dark:text-white">
          <GatewayStatus token={token} BACKEND_URL={BACKEND_URL} />

          {/* Container Relativo do Dropdown */}
          <div className="relative" ref={menuRef}>
            <Tooltip content="Notificações" side="left">
              <button
                type="button"
                onClick={() => setMenuAberto(!menuAberto)}
                className="relative p-2 rounded-lg hover:bg-gray-100/60 dark:hover:bg-slate-800/60 text-gray-700 dark:text-gray-200 transition-all flex items-center justify-center cursor-pointer active:scale-95"
              >
                <span className="text-xl">🔔</span>
                {notificacoes.length > 0 && (
                  <span className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow-sm animate-pulse">
                    {notificacoes.length}
                  </span>
                )}
              </button>
            </Tooltip>

            {/* Menu Dropdown Alinhado à Direita com Animação */}
            {menuAberto && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden transition-all text-right origin-top-right animate-dropdown-descendo">
                <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
                  {notificacoes.length > 0 && (
                    <span className="text-[10px] bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-bold px-2 py-0.5 rounded-full">
                      {notificacoes.length} nova(s)
                    </span>
                  )}
                  <h3 className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2 text-right justify-end ml-auto">
                    🔔 Notificações
                  </h3>
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800/60 custom-scrollbar">
                  {notificacoes.length === 0 ? (
                    <div className="p-6 text-right text-gray-400 dark:text-gray-500 text-xs">
                      Nenhuma notificação por enquanto.
                    </div>
                  ) : (
                    notificacoes.map((item) => (
                      <div
                        key={item.id}
                        className={`p-4 transition-colors text-right ${
                          item.tipo === 'update'
                            ? 'bg-indigo-50/50 dark:bg-indigo-950/20'
                            : 'hover:bg-gray-50 dark:hover:bg-slate-800/40'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <button
                            onClick={() => removerNotificacao(item.id)}
                            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xs cursor-pointer"
                            title="Fechar"
                          >
                            ✕
                          </button>
                          <h4 className="text-xs font-bold text-gray-900 dark:text-white text-right">
                            {item.titulo}
                          </h4>
                        </div>
                        <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed text-right">
                          {item.descricao}
                        </p>

                        {item.acaoTexto && (
                          <button
                            onClick={item.onAcao}
                            className="mt-3 w-full py-2 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-sm shadow-indigo-600/30 transition-all cursor-pointer flex items-center justify-center gap-2"
                          >
                            {item.acaoTexto} 🔄
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </header>
  )
}
