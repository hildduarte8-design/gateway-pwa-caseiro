interface EmptyStateProps {
  icone: string
  titulo: string
  subtitulo?: string
}

// 👉 Empty state genérico e reaproveitável adaptado para o Modo Escuro.
export default function EmptyState({ icone, titulo, subtitulo }: EmptyStateProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-10 shadow-sm border border-gray-100 dark:border-slate-800 text-center transition-colors">
      <div className="text-5xl mb-4">{icone}</div>
      <p className="text-gray-700 dark:text-white font-semibold mb-1 transition-colors">{titulo}</p>
      {subtitulo && <p className="text-gray-500 dark:text-gray-400 text-sm transition-colors">{subtitulo}</p>}
    </div>
  )
}
