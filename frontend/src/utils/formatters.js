/**
 * Formatadores para inputs com máscara
 * - Aplicam automaticamente enquanto digita
 * - Convertem pra formato correto pro backend
 */

// CPF: 123.456.789-00
export function formatarCPF(valor) {
  const numeros = valor.replace(/\D/g, '').slice(0, 11);
  if (numeros.length === 0) return '';
  if (numeros.length <= 3) return numeros;
  if (numeros.length <= 6) return `${numeros.slice(0, 3)}.${numeros.slice(3)}`;
  if (numeros.length <= 9) return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(6)}`;
  return `${numeros.slice(0, 3)}.${numeros.slice(3, 6)}.${numeros.slice(6, 9)}-${numeros.slice(9)}`;
}

// Telefone: (55) 11988-225566
export function formatarTelefone(valor) {
  const numeros = valor.replace(/\D/g, '').slice(0, 11);
  if (numeros.length === 0) return '';
  if (numeros.length <= 2) return `(${numeros}`;
  if (numeros.length <= 7) return `(${numeros.slice(0, 2)}) ${numeros.slice(2)}`;
  return `(${numeros.slice(0, 2)}) ${numeros.slice(2, 7)}-${numeros.slice(7)}`;
}

// Valor: 150,00 (mostra com vírgula pro usuário, mas volta sem formatação pro backend)
export function formatarValor(valor) {
  const numeros = valor.replace(/\D/g, '');
  if (!numeros) return '';
  const numero = parseInt(numeros, 10);
  return (numero / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Data: DD/MM/YYYY
export function formatarData(valor) {
  const numeros = valor.replace(/\D/g, '').slice(0, 8);
  if (numeros.length === 0) return '';
  if (numeros.length <= 2) return numeros;
  if (numeros.length <= 4) return `${numeros.slice(0, 2)}/${numeros.slice(2)}`;
  return `${numeros.slice(0, 2)}/${numeros.slice(2, 4)}/${numeros.slice(4)}`;
}

// Remove tudo e deixa só números (pra enviar pro backend)
export function limparFormato(valor) {
  return valor.replace(/\D/g, '');
}

// Converte valor formatado "150,00" pra número 150.00 pro Asaas
export function converterValorParaBackend(valorFormatado) {
  return parseFloat(valorFormatado.replace('.', '').replace(',', '.'));
}
