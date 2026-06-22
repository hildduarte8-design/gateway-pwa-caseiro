import React from 'react'

interface HeaderProps {
  usuario: any
  onLogout: () => void
}

export default function Header({ usuario, onLogout }: HeaderProps) {
  return (
    <header className="bg-gradient-to-r from-purple-700 to-blue-700 shadow-lg">
      <div className="max-w-6xl mx-auto px-4 py-6 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center font-bold text-purple-700">
            👑
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Gateway Imperial</h1>
            <p className="text-purple-100 text-xs">Painel de Cobranças</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-white font-semibold text-sm">{usuario?.nome || 'Usuário'}</p>
            <p className="text-purple-100 text-xs">{usuario?.email}</p>
          </div>
          <button
            onClick={onLogout}
            className="px-4 py-2 bg-white text-purple-700 font-semibold rounded-lg hover:bg-purple-50 transition"
          >
            Sair
          </button>
        </div>
      </div>
    </header>
  )
}
