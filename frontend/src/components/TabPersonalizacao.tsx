import React, { useState, useRef } from 'react'
import { Palette, Lock, Crown, Image as ImageIcon, Trash2, Loader2 } from 'lucide-react'
import { useToast } from '../contexts/ToastContext'

interface TabPersonalizacaoProps {
  token?: string
  isAdmin?: boolean
  BACKEND_URL?: string
}

export function TabPersonalizacao({ isAdmin = true }: TabPersonalizacaoProps) {
  const { mostrarToast } = useToast()
  const [salvando, setSalvando] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [config, setConfig] = useState({
    nomeEmpresa: 'Gateway Imperial',
    cnpj: '00.000.000/0001-00',
    telefone: '(33) 99999-9999',
    corPrimaria: '#4f46e5',
    logoUrl: '',
  })

  // Handler para Upload da Logo da Marca
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 3 * 1024 * 1024) {
        mostrarToast('A imagem do logotipo deve ter no máximo 3MB.', 'erro')
        return
      }

      const reader = new FileReader()
      reader.onloadend = () => {
        setConfig((prev) => ({ ...prev, logoUrl: reader.result as string }))
        mostrarToast('Logotipo selecionado! Clique em Salvar para aplicar.', 'sucesso')
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSalvar = (e: React.FormEvent) => {
    e.preventDefault()
    setSalvando(true)
    setTimeout(() => {
      setSalvando(false)
      mostrarToast('Configurações de personalização salvas com sucesso!', 'sucesso')
    }, 1000)
  }

  if (!isAdmin) {
    return (
      <div className="bg-white/90 dark:bg-[#0b0f19]/90 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl p-8 text-center space-y-3 shadow-xs">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 flex items-center justify-center text-amber-600 dark:text-amber-400 mx-auto">
          <Lock className="w-6 h-6 shrink-0" />
        </div>
        <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">
          Acesso Restrito ao Administrador
        </h3>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium max-w-md mx-auto">
          A personalização de marca e white-label é exclusiva para administradores. Acesse a aba <strong>Perfil</strong> para gerenciar seus dados e foto.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={handleSalvar} className="space-y-6">
      <div className="bg-white/90 dark:bg-[#0b0f19]/90 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6 transition-all hover:border-indigo-500/30">
        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2 tracking-tight">
            <Palette className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Identidade Visual e White-Label</span>
          </h3>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-1">
            Personalize a marca, logotipo e cores que seus clientes verão na plataforma.
          </p>
        </div>

        {/* Upload do Logotipo da Empresa */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-gray-100 dark:border-slate-800/60">
          <div className="w-20 h-20 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-extrabold text-2xl shrink-0 overflow-hidden shadow-xs">
            {config.logoUrl ? (
              <img src={config.logoUrl} alt="Logo Empresa" className="w-full h-full object-contain p-2" />
            ) : (
              <Crown className="w-8 h-8 text-indigo-600 dark:text-indigo-400 shrink-0" />
            )}
          </div>

          <div className="flex flex-col gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleLogoUpload}
              accept="image/*"
              className="hidden"
            />
            
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 border border-indigo-200/80 dark:border-indigo-800/60 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <ImageIcon className="w-4 h-4 shrink-0" />
                <span>Upload do Logotipo</span>
              </button>

              {config.logoUrl && (
                <button
                  type="button"
                  onClick={() => setConfig({ ...config, logoUrl: '' })}
                  className="px-3 py-2 bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/80 border border-rose-200/80 dark:border-rose-800/60 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span>Remover</span>
                </button>
              )}
            </div>
            <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">
              Recomendado PNG transparente ou SVG (mínimo 200x200px).
            </p>
          </div>
        </div>

        {/* Campos da Marca */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          <div>
            <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              Nome / Razão Social da Empresa
            </label>
            <input
              type="text"
              value={config.nomeEmpresa}
              onChange={(e) => setConfig({ ...config, nomeEmpresa: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              CNPJ / CPF do Emissor
            </label>
            <input
              type="text"
              value={config.cnpj}
              onChange={(e) => setConfig({ ...config, cnpj: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              Telefone de Suporte / WhatsApp
            </label>
            <input
              type="text"
              value={config.telefone}
              onChange={(e) => setConfig({ ...config, telefone: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              Cor Principal da Marca (Tema)
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={config.corPrimaria}
                onChange={(e) => setConfig({ ...config, corPrimaria: e.target.value })}
                className="w-12 h-10 bg-transparent rounded-xl cursor-pointer border border-gray-200/80 dark:border-slate-800 p-1"
              />
              <input
                type="text"
                value={config.corPrimaria}
                onChange={(e) => setConfig({ ...config, corPrimaria: e.target.value })}
                className="flex-1 px-4 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all font-mono"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-5 border-t border-gray-100 dark:border-slate-800/60">
          <button
            type="submit"
            disabled={salvando}
            className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm shadow-indigo-600/30 transition-all disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 flex items-center justify-center gap-2"
          >
            {salvando ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Salvando...</span>
              </>
            ) : (
              <span>Salvar Alterações</span>
            )}
          </button>
        </div>
      </div>
    </form>
  )
}
