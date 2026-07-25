// backend/src/controllers/lgpdController.js
//
// Este arquivo é intencionalmente um WRAPPER FINO.
// Toda a lógica real de expurgo LGPD mora em authService.js (função expurgarCliente),
// porque ela já precisa de acesso direto ao pool de conexões e à transação do banco.
//
// Este controller existe separado só por ORGANIZAÇÃO: se no futuro você precisar
// de mais rotas relacionadas a LGPD (exportar dados do cliente, relatório de
// conformidade, log de solicitações de exclusão, etc), o lugar certo pra
// colocar essas funções é AQUI — sem inchar authService.js com responsabilidades
// que não são de autenticação/cliente.

import { expurgarCliente } from '../services/authService.js';

// ============================================
// EXPURGO DE DADOS (Direito ao Esquecimento — LGPD Art. 18, VI)
// ============================================
export async function expurgarDadosCliente(clienteId) {
  return expurgarCliente(clienteId);
}

// ============================================
// 🔜 Espaço reservado pra futuras rotas LGPD, por exemplo:
//
// export async function exportarDadosCliente(clienteId) { ... }
// export async function registrarSolicitacaoAcesso(clienteId) { ... }
// ============================================
