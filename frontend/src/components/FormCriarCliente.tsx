import { useState, useEffect, useRef } from 'react'
import type { FormEvent } from 'react'
import { UserPlus, Plus, Loader2 } from 'lucide-react'
import {
  formatarCPFouCNPJ,
  formatarValor,
  formatarTelefone,
  limparFormato,
  converterValorParaBackend,
} from '../utils/formatters'
import { useToast } from '../contexts/ToastContext'

interface Servico {
  id: number
  nome: string
  preco: string | number
}

interface FormCriarClienteProps {
  token: string
  servicos: Servico[]
  onCancelar: () => void
  onSucesso: (dadosAsaas: any, cliente: any) => void
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

function traduzirErro(mensagemOriginal: string): string {
  const msg = mensagemOriginal.toLowerCase()
  if (msg.includes('duplicate key') && msg.includes('email')) {
    return 'Já existe uma conta cadastrada com este E-mail.'
  }
  if (msg.includes('duplicate key') && (msg.includes('cpf') || msg.includes('cnpj'))) {
    return 'Já existe uma conta cadastrada com este CPF/CNPJ.'
  }
  if (msg.includes('cpf deve ter 11 dígitos') || msg.includes('cnpj 14 dígitos')) {
    return 'O CPF informado deve ter exatos 11 dígitos numéricos, ou o CNPJ 14.'
  }
  return mensagemOriginal
}

export default function FormCriarCliente({ token, servicos, onCancelar, onSucesso }: FormCriarClienteProps) {
  const { mostrarToast } = useToast()
  const formRef = useRef<HTMLFormElement>(null)

  const [criandoConta, setCriandoConta] = useState(false)
  const [novaContaForm, setNovaContaForm] = useState({
    nome: '',
    telefone: '',
    servicoId: '',
    diaVencimento: '',
    email: '',
    cpfCnpj: '',
    valorMensalidade: '',
  })

  // Assim que o formulário é exibido na tela, ele rola suavemente até ele
  useEffect(() => {
    if (!formRef.current) return
    const doScroll = () => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    doScroll()
    const timeout = setTimeout(doScroll, 300)
    return () => clearTimeout(timeout)
  }, [])

  const handleServicoChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const servicoIdStr = e.target.value
    if (!servicoIdStr) {
      setNovaContaForm({ ...novaContaForm, servicoId: '', valorMensalidade: '' })
      return
    }
    const servicoEscolhido = servicos.find((s) => s.id === Number(servicoIdStr))
    setNovaContaForm({
      ...novaContaForm,
      servicoId: servicoIdStr,
      valorMensalidade: servicoEscolhido ? formatarValor(servicoEscolhido.preco.toString()) : '',
    })
  }

