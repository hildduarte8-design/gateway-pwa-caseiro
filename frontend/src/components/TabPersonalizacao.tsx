import { useState } from 'react'
import { useToast } from '../contexts/ToastContext'

export function TabPersonalizacao() {
  const { mostrarToast } = useToast()
  const [salvando, setSalvando] = useState(false)

  // Estados de personalização (White-label)
  const [config, setConfig] = useState({
    nomeEmpresa: 'Gateway Imperial',
    cnpj: '00.000.000/0001-00',
    telefone: '(33) 99999-9999',
    corPrimaria: '#4f46e5',
    logoUrl: '',
  })

  const handleSalvar = (e: React.FormEvent) => {
    e.preventDefault()
    setSalvando(true)
    setTimeout(() => {
      setSalvando(false)
      mostrarToast('Configurações de personalização salvas com sucesso!', 'sucesso')
    }, 1000)
  }

  return (
    <form onSubmit={handleSalvar} className="space-y-6">
      {/* ✅ Padrão de cores igual ao TabFinanceiro/TabPerfil:
          bg-white/80 + backdrop-blur-md + border-gray-200/60 + rounded-2xl
          + shadow-xs + hover:border-<cor>/30 */}
      <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6 transition-all hover:border-indigo-500/30">
        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2 tracking-tight">
            <span className="text-indigo-600 dark:text-indigo-400">🎨</span> Identidade Visual e White-Label
          </h3>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-1">
            Personalize a marca, cores e dados que seus clientes verão na plataforma.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {/* Nome da Empresa */}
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

          {/* CNPJ */}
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

          {/* Telefone de Suporte */}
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

          {/* Cor Primária */}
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

        {/* Upload de Logotipo */}
        <div className="pt-5 border-t border-gray-100 dark:border-slate-800/60">
          <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
            Logotipo da Organização (URL)
          </label>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-100/80 dark:border-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xl shrink-0">
              👑
            </div>
            <div className="flex-1">
              <input
                type="text"
                placeholder="https://exemplo.com/logo.png"
                value={config.logoUrl}
                onChange={(e) => setConfig({ ...config, logoUrl: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
              />
              <p className="text-xs text-gray-400 dark:text-gray-500 font-medium mt-1">Recomendado formato PNG transparente (mínimo 200x200px).</p>
            </div>
          </div>
        </div>

        {/* Botão de Salvar */}
        <div className="flex justify-end pt-5 border-t border-gray-100 dark:border-slate-800/60">
          <button
            type="submit"
            disabled={salvando}
            className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm shadow-indigo-600/30 transition-all disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {salvando ? '⏳ Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </div>
    </form>
  )
}
