import React, { useState, useEffect } from 'react'
import {
  ArrowLeft,
  ShieldCheck,
  Mail,
  Phone,
  CheckCircle2,
  XCircle,
  Calendar,
  Package,
  CircleDollarSign,
  ClipboardList,
  Eye,
  Lock,
  FileText,
  Loader2,
  Clock,
  StickyNote,
} from 'lucide-react'

interface Cliente {
  id: number
  nome: string
  email: string | null
  telefone: string
  cpfCnpj?: string | null
  cpf_cnpj?: string | null
  diaVencimento?: number | null
  dia_vencimento?: number | null
  servicoContratado?: string | null
  servico_contratado?: string | null
  valorMensalidade?: number | string | null
  valor_mensalidade?: number | string | null
  criado_em?: string
  deletado_em?: string | null
  asaasCustomerId?: string | null
}

interface PerfilClienteProps {
  cliente: Cliente
  onVoltar: () => void
  token: string
  BACKEND_URL: string
}

// Máscara de segurança para CPF / CNPJ
const mascararCPFouCNPJ = (valor: string): string => {
  if (!valor) return ''
  const limpo = valor.replace(/\D/g, '')

  if (limpo.length === 11) {
    return `***.${limpo.substring(3, 6)}.${limpo.substring(6, 9)}-**`
  }

  if (limpo.length === 14) {
    return `**.***.${limpo.substring(5, 8)}/${limpo.substring(8, 12)}-**`
  }

  return '***.***.***-**'
}