  const handleCriarConta = async (e: FormEvent) => {
    e.preventDefault()

    const documentoLimpo = limparFormato(novaContaForm.cpfCnpj)
    if (documentoLimpo && documentoLimpo.length !== 11 && documentoLimpo.length !== 14) {
      mostrarToast('O CPF deve ter 11 dígitos, ou o CNPJ 14 dígitos.', 'erro')
      return
    }

    setCriandoConta(true)
    try {
      const payload = {
        ...novaContaForm,
        cpfCnpj: novaContaForm.cpfCnpj ? limparFormato(novaContaForm.cpfCnpj) : '',
        telefone: novaContaForm.telefone ? limparFormato(novaContaForm.telefone) : '',
        valorMensalidade: novaContaForm.valorMensalidade
          ? converterValorParaBackend(String(novaContaForm.valorMensalidade))
          : '',
        diaVencimento: novaContaForm.diaVencimento ? Number(novaContaForm.diaVencimento) : undefined,
        servico_id: novaContaForm.servicoId ? Number(novaContaForm.servicoId) : null,
        servicoContratado: novaContaForm.servicoId
          ? servicos.find((s) => s.id === Number(novaContaForm.servicoId))?.nome
          : null,
      }

      const response = await fetch(`${BACKEND_URL}/api/admin/clientes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        const errorText =
          data?.message || data?.errors?.fieldErrors?.cpfCnpj?.[0] || 'Erro desconhecido no servidor'
        throw new Error(errorText)
      }

      // Devolve para o TabClientes lidar com os modais e analytics
      onSucesso(data, novaContaForm)
    } catch (err: any) {
      mostrarToast(traduzirErro(err.message || 'Erro ao criar conta.'), 'erro')
    } finally {
      setCriandoConta(false)
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleCriarConta}
      className="mb-6 p-5 sm:p-6 bg-white/90 dark:bg-[#0b0f19]/90 backdrop-blur-md border border-indigo-200/80 dark:border-indigo-900/50 rounded-2xl shadow-xs space-y-5 transition-all"
      style={{ scrollMarginTop: '120px' }}
    >
      {/* Cabeçalho do Formulário */}
      <div className="border-b border-gray-100 dark:border-slate-800/80 pb-3">
        <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <span>Cadastrar Novo Cliente</span>
        </h3>
        <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-0.5">
          Preencha os dados abaixo para gerar o perfil e sincronizar com o gateway Asaas.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        <div>
          <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
            Nome Completo
          </label>
          <input
            type="text"
            required
            value={novaContaForm.nome}
            onChange={(e) => setNovaContaForm({ ...novaContaForm, nome: e.target.value })}
            placeholder="Ex: Hild Duarte"
            className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
          />
        </div>

        <div>
          <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
            Telefone
          </label>
          <input
            type="text"
            inputMode="tel"
            value={novaContaForm.telefone}
            onChange={(e) => setNovaContaForm({ ...novaContaForm, telefone: formatarTelefone(e.target.value) })}
            placeholder="(33) 99999-9999"
            className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
          />
        </div>

        <div>
          <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
            CPF / CNPJ
          </label>
          <input
            type="text"
            inputMode="numeric"
            value={novaContaForm.cpfCnpj}
            onChange={(e) => setNovaContaForm({ ...novaContaForm, cpfCnpj: formatarCPFouCNPJ(e.target.value) })}
            placeholder="000.000.000-00"
            className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
          />
        </div>

        <div>
          <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
            Serviço Oferecido
          </label>
          <select
            value={novaContaForm.servicoId}
            onChange={handleServicoChange}
            className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all cursor-pointer"
          >
            <option value="" className="text-gray-500 dark:text-gray-400 font-medium">
              Selecione um serviço...
            </option>
            {servicos.map((servico) => (
              <option key={servico.id} value={servico.id} className="text-gray-900 dark:text-white font-bold">
                {servico.nome} - R$ {servico.preco}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
            Valor Mensalidade (R$)
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={novaContaForm.valorMensalidade}
            onChange={(e) => setNovaContaForm({ ...novaContaForm, valorMensalidade: formatarValor(e.target.value) })}
            disabled={!!novaContaForm.servicoId}
            placeholder="0,00"
            className={`w-full px-3.5 py-2.5 border rounded-xl text-xs sm:text-sm font-bold text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all ${
              novaContaForm.servicoId
                ? 'bg-gray-100/80 dark:bg-slate-900/40 border-gray-200/50 dark:border-slate-800/50 opacity-70 cursor-not-allowed'
                : 'bg-gray-50/60 dark:bg-slate-900/60 border-gray-200/80 dark:border-slate-800'
            }`}
          />
        </div>

        <div>
          <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
            Dia de Vencimento
          </label>
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max="28"
            value={novaContaForm.diaVencimento}
            onChange={(e) => setNovaContaForm({ ...novaContaForm, diaVencimento: e.target.value })}
            placeholder="Ex: 5"
            className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
            E-mail de Acesso
          </label>
          <input
            type="email"
            required
            value={novaContaForm.email}
            onChange={(e) => setNovaContaForm({ ...novaContaForm, email: e.target.value })}
            placeholder="email@exemplo.com"
            className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
          />
        </div>
      </div>

      {/* Ações do Formulário */}
      <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-3 border-t border-gray-100 dark:border-slate-800/80">
        <button
          type="button"
          onClick={onCancelar}
          className="w-full sm:w-auto px-5 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
        >
          Cancelar
        </button>

        <button
          type="submit"
          disabled={criandoConta}
          className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 shadow-sm shadow-indigo-600/30 disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 flex items-center justify-center gap-2"
        >
          {criandoConta ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Criando...</span>
            </>
          ) : (
            <>
              <Plus className="w-4 h-4 shrink-0" />
              <span>Criar Conta</span>
            </>
          )}
        </button>
      </div>
    </form>
  )
}
