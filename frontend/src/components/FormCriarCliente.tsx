import { useState, useEffect, useRef } from 'react'
import type { FormEvent } from 'react'
import { formatarCPFouCNPJ, formatarValor, formatarTelefone, limparFormato, converterValorParaBackend } from '../utils/formatters'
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
    nome: '', telefone: '', servicoId: '', diaVencimento: '', email: '',
    cpfCnpj: '', valorMensalidade: '',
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
    const servicoEscolhido = servicos.find(s => s.id === Number(servicoIdStr))
    setNovaContaForm({ 
      ...novaContaForm, 
      servicoId: servicoIdStr,
      valorMensalidade: servicoEscolhido ? formatarValor(servicoEscolhido.preco.toString()) : ''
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
          ? servicos.find(s => s.id === Number(novaContaForm.servicoId))?.nome 
          : null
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
         const errorText = data?.message || data?.errors?.fieldErrors?.cpfCnpj?.[0] || 'Erro desconhecido no servidor'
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
    <form ref={formRef} onSubmit={handleCriarConta} className="mb-6 p-4 bg-indigo-50 dark:bg-indigo-900/20 border-2 border-indigo-200 dark:border-indigo-800/50 rounded-lg space-y-3" style={{ scrollMarginTop: '120px' }}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1 text-sm">Nome</label>
          <input required value={novaContaForm.nome} onChange={(e) => setNovaContaForm({ ...novaContaForm, nome: e.target.value })} className="w-full px-3 py-2 border-2 border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:border-indigo-500 outline-none transition-colors" />
        </div>
        <div>
          <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1 text-sm">Telefone</label>
          <input inputMode="tel" value={novaContaForm.telefone} onChange={(e) => setNovaContaForm({ ...novaContaForm, telefone: formatarTelefone(e.target.value) })} placeholder="(11) 99999-9999" className="w-full px-3 py-2 border-2 border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:border-indigo-500 outline-none transition-colors" />
        </div>
        <div>
          <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1 text-sm">CPF/CNPJ</label>
          <input inputMode="numeric" value={novaContaForm.cpfCnpj} onChange={(e) => setNovaContaForm({ ...novaContaForm, cpfCnpj: formatarCPFouCNPJ(e.target.value) })} placeholder="000.000.000-00" className="w-full px-3 py-2 border-2 border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:border-indigo-500 outline-none transition-colors" />
        </div>
        <div>
          <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1 text-sm">Serviço Oferecido</label>
          <select value={novaContaForm.servicoId} onChange={handleServicoChange} className="w-full px-3 py-2 border-2 border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:border-indigo-500 outline-none transition-colors">
            <option value="" className="text-gray-500 dark:text-gray-400">Selecione um serviço...</option>
            {servicos.map(servico => (
              <option key={servico.id} value={servico.id} className="text-gray-900 dark:text-white">{servico.nome} - R$ {servico.preco}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1 text-sm">Valor Mensalidade (R$)</label>
          <input inputMode="decimal" value={novaContaForm.valorMensalidade} onChange={(e) => setNovaContaForm({ ...novaContaForm, valorMensalidade: formatarValor(e.target.value) })} disabled={!!novaContaForm.servicoId} className={`w-full px-3 py-2 border-2 border-gray-200 dark:border-slate-700 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:border-indigo-500 outline-none transition-colors ${novaContaForm.servicoId ? 'bg-gray-100 dark:bg-slate-700/50 opacity-80 cursor-not-allowed' : 'bg-white dark:bg-slate-800'}`} />
        </div>
        <div>
          <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1 text-sm">Dia de Vencimento</label>
          <input inputMode="numeric" min="1" max="28" value={novaContaForm.diaVencimento} onChange={(e) => setNovaContaForm({ ...novaContaForm, diaVencimento: e.target.value })} placeholder="Ex: 5" className="w-full px-3 py-2 border-2 border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:border-indigo-500 outline-none transition-colors" />
        </div>
        <div>
          <label className="block font-semibold text-gray-700 dark:text-gray-300 mb-1 text-sm">Email</label>
          <input type="email" required value={novaContaForm.email} onChange={(e) => setNovaContaForm({ ...novaContaForm, email: e.target.value })} placeholder="email@exemplo.com" className="w-full px-3 py-2 border-2 border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:border-indigo-500 outline-none transition-colors" />
        </div>
      </div>
      <div className="flex gap-3 mt-4">
        <button type="submit" disabled={criandoConta} className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-2 rounded-lg flex-1 transition-colors disabled:opacity-70">
          {criandoConta ? 'Criando...' : '➕ Criar Conta'}
        </button>
        <button type="button" onClick={onCancelar} className="bg-gray-300 hover:bg-gray-400 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-800 dark:text-white font-semibold px-6 py-2 rounded-lg transition-colors">
          Cancelar
        </button>
      </div>
    </form>
  )
}
