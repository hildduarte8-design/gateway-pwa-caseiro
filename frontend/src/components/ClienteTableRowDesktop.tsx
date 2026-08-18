import { Loader2, AlertCircle, Calendar } from 'lucide-react'
import { formatarTelefone } from '../utils/formatters'
import MenuAcoesCliente from './MenuAcoesCliente'
import { ClienteAdmin, Servico } from '../hooks/useClientes'

interface Props {
  cliente: ClienteAdmin
  servicos: Servico[]
  editandoId: number | null
  formEdicao: Partial<ClienteAdmin>
  salvando: boolean
  notificandoId: number | null
  token: string
  onEditChange: (form: Partial<ClienteAdmin>) => void
  onSalvar: (id: number) => void
  onCancelarEdicao: () => void
  onAbrirPerfil: (cliente: ClienteAdmin) => void
  onAbrirHistorico: (id: number, nome: string) => void
  onEditar: (cliente: ClienteAdmin) => void
  onRemover: (id: number, nome: string) => void
  onReenviarAcesso: (cliente: ClienteAdmin) => void
  onNotificar: (id: number, nome: string) => void
  onAtualizar: () => void
}

export default function ClienteTableRowDesktop({
  cliente,
  servicos,
  editandoId,
  formEdicao,
  salvando,
  notificandoId,
  token,
  onEditChange,
  onSalvar,
  onCancelarEdicao,
  onAbrirPerfil,
  onAbrirHistorico,
  onEditar,
  onRemover,
  onReenviarAcesso,
  onNotificar,
  onAtualizar,
}: Props) {
  const isEditing = editandoId === cliente.id

  if (isEditing) {
    return (
      <tr className="border-b border-gray-200/60 dark:border-slate-800/60 bg-amber-50/40 dark:bg-amber-950/20">
        <td colSpan={4} className="p-4">
          <div className="flex gap-3 w-full">
            <input
              value={formEdicao.nome || ''}
              onChange={(e) => onEditChange({ ...formEdicao, nome: e.target.value })}
              placeholder="Nome"
              className="flex-1 px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs font-medium dark:bg-slate-900 dark:text-white"
            />
            <input
              value={formEdicao.telefone || ''}
              onChange={(e) => onEditChange({ ...formEdicao, telefone: formatarTelefone(e.target.value) })}
              placeholder="Telefone"
              className="w-40 px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs font-medium dark:bg-slate-900 dark:text-white"
            />
            <select
              value={formEdicao.servico_id || ''}
              onChange={(e) => onEditChange({ ...formEdicao, servico_id: Number(e.target.value) || undefined })}
              className="w-48 px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs font-bold dark:bg-slate-900 dark:text-white"
            >
              <option value="">Sem Serviço...</option>
              {servicos.map((s) => (
                <option key={s.id} value={s.id}>{s.nome}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={28}
              value={formEdicao.diaVencimento ?? ''}
              onChange={(e) => onEditChange({ ...formEdicao, diaVencimento: e.target.value ? parseInt(e.target.value) : undefined })}
              placeholder="Dia"
              className="w-24 px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs font-medium dark:bg-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => onSalvar(cliente.id)}
              disabled={salvando}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-xl disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              {salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Salvar'}
            </button>
            <button
              type="button"
              onClick={onCancelarEdicao}
              className="bg-gray-200 dark:bg-slate-800 text-gray-700 dark:text-gray-300 text-xs font-bold px-4 py-2 rounded-xl"
            >
              Cancelar
            </button>
          </div>
        </td>
      </tr>
    )
  }

  return (
    <tr className="border-b border-gray-200/60 dark:border-slate-800/60 hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors">
      <td className="p-4">
        <p className="font-extrabold text-gray-900 dark:text-white text-sm flex items-center gap-2">
          {cliente.nome}
          {cliente.temCobrancaAtrasada && <span className="flex h-2 w-2 rounded-full bg-rose-500 ring-2 ring-rose-100 dark:ring-rose-900" />}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">ID: #{cliente.id}</p>
      </td>
      <td className="p-4">
        <p className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-200">{cliente.telefone || 'Sem telefone'}</p>
        {cliente.email && <p className="text-xs text-gray-500 dark:text-gray-400">{cliente.email}</p>}
      </td>
      <td className="p-4">
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-indigo-100/80 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
          {cliente.servicoContratado || 'Nenhum'}
        </span>
        {cliente.diaVencimento && (
          <p className="text-xs font-bold text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-gray-400" />
            <span>Dia {cliente.diaVencimento}</span>
          </p>
        )}
      </td>
      <td className="p-4 text-right">
        <div className="flex items-center justify-end gap-2">
          {cliente.temCobrancaAtrasada && (
            <button
              type="button"
              onClick={() => onAbrirHistorico(cliente.id, cliente.nome)}
              className="px-3 py-1.5 text-xs font-extrabold bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 rounded-xl flex items-center gap-1"
            >
              <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
              <span>Cobrar</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onAbrirPerfil(cliente)}
            className="px-3 py-1.5 text-xs font-extrabold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 rounded-xl"
          >
            Perfil
          </button>
          <MenuAcoesCliente
            clienteId={cliente.id}
            clienteNome={cliente.nome}
            token={token}
            statusCliente={cliente.statusCliente}
            notificando={notificandoId === cliente.id}
            subscription={cliente.subscription}
            onNotificar={() => onNotificar(cliente.id, cliente.nome)}
            onEditar={() => onEditar(cliente)}
            onRemover={() => onRemover(cliente.id, cliente.nome)}
            onReativarAssinatura={onAtualizar}
            onReenviarAcesso={() => onReenviarAcesso(cliente)}
            onVerHistorico={() => onAbrirHistorico(cliente.id, cliente.nome)}
          />
        </div>
      </td>
    </tr>
  )
}
