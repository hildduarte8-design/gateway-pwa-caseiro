import { useState, useEffect } from 'react'
import { cacheService } from '../services/cache'
import { useToast } from '../contexts/ToastContext'
import { Usuario } from '../types/cobranca'
import { apiClient } from '../lib/apiClient'

const CHAVE_CACHE = 'admin_perfil_usuario_dados'

interface UsePerfilProps {
  usuario: Usuario
  onAtualizarUsuario: (dados: Partial<Usuario>) => void
  token?: string
  BACKEND_URL?: string
}

export function usePerfil({ usuario, onAtualizarUsuario, token }: UsePerfilProps) {
  const { mostrarToast } = useToast()

  const cacheInicial = cacheService.get<Partial<Usuario>>(CHAVE_CACHE)

  const [nome, setNome] = useState<string>(cacheInicial?.nome || usuario.nome || '')
  const [fotoUrl, setFotoUrl] = useState<string>(cacheInicial?.fotoUrl || usuario.fotoUrl || '')
  const [salvando, setSalvando] = useState(false)

  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [alterandoSenha, setAlterandoSenha] = useState(false)

  useEffect(() => {
    if (!cacheInicial) {
      const dados = { nome: usuario.nome || '', fotoUrl: usuario.fotoUrl || '' }
      cacheService.set(CHAVE_CACHE, dados, 60)
    }
  }, [usuario])

  const handleFotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 3 * 1024 * 1024) {
        mostrarToast('A foto de perfil deve ter no máximo 3MB.', 'erro')
        return
      }

      const reader = new FileReader()
      reader.onloadend = () => {
        const result = reader.result as string
        setFotoUrl(result)
        mostrarToast('Foto selecionada! Clique em Salvar para confirmar.', 'sucesso')
      }
      reader.readAsDataURL(file)
    }
  }

  const removerFoto = () => {
    setFotoUrl('')
    mostrarToast('Foto removida. Clique em Salvar para confirmar.', 'sucesso')
  }

  // 1. SALVAR DADOS DO PERFIL
  const handleSalvarPerfil = async (e: React.FormEvent) => {
    e.preventDefault()
    setSalvando(true)

    try {
      await apiClient.put('/api/admin/perfil', { nome, fotoUrl }, { token })

      onAtualizarUsuario({ nome, fotoUrl })
      cacheService.set(CHAVE_CACHE, { nome, fotoUrl }, 60)
      mostrarToast('Perfil atualizado com sucesso!', 'sucesso')
    } catch (error: any) {
      mostrarToast(error?.message || 'Erro ao atualizar perfil', 'erro')
    } finally {
      setSalvando(false)
    }
  }

  // 2. ALTERAR SENHA DO USUÁRIO
  const handleAtualizarSenha = async () => {
    if (!senhaAtual || !novaSenha) {
      mostrarToast('Preencha a senha atual e a nova senha.', 'erro')
      return
    }

    setAlterandoSenha(true)
    try {
      await apiClient.put('/api/admin/perfil/senha', { senhaAtual, novaSenha }, { token })

      mostrarToast('Senha alterada com sucesso!', 'sucesso')
      setSenhaAtual('')
      setNovaSenha('')
    } catch (error: any) {
      mostrarToast(error?.message || 'Erro ao alterar senha', 'erro')
    } finally {
      setAlterandoSenha(false)
    }
  }

  return {
    nome,
    setNome,
    fotoUrl,
    salvando,
    senhaAtual,
    setSenhaAtual,
    novaSenha,
    setNovaSenha,
    alterandoSenha,
    handleFotoUpload,
    removerFoto,
    handleSalvarPerfil,
    handleAtualizarSenha,
  }
}
