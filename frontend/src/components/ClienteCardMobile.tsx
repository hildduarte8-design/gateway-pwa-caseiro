import { Loader2, AlertCircle } from 'lucide-react'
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

export default function ClienteCardMobile({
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
      <div className="bg-white dark:bg-slate-900/90 p-4 rounded-2xl border border-amber-200 dark:border-amber-900/50 flex flex-col gap-3">
        <input
          value={formEdicao.nome || ''}
          onChange={(e) => onEditChange({ ...formEdicao, nome: e.target.value })}
          placeholder="Nome do Cliente"
          className="w-full px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs font-medium dark:bg-slate-900 dark:text-white"
        />
        <input
          value={formEdicao.telefone || ''}
          onChange={(e) => onEditChange({ ...formEdicao, telefone: formatarTelefone(e.target.value) })}
          placeholder="(33) 99999-9999"
          className="w-full px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs font-medium dark:bg-slate-900 dark:text-white"
        />
        <select
          value={formEdicao.servico_id || ''}
          onChange={(e) => onEditChange({ ...formEdicao, servico_id: Number(e.target.value) || undefined })}
          className="w-full px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs font-bold dark:bg-slate-900 dark:text-white"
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
          placeholder="Dia (1-28)"
          className="w-full px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs font-medium dark:bg-slate-900 dark:text-white"
        />
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => onSalvar(cliente.id)}
            disabled={salvando}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3 py-2 rounded-xl disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            {salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Salvar'}
          </button>
          <button
            type="button"
            onClick={onCancelarEdicao}
            className="flex-1 bg-gray-200 dark:bg-slate-800 text-gray-700 dark:text-gray-300 text-xs font-bold px-3 py-2 rounded-xl"
          >
            Cancelar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-slate-900/90 p-4 rounded-2xl border border-gray-200/60 dark:border-slate-800/80 flex flex-col gap-3">
      <div className="flex justify-between items-start gap-2">
        <div>
          <h4 className="font-extrabold text-sm text-gray-900 dark:text-white flex items-center gap-2">
            {cliente.nome}
            {cliente.temCobrancaAtrasada && <span className="flex h-2 w-2 rounded-full bg-rose-500 ring-2 ring-rose-100 dark:ring-rose-900" />}
          </h4>
          <p className="text-xs text-gray-500 font-medium">ID: #{cliente.id}</p>
        </div>
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-indigo-100/80 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
          {cliente.servicoContratado || 'Nenhum'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs py-2 border-t border-b border-gray-100 dark:border-slate-800/60">
        <div>
          <p className="text-[10px] uppercase font-extrabold text-gray-400">Contato</p>
          <p className="font-extrabold text-gray-800 dark:text-gray-200 truncate">{cliente.telefone || 'Sem telefone'}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase font-extrabold text-gray-400">Vencimento</p>
          <p className="font-extrabold text-gray-800 dark:text-gray-200">{cliente.diaVencimento ? `Dia ${cliente.diaVencimento}` : '-'}</p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-1 gap-2">
        {cliente.temCobrancaAtrasada && (
          <button
            type="button"
            onClick={() => onAbrirHistorico(cliente.id, cliente.nome)}
            className="flex-1 py-2 px-2 bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1"
          >
            <AlertCircle className="w-3.5 h-3.5 text-rose-500" />
            <span>Cobrar</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => onAbrirPerfil(cliente)}
          className="flex-1 py-2 px-2 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 rounded-xl text-xs font-extrabold text-center"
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
    </div>
  )
}
