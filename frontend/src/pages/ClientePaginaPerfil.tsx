import { useState } from 'react'
import { Usuario } from '../types/cobranca'
import { useToast } from '../contexts/ToastContext'

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

interface ClientePaginaPerfilProps {
  usuario: Usuario
  onAtualizarUsuario: (dadosParciais: Partial<Usuario>) => void
}

export default function ClientePaginaPerfil({ usuario, onAtualizarUsuario }: ClientePaginaPerfilProps) {
  const { mostrarToast } = useToast()

  // Estado de foto
  const [fotoPreview, setFotoPreview] = useState<string | null>(null)
  const [fotoUrlAtual, setFotoUrlAtual] = useState<string | undefined>(usuario.fotoUrl)
  const [enviandoFoto, setEnviandoFoto] = useState(false)

  // Estado de edição de perfil
  const [editandoPerfil, setEditandoPerfil] = useState(false)
  const [nomeEdit, setNomeEdit] = useState(usuario.nome || '')
  const [salvandoPerfil, setSalvandoPerfil] = useState(false)
  const [mensagemPerfil, setMensagemPerfil] = useState<{
    tipo: 'erro' | 'sucesso'
    texto: string
  } | null>(null)

  // Estado de mudança de senha
  const [mostrarFormSenha, setMostrarFormSenha] = useState(false)
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [trocandoSenha, setTrocandoSenha] = useState(false)
  const [mensagemSenha, setMensagemSenha] = useState<{
    tipo: 'erro' | 'sucesso'
    texto: string
  } | null>(null)

  // Novo estado para o carregamento do botão LGPD
  const [exportandoDados, setExportandoDados] = useState(false)

  const handleSelecionarFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0]
    if (!arquivo) return

    if (!arquivo.type.startsWith('image/')) {
      mostrarToast('Por favor, selecione um arquivo de imagem.', 'erro')
      return
    }
    if (arquivo.size > 5 * 1024 * 1024) {
      mostrarToast('A imagem deve ter no máximo 5MB.', 'erro')
      return
    }

    const previewUrl = URL.createObjectURL(arquivo)
    setFotoPreview(previewUrl)
    setEnviandoFoto(true)

    try {
      const token = localStorage.getItem('token')
      const formData = new FormData()
      formData.append('foto', arquivo)

      const response = await fetch(`${BACKEND_URL}/api/auth/foto`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })

      if (!response.ok) {
        throw new Error('Falha no upload')
      }

      const data = await response.json()
      setFotoUrlAtual(data.fotoUrl)
      onAtualizarUsuario({ fotoUrl: data.fotoUrl })
      mostrarToast('Foto de perfil atualizada!', 'sucesso')
    } catch (err) {
      console.error('Erro ao enviar foto:', err)
      mostrarToast('Erro ao enviar a foto. Tente novamente.', 'erro')
      setFotoPreview(null)
    } finally {
      setEnviandoFoto(false)
    }
  }

  const handleSalvarPerfil = async () => {
    setMensagemPerfil(null)
    if (!nomeEdit.trim()) {
      setMensagemPerfil({ tipo: 'erro', texto: 'O nome não pode ficar vazio.' })
      return
    }

    setSalvandoPerfil(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${BACKEND_URL}/api/auth/perfil`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nome: nomeEdit }),
      })
      const data = await response.json()

      if (!response.ok) {
        setMensagemPerfil({ tipo: 'erro', texto: data.message || 'Erro ao salvar.' })
        return
      }

      onAtualizarUsuario({ nome: nomeEdit })
      setMensagemPerfil({ tipo: 'sucesso', texto: 'Dados atualizados com sucesso!' })
      setEditandoPerfil(false)
    } catch (err) {
      console.error('Erro ao salvar perfil:', err)
      setMensagemPerfil({ tipo: 'erro', texto: 'Erro de conexão. Tente novamente.' })
    } finally {
      setSalvandoPerfil(false)
    }
  }

  const handleTrocarSenha = async (e: React.FormEvent) => {
    e.preventDefault()
    setMensagemSenha(null)

    if (novaSenha.length < 6) {
      setMensagemSenha({ tipo: 'erro', texto: 'A nova senha deve ter no mínimo 6 caracteres.' })
      return
    }
    if (novaSenha !== confirmarSenha) {
      setMensagemSenha({ tipo: 'erro', texto: 'A confirmação não corresponde à nova senha.' })
      return
    }

    setTrocandoSenha(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${BACKEND_URL}/api/auth/senha`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ senhaAtual, novaSenha }),
      })
      const data = await response.json()

      if (!response.ok) {
        setMensagemSenha({ tipo: 'erro', texto: data.message || 'Erro ao trocar senha.' })
        return
      }

      setMensagemSenha({ tipo: 'sucesso', texto: 'Senha alterada com sucesso!' })
      setSenhaAtual('')
      setNovaSenha('')
      setConfirmarSenha('')
      setTimeout(() => {
        setMostrarFormSenha(false)
        setMensagemSenha(null)
      }, 2000)
    } catch (err) {
      console.error('Erro ao trocar senha:', err)
      setMensagemSenha({ tipo: 'erro', texto: 'Erro de conexão. Tente novamente.' })
    } finally {
      setTrocandoSenha(false)
    }
  }

  const handleExportarDadosLGPD = async () => {
    setExportandoDados(true)
    try {
      const token = localStorage.getItem('token')
      const response = await fetch(`${BACKEND_URL}/api/cliente/exportar-dados`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        throw new Error('Erro ao exportar dados')
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `meus-dados-lgpd-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      a.remove()

      mostrarToast('Dados exportados com sucesso!', 'sucesso')
    } catch (err) {
      console.error('Erro ao exportar dados LGPD:', err)
      mostrarToast('Não foi possível exportar seus dados no momento.', 'erro')
    } finally {
      setExportandoDados(false)
    }
  }

  return (
    <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md rounded-2xl p-6 sm:p-8 border border-gray-200/60 dark:border-slate-800/80 shadow-xs transition-all">
      {/* Cabeçalho da Página */}
      <div className="mb-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2 transition-colors">
          👤 Meu Perfil
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-1 transition-colors">
          Gerencie suas informações pessoais, segurança e preferências de conta.
        </p>
      </div>

      {/* ============ FOTO DE PERFIL ============ */}
      <div className="flex flex-col items-center mb-8">
        <label htmlFor="upload-foto" className="relative cursor-pointer group active:scale-95 transition-transform">
          <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-indigo-100 dark:border-indigo-950/80 bg-indigo-600 flex items-center justify-center shadow-md transition-colors">
            {fotoPreview || fotoUrlAtual ? (
              <img
                src={fotoPreview || fotoUrlAtual}
                alt="Foto de perfil"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-4xl font-extrabold text-white">
                {usuario.nome?.charAt(0).toUpperCase() || '?'}
              </span>
            )}
          </div>
          <div className="absolute inset-0 rounded-full bg-slate-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="text-white text-xs font-bold">
              {enviandoFoto ? '⏳' : '📷 Trocar'}
            </span>
          </div>
          {!fotoPreview && !fotoUrlAtual && !enviandoFoto && (
            <div className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-indigo-600 border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-md animate-pulse">
              <span className="text-white text-base leading-none font-bold">+</span>
            </div>
          )}
          <input
            id="upload-foto"
            type="file"
            accept="image/*"
            onChange={handleSelecionarFoto}
            disabled={enviandoFoto}
            className="hidden"
          />
        </label>
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-2.5 text-center max-w-[200px] transition-colors">
          {enviandoFoto
            ? 'Enviando foto...'
            : fotoPreview || fotoUrlAtual
              ? 'Clique na foto para trocar'
              : '📸 Adicione sua foto de perfil'}
        </p>
      </div>

      {/* ============ EDIÇÃO DE DADOS ============ */}
      <div className="space-y-4 max-w-md mx-auto sm:mx-0">
        {mensagemPerfil && (
          <div
            className={`p-3.5 rounded-xl text-xs font-bold border transition-all ${
              mensagemPerfil.tipo === 'erro'
                ? 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                : 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
            }`}
          >
            {mensagemPerfil.texto}
          </div>
        )}

        <div>
          <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 transition-colors">
            Nome Completo
          </label>
          {editandoPerfil ? (
            <input
              value={nomeEdit}
              onChange={(e) => setNomeEdit(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-indigo-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-900 dark:text-white rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
            />
          ) : (
            <div className="w-full px-3.5 py-2.5 border border-gray-200/80 dark:border-slate-800 rounded-xl bg-gray-50/60 dark:bg-slate-900/60 text-gray-900 dark:text-white text-xs sm:text-sm font-medium transition-colors">
              {usuario.nome}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 transition-colors">
            E-mail de Acesso
          </label>
          <div className="w-full px-3.5 py-2.5 border border-gray-200/80 dark:border-slate-800 rounded-xl bg-gray-50/60 dark:bg-slate-900/60 text-gray-900 dark:text-white text-xs sm:text-sm font-medium transition-colors">
            {usuario.email}
          </div>
          <p className="text-[11px] font-medium text-gray-400 dark:text-gray-500 mt-1 transition-colors">
            O e-mail de login não pode ser alterado diretamente pelo painel.
          </p>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 transition-colors">
            WhatsApp
          </label>
          <div className="w-full px-3.5 py-2.5 border border-gray-200/80 dark:border-slate-800 rounded-xl bg-gray-50/60 dark:bg-slate-900/60 text-gray-900 dark:text-white text-xs sm:text-sm font-medium transition-colors">
            {usuario.telefone || 'Não cadastrado'}
          </div>
          <p className="text-[11px] font-medium text-gray-400 dark:text-gray-500 mt-1 transition-colors">
            Para alterar seu número, solicite o ajuste na aba "Falar com a Agência".
          </p>
        </div>

        {editandoPerfil ? (
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={handleSalvarPerfil}
              disabled={salvandoPerfil}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 rounded-xl transition-all cursor-pointer active:scale-95 shadow-sm shadow-indigo-600/30 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              {salvandoPerfil ? '⏳ Salvando...' : 'Salvar'}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditandoPerfil(false)
                setNomeEdit(usuario.nome || '')
                setMensagemPerfil(null)
              }}
              disabled={salvandoPerfil}
              className="flex-1 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-bold text-xs py-2.5 rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Cancelar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditandoPerfil(true)}
            className="mt-4 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 rounded-xl transition-all cursor-pointer active:scale-[0.98] shadow-sm shadow-indigo-600/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Editar Dados
          </button>
        )}
      </div>

      {/* ============ MUDANÇA DE SENHA ============ */}
      <div className="mt-10 max-w-md border-t border-gray-200/60 dark:border-slate-800/80 pt-6 transition-colors mx-auto sm:mx-0">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-extrabold text-gray-900 dark:text-white transition-colors">
            Segurança da Conta
          </h3>
          {!mostrarFormSenha && (
            <button
              type="button"
              onClick={() => setMostrarFormSenha(true)}
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-md px-1"
            >
              Alterar Senha
            </button>
          )}
        </div>

        {mostrarFormSenha && (
          <form onSubmit={handleTrocarSenha} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 transition-colors">
                Senha Atual
              </label>
              <input
                type="password"
                value={senhaAtual}
                onChange={(e) => setSenhaAtual(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-gray-900 dark:text-white rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 transition-colors">
                Nova Senha
              </label>
              <input
                type="password"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-gray-900 dark:text-white rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
                minLength={6}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1 transition-colors">
                Confirmar Nova Senha
              </label>
              <input
                type="password"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-gray-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-gray-900 dark:text-white rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
                minLength={6}
                required
              />
            </div>

            {mensagemSenha && (
              <div
                className={`p-3.5 rounded-xl text-xs font-bold border transition-all ${
                  mensagemSenha.tipo === 'erro'
                    ? 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
                    : 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                }`}
              >
                {mensagemSenha.texto}
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="submit"
                disabled={trocandoSenha}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 rounded-xl transition-all cursor-pointer active:scale-95 shadow-sm shadow-indigo-600/30 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {trocandoSenha ? '⏳ Alterando...' : 'Salvar Nova Senha'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMostrarFormSenha(false)
                  setSenhaAtual('')
                  setNovaSenha('')
                  setConfirmarSenha('')
                  setMensagemSenha(null)
                }}
                disabled={trocandoSenha}
                className="flex-1 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-bold text-xs py-2.5 rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>

      {/* ============ PRIVACIDADE E PORTABILIDADE (LGPD) ============ */}
      <div className="mt-10 max-w-md border-t border-gray-200/60 dark:border-slate-800/80 pt-6 transition-colors mx-auto sm:mx-0">
        <h3 className="text-base font-extrabold text-gray-900 dark:text-white mb-1.5 transition-colors">
          🔒 Privacidade e Dados (LGPD)
        </h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-4 leading-relaxed transition-colors">
          Em conformidade com a LGPD (Artigo 18), você tem o direito à portabilidade. Baixe uma cópia estruturada de todas as suas informações cadastrais e histórico financeiro armazenados em nosso sistema.
        </p>
        <button
          type="button"
          onClick={handleExportarDadosLGPD}
          disabled={exportandoDados}
          className="w-full px-4 py-2.5 bg-slate-900 dark:bg-slate-800 text-white rounded-xl hover:bg-slate-800 dark:hover:bg-slate-700 transition-all font-bold text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          {exportandoDados ? (
            <>
              <span className="animate-spin">⏳</span>
              Exportando Dados...
            </>
          ) : (
            <>
              📥 Baixar Meus Dados (JSON)
            </>
          )}
        </button>
      </div>
    </div>
  )
}
