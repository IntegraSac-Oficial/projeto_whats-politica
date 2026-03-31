/**
 * CPF Validator — módulo 11 com dois dígitos verificadores
 *
 * Requisito 1.7: Validar formato do CPF utilizando o algoritmo de dígitos
 * verificadores (módulo 11).
 */

/**
 * Remove todos os caracteres não-numéricos de uma string de CPF.
 * Retorna apenas os dígitos.
 */
export function stripCPF(cpf: string): string {
  return cpf.replace(/\D/g, "");
}

/**
 * Formata uma string de dígitos como CPF: XXX.XXX.XXX-XX
 * Espera receber 11 dígitos (aplica strip internamente).
 */
export function formatCPF(cpf: string): string {
  const digits = stripCPF(cpf);
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9, 11)}`;
}

/**
 * Valida um CPF pelo algoritmo módulo 11.
 *
 * 1. Strip non-digits
 * 2. Deve ter exatamente 11 dígitos
 * 3. Rejeita se todos os dígitos são iguais (ex: 111.111.111-11)
 * 4. Calcula primeiro dígito verificador: pesos 10,9,8,...,2
 * 5. Calcula segundo dígito verificador: pesos 11,10,9,...,2
 * 6. Ambos devem bater com os dígitos fornecidos
 */
export function isValidCPF(cpf: string): boolean {
  const digits = stripCPF(cpf);

  // Must be exactly 11 digits
  if (digits.length !== 11) {
    return false;
  }

  // Reject if all digits are the same
  if (/^(\d)\1{10}$/.test(digits)) {
    return false;
  }

  // Calculate first check digit
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(digits[i], 10) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder >= 10) remainder = 0;
  if (remainder !== parseInt(digits[9], 10)) {
    return false;
  }

  // Calculate second check digit
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(digits[i], 10) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder >= 10) remainder = 0;
  if (remainder !== parseInt(digits[10], 10)) {
    return false;
  }

  return true;
}
