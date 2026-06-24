interface HeaderProps {
  usuario: any
  onLogout: () => void
}

export default function Header({ usuario, onLogout }: HeaderProps) {
  return (
    <header className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg">
      <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="text-2xl">👑</div>
          <div>
            <h1 className="text-2xl font-bold">Gateway Imperial</h1>
            <p className="text-indigo-100 text-sm">Sistema de Cobranças</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {usuario && (
            <div className="text-right">
              <p className="font-semibold">{usuario.nome || 'Usuário'}</p>
              <p className="text-sm text-indigo-100">{usuario.email}</p>
            </div>
          )}
          <button
            onClick={onLogout}
            className="px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg font-medium transition"
          >
            Sair
          </button>
        </div>
      </div>
    </header>
  )
}
