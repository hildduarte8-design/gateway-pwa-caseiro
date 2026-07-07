import { useEffect } from 'react'
import { useToast } from '../contexts/ToastContext'

// 👉 Componente "invisível": não renderiza nada na tela sozinho, só fica
// escutando o evento disparado pelo main.tsx quando uma nova versão do
// Service Worker termina de instalar, e então mostra o toast de aviso
// com o botão "Atualizar agora".
//
// Precisa estar montado em algum lugar DENTRO do <ToastProvider> — por
// exemplo, direto no App.tsx: <ToastProvider><SwUpdateToast />{...resto}</ToastProvider>
export default function SwUpdateToast() {
  const { mostrarToast } = useToast()

  useEffect(() => {
    function aoDetectarAtualizacao() {
      mostrarToast(
        '👑 Uma nova versão do app está disponível.',
        'info',
        {
          persistente: true,
          acaoLabel: 'Atualizar agora',
          onAcao: () => window.location.reload(),
        }
      )
    }

    window.addEventListener('sw-atualizacao-disponivel', aoDetectarAtualizacao)
    return () => window.removeEventListener('sw-atualizacao-disponivel', aoDetectarAtualizacao)
  }, [mostrarToast])

  return null
}
