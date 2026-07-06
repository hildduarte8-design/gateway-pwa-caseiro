interface EmptyStateProps {
  icone: string
  titulo: string
  subtitulo?: string
}

// 👉 Empty state genérico e reaproveitável.
// Usado sempre que uma lista (cobranças, clientes, faturas filtradas, etc.)
// não tem nenhum item pra mostrar, no lugar de um texto solto de "nenhum item".
export default function EmptyState({ icone, titulo, subtitulo }: EmptyStateProps) {
  return (
    <div className="bg-white rounded-lg p-10 shadow-sm border border-gray-100 text-center">
      <div className="text-5xl mb-4">{icone}</div>
      <p className="text-gray-700 font-semibold mb-1">{titulo}</p>
      {subtitulo && <p className="text-gray-500 text-sm">{subtitulo}</p>}
    </div>
  )
}