export const PerfilCliente: React.FC<PerfilClienteProps> = ({
  cliente,
  onVoltar,
  token,
  BACKEND_URL,
}) => {
  const [faturas, setFaturas] = useState<any[]>([])
  const [carregandoFaturas, setCarregandoFaturas] = useState(true)
  const [revelarCPF, setRevelarCPF] = useState(false)
  const [timeoutRevelarCPF, setTimeoutRevelarCPF] = useState<number | null>(null)

  useEffect(() => {
    const buscarFaturasAsaas = async () => {
      if (!cliente.asaasCustomerId) {
        setCarregandoFaturas(false)
        return
      }
      try {
        const res = await fetch(`${BACKEND_URL}/api/admin/clientes/${cliente.id}/faturas`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.ok) {
          const data = await res.json()
          setFaturas(data.data || [])
        }
      } catch (err) {
        console.error('Erro ao buscar faturas:', err)
      } finally {
        setCarregandoFaturas(false)
      }
    }
    buscarFaturasAsaas()
  }, [cliente.id, cliente.asaasCustomerId, token, BACKEND_URL])

  useEffect(() => {
    return () => {
      if (timeoutRevelarCPF) {
        clearTimeout(timeoutRevelarCPF)
      }
    }
  }, [timeoutRevelarCPF])

  const revelarDadosSensiveis = async () => {
    const confirmado = window.confirm(
      'Mostrar CPF/CNPJ completo?\n\nEsta ação será registrada em auditoria. O dado será ocultado automaticamente em 30 segundos.'
    )

    if (!confirmado) return

    try {
      await fetch(`${BACKEND_URL}/api/admin/clientes/${cliente.id}/registrar-visualizacao-cpf`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }).catch(() => {
        console.error('Aviso: Não foi possível registrar em auditoria')
      })
    } catch (err) {
      console.error('Erro ao registrar auditoria:', err)
    }

    setRevelarCPF(true)

    if (timeoutRevelarCPF) {
      clearTimeout(timeoutRevelarCPF)
    }
    const novoTimeout = window.setTimeout(() => {
      setRevelarCPF(false)
    }, 30000)
    setTimeoutRevelarCPF(novoTimeout)
  }

  const ocultarManualmente = () => {
    setRevelarCPF(false)
    if (timeoutRevelarCPF) clearTimeout(timeoutRevelarCPF)
  }

  const dataEntrada = cliente.criado_em ? new Date(cliente.criado_em).toLocaleDateString('pt-BR') : '—'
  const servicoNome = cliente.servicoContratado || cliente.servico_contratado || 'Personalizado'
  const vencimento = cliente.diaVencimento || cliente.dia_vencimento || '—'
  const valor = Number(cliente.valorMensalidade || cliente.valor_mensalidade || 0)
  const estaAtivo = !cliente.deletado_em
  const cpfCnpjValor = cliente.cpfCnpj || cliente.cpf_cnpj

  const faturasPagas = faturas.filter((f) => f.status === 'RECEIVED' || f.status === 'CONFIRMED')
  const totalPagoLTV = faturasPagas.reduce((acc, f) => acc + (f.value || valor), 0)

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Barra de Ações Superior / Voltar */}
      <div className="flex items-center justify-between bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-4 rounded-2xl border border-gray-200/60 dark:border-slate-800/80 shadow-xs">
        <button
          type="button"
          onClick={onVoltar}
          className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-extrabold text-xs sm:text-sm hover:underline cursor-pointer transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg px-1"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>Voltar para a lista de clientes</span>
        </button>
        <span className="text-xs font-extrabold px-3 py-1 bg-indigo-50/80 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60 rounded-full flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span>Painel de Gestão do Cliente</span>
        </span>
      </div>

      {/* 2. Banner de Destaque do Cliente */}
      <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-6 shadow-xs border border-indigo-900/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">{cliente.nome}</h2>
          <p className="text-indigo-200/90 font-medium mt-1 text-xs sm:text-sm flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 shrink-0 text-indigo-300" />
              <span>{cliente.email || 'Sem e-mail cadastrado'}</span>
            </span>
            <span className="hidden sm:inline">•</span>
            <span className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 shrink-0 text-indigo-300" />
              <span>{cliente.telefone || 'Não informado'}</span>
            </span>
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {estaAtivo ? (
            <span className="bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-3.5 py-1.5 rounded-xl font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Cliente Ativo</span>
            </span>
          ) : (
            <span className="bg-rose-500/20 border border-rose-400/30 text-rose-300 px-3.5 py-1.5 rounded-xl font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-xs">
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>Cliente Inativo</span>
            </span>
          )}
        </div>
      </div>

      {/* 3. Grid de KPIs / Métricas Rápidas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-5 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 transition-all hover:border-indigo-500/30">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Cliente Desde</span>
          </p>
          <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
            {dataEntrada}
          </p>
        </div>

        <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-5 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 transition-all hover:border-indigo-500/30">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Serviço Ativo</span>
          </p>
          <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight truncate">
            {servicoNome}
          </p>
          <p className="text-xs text-indigo-600 dark:text-indigo-400 font-extrabold mt-1">
            R$ {valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / mês
          </p>
        </div>

        <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-5 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 transition-all hover:border-emerald-500/30">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Faturas Pagas</span>
          </p>
          <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
            {faturasPagas.length} mensalidade(s)
          </p>
        </div>

        <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-5 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 transition-all hover:border-indigo-500/30">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1.5">
            <CircleDollarSign className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>LTV (Total Gerado)</span>
          </p>
          <p className="text-xl sm:text-2xl font-black text-indigo-600 dark:text-indigo-400 tracking-tight">
            R$ {totalPagoLTV.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      {/* 4. Detalhes Cadastrais e Histórico de Faturas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Dados Cadastrais */}
        <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-6 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 space-y-5 lg:col-span-1">
          <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white border-b border-gray-100 dark:border-slate-800/80 pb-3 tracking-tight flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Dados Cadastrais</span>
          </h3>

          <div className="space-y-4 text-xs sm:text-sm">
            {/* CPF/CNPJ com revelador e auditoria */}
            <div>
              <span className="block text-gray-400 dark:text-gray-500 text-[11px] font-extrabold uppercase tracking-wider mb-1">
                CPF / CNPJ
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-bold text-gray-800 dark:text-gray-200 text-sm sm:text-base">
                  {revelarCPF
                    ? cpfCnpjValor || 'Não informado'
                    : cpfCnpjValor
                    ? mascararCPFouCNPJ(cpfCnpjValor)
                    : 'Não informado'}
                </span>

                {cpfCnpjValor && (
                  <button
                    type="button"
                    onClick={revelarCPF ? ocultarManualmente : revelarDadosSensiveis}
                    className={`text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 font-extrabold transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      revelarCPF
                        ? 'bg-amber-100/80 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/60'
                        : 'bg-indigo-50/80 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60'
                    }`}
                  >
                    {revelarCPF ? (
                      <>
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>Ocultar (auto 30s)</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                        <span>Revelar</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            <div>
              <span className="block text-gray-400 dark:text-gray-500 text-[11px] font-extrabold uppercase tracking-wider mb-0.5">
                Dia de Vencimento
              </span>
              <span className="font-bold text-gray-800 dark:text-gray-200">
                Todo dia {vencimento}
              </span>
            </div>

            <div>
              <span className="block text-gray-400 dark:text-gray-500 text-[11px] font-extrabold uppercase tracking-wider mb-0.5">
                ID Asaas Customer
              </span>
              <span className="font-mono text-xs text-gray-500 dark:text-gray-400 truncate block">
                {cliente.asaasCustomerId || 'Não integrado'}
              </span>
            </div>
          </div>
        </div>

        {/* Histórico de Faturas Asaas */}
        <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 overflow-hidden lg:col-span-2 flex flex-col">
          <div className="p-5 border-b border-gray-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40 flex justify-between items-center">
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>Histórico de Faturas (Asaas)</span>
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-0.5">
                Acompanhe os pagamentos e status das cobranças geradas.
              </p>
            </div>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-center items-center">
            {carregandoFaturas ? (
              <p className="text-xs sm:text-sm font-bold text-gray-500 dark:text-gray-400 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-500 shrink-0" />
                <span>Consultando Asaas...</span>
              </p>
            ) : faturas.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-gray-500 dark:text-gray-400 italic text-xs sm:text-sm font-medium mb-1">
                  Nenhuma fatura encontrada para este cliente no momento.
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">
                  As cobranças recorrentes geradas no Asaas aparecerão listadas aqui.
                </p>
              </div>
            ) : (
              <div className="w-full space-y-2">
                {faturas.map((fatura, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center text-xs sm:text-sm p-3.5 bg-gray-50/60 dark:bg-slate-900/60 rounded-xl border border-gray-200/80 dark:border-slate-800"
                  >
                    <span className="font-bold text-gray-800 dark:text-gray-200">
                      {fatura.description || 'Cobrança'}
                    </span>
                    <span className="font-extrabold text-gray-900 dark:text-white">
                      R$ {Number(fatura.value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase border ${
                        fatura.status === 'RECEIVED' || fatura.status === 'CONFIRMED'
                          ? 'bg-emerald-100/80 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60'
                          : 'bg-amber-100/80 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60'
                      }`}
                    >
                      {fatura.status === 'RECEIVED' || fatura.status === 'CONFIRMED' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <span>Pago</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3 shrink-0 text-amber-600 dark:text-amber-400" />
                          <span>Pendente</span>
                        </>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. Seção de Anotações Internas */}
      <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-6 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80">
        <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white mb-1 tracking-tight flex items-center gap-2">
          <StickyNote className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span>Anotações e Histórico Interno</span>
        </h3>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium italic">
          Espaço reservado para futuras anotações sobre o cliente (ex: recados, combinações de pagamento, etc).
        </p>
      </div>
    </div>
  )
}
