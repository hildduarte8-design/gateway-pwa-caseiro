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
      <div className="bg-white dark:bg-slate-800 p-6 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-sm space-y-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            🎨 Identidade Visual e White-Label
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Personalize a marca, cores e dados que seus clientes verão na plataforma.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Nome da Empresa */}
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
              Nome / Razão Social da Empresa
            </label>
            <input
              type="text"
              value={config.nomeEmpresa}
              onChange={(e) => setConfig({ ...config, nomeEmpresa: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
            />
          </div>

          {/* CNPJ */}
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
              CNPJ / CPF do Emissor
            </label>
            <input
              type="text"
              value={config.cnpj}
              onChange={(e) => setConfig({ ...config, cnpj: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
            />
          </div>

          {/* Telefone de Suporte */}
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
              Telefone de Suporte / WhatsApp
            </label>
            <input
              type="text"
              value={config.telefone}
              onChange={(e) => setConfig({ ...config, telefone: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
            />
          </div>

          {/* Cor Primária */}
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
              Cor Principal da Marca (Tema)
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={config.corPrimaria}
                onChange={(e) => setConfig({ ...config, corPrimaria: e.target.value })}
                className="w-12 h-10 bg-transparent rounded-xl cursor-pointer border border-gray-200 dark:border-slate-600 p-1"
              />
              <input
                type="text"
                value={config.corPrimaria}
                onChange={(e) => setConfig({ ...config, corPrimaria: e.target.value })}
                className="flex-1 px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white font-mono"
              />
            </div>
          </div>
        </div>

        {/* Upload de Logotipo */}
        <div className="pt-4 border-t border-gray-100 dark:border-slate-700">
          <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
            Logotipo da Organização (URL)
          </label>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xl shrink-0">
              👑
            </div>
            <div className="flex-1">
              <input
                type="text"
                placeholder="https://exemplo.com/logo.png"
                value={config.logoUrl}
                onChange={(e) => setConfig({ ...config, logoUrl: e.target.value })}
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white"
              />
              <p className="text-xs text-gray-400 mt-1">Recomendado formato PNG transparente (mínimo 200x200px).</p>
            </div>
          </div>
        </div>

        {/* Botão de Salvar */}
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={salvando}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow-sm shadow-indigo-600/20 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {salvando ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </div>
    </form>
  )
}
