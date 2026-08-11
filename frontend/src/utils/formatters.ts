/**
 * ============================================
 * FORMATADORES DE INPUT COM MÁSCARA
 * ============================================
 * Use estas funções nos campos do formulário para formatar automaticamente
 * conforme o usuário digita
 */

/**
 * Formata CPF ou CNPJ automaticamente
 * - CPF: 11 dígitos → 123.456.789-00
 * - CNPJ: 14 dígitos → 12.345.678/0001-90
 */
export function formatarCPFouCNPJ(valor: string): string {
  const numeros = valor.replace(/\D/g, '').slice(0, 14);
  
  if (numeros.length === 0) return '';
  
  // Se tem até 11 dígitos, formata como CPF
  if (numeros.length <= 11) {
    if (numeros.length <= 3) return numeros;
    if (numeros.length <= 6) return `${numeros.slice(0, 3)}.${numeros.slice(3)}`;
    if (numeros.length <= 9) return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(6)}`;
    return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(6, 9)}-${numeros.slice(9)}`;
  }
  
  // Se tem mais de 11, formata como CNPJ (14 dígitos)
  if (numeros.length <= 2) return numeros;
  if (numeros.length <= 5) return `${numeros.slice(0, 2)}.${numeros.slice(2)}`;
  if (numeros.length <= 8) return `${numeros.slice(0, 2)}.${numeros.slice(2, 5)}.${numeros.slice(5)}`;
  if (numeros.length <= 12) return `${numeros.slice(0, 2)}.${numeros.slice(2, 5)}.${numeros.slice(5, 8)}/${numeros.slice(8)}`;
  return `${numeros.slice(0, 2)}.${numeros.slice(2, 5)}.${numeros.slice(5, 8)}/${numeros.slice(8, 12)}-${numeros.slice(12)}`;
}

/**
 * Formata Telefone: (55) 11988-225566
 */
export function formatarTelefone(valor: string): string {
  const numeros = valor.replace(/\D/g, '').slice(0, 11);
  if (numeros.length === 0) return '';
  if (numeros.length <= 2) return `(${numeros}`;
  if (numeros.length <= 7) return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
  return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
}

/**
 * Formata Valor: 150,00
 * Mostra com vírgula pro usuário (padrão brasileiro)
 */
export function formatarValor(valor: string): string {
  const numeros = valor.replace(/\D/g, '');
  if (!numeros) return '';
  const numero = parseInt(numeros, 10);
  return (numero / 100).toLocaleString('pt-BR', { 
    minimumFractionDigits: 2, 
    maximumFractionDigits: 2 
  });
}

/**
 * Formata Data: DD/MM/YYYY
 */
export function formatarData(valor: string): string {
  const numeros = valor.replace(/\D/g, '').slice(0, 8);
  if (numeros.length === 0) return '';
  if (numeros.length <= 2) return numeros;
  if (numeros.length <= 4) return `${numeros.slice(0, 2)}/${numeros.slice(2)}`;
  return `${numeros.slice(0, 2)}/${numeros.slice(2, 4)}/${numeros.slice(4)}`;
}

/**
 * Remove formatação e deixa só números
 * Usado pra enviar pro backend
 */
export function limparFormato(valor: string): string {
  if (!valor) return '';
  return valor.replace(/\D/g, '');
}

/**
 * Converte valor formatado "150,00" pra número 150.00 pro backend/Asaas
 */
export function converterValorParaBackend(valorFormatado: string): number {
  if (!valorFormatado) return 0;
  return parseFloat(valorFormatado.replace('.', '').replace(',', '.'));
}

/**
 * Retorna a rota inicial padrão baseada no cargo do usuário
 */
export function getDestinoPorCargo(role: string): string {
  switch (role) {
    case 'admin':
    case 'gestor':
      return '/admin';
    case 'financeiro':
      return '/financeiro';
    case 'atendente':
      return '/atendente';
    case 'cliente':
      return '/cliente/inicio';
    default:
      return '/login';
  }
}
