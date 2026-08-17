import React, { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { formatarValor } from '../utils/formatters'

interface FormServicoProps {
  nomeInicial?: string
  precoInicial?: string
  descricaoInicial?: string
  salvando: boolean
  onSubmit: (nome: string, preco: string, descricao: string) => void
  onCancelar: () => void
  modoInline?: boolean
}

export const FormServico: React.FC<FormServicoProps> = ({
  nomeInicial = '',
  precoInicial = '',
  descricaoInicial = '',
  salvando,
  onSubmit,
  onCancelar,
  modoInline = false,
}) => {
  const [nome, setNome] = useState(nomeInicial)
  const [preco, setPreco] = useState(precoInicial)
  const [descricao, setDescricao] = useState(descricaoInicial)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(nome, preco, descricao)
  }

  if (modoInline) {
    return (
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div className="flex flex-col xl:flex-row gap-3">
          <input
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Nome do Serviço"
            className="flex-1 px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs dark:bg-slate-900 dark:text-white font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          />
          <input
            required
            inputMode="numeric"
            value={preco}
            onChange={(e) => setPreco(formatarValor(e.target.value))}
            placeholder="R$ 0,00"
            className="w-full xl:w-40 px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs dark:bg-slate-900 dark:text-white font-extrabold text-amber-600 dark:text-amber-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          />
          <input
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Descrição (Opcional)"
            className="flex-1 px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs dark:bg-slate-900 dark:text-white font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          />

          <div className="flex gap-2 shrink-0">
            <button
              type="submit"
              disabled={salvando}
              className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs active:scale-95 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              {salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : 'Salvar'}
            </button>
            <button
              type="button"
              onClick={onCancelar}
              className="bg-gray-200 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-slate-700 text-xs font-bold px-4 py-2 rounded-xl transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Cancelar
            </button>
          </div>
        </div>
      </form>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
            Nome do Plano
          </label>
          <input
            type="text"
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex: Internet 500MB"
            className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
            Valor Mensal (Mínimo R$ 15,00)
          </label>
          <input
            type="text"
            inputMode="numeric"
            required
            value={preco}
            onChange={(e) => setPreco(formatarValor(e.target.value))}
            placeholder="R$ 0,00"
            className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-extrabold focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-indigo-600 dark:text-indigo-400"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
          Descrição Comercial (Opcional)
        </label>
        <textarea
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Detalhes do que está incluso neste pacote..."
          className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
          rows={2}
        />
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancelar}
          className="px-4 py-2.5 rounded-xl font-bold text-xs bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={salvando}
          className="px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-indigo-600 hover:bg-indigo-700 transition-all active:scale-95 shadow-sm shadow-indigo-600/30 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          {salvando ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>Salvando...</span>
            </>
          ) : (
            <span>Confirmar Criação</span>
          )}
        </button>
      </div>
    </form>
  )
}
