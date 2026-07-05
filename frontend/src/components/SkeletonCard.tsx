// 👉 Skeleton (esqueleto) de carregamento, com a mesma "silhueta" do CobrancaCard.
// Usado enquanto os dados ainda não chegaram do backend, no lugar de um texto
// genérico de "Carregando...". Usa apenas classes padrão do Tailwind (animate-pulse).
export default function SkeletonCard() {
  return (
    <div className="rounded-xl p-6 border-2 bg-gray-50 border-gray-100 flex flex-col h-full animate-pulse">
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1 pr-4">
          {/* linha simulando o título (descrição da cobrança) */}
          <div className="h-5 bg-gray-200 rounded w-3/4 mb-2" />
          {/* linha simulando a data de vencimento */}
          <div className="h-3 bg-gray-200 rounded w-1/2" />
        </div>
        {/* badge de status */}
        <div className="h-5 w-16 bg-gray-200 rounded-full flex-shrink-0" />
      </div>

      <div className="mt-2 mb-6 flex-grow">
        {/* valor em destaque */}
        <div className="h-8 bg-gray-200 rounded w-2/5" />
      </div>

      <div className="mt-auto">
        {/* botão de ação */}
        <div className="h-11 bg-gray-200 rounded-lg w-full" />
      </div>
    </div>
  )
}

// 👉 Skeleton para os 4 cards de resumo do dashboard (Total em Aberto, etc.)
export function SkeletonResumoCard() {
  return (
    <div className="bg-white rounded-xl p-4 border-2 border-gray-100 shadow-sm animate-pulse">
      <div className="h-3 bg-gray-200 rounded w-2/3 mb-2" />
      <div className="h-6 bg-gray-200 rounded w-1/2" />
    </div>
  )
}
