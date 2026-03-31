/**
 * CEP Validator — exatamente 8 dígitos numéricos
 *
 * Requisito 1.8: Validar que o CEP possui exatamente 8 dígitos numéricos.
 */

/**
 * Remove todos os caracteres não-numéricos de uma string de CEP.
 * Retorna apenas os dígitos.
 */
export function stripCEP(cep: string): string {
  return cep.replace(/\D/g, "");
}

/**
 * Valida um CEP brasileiro.
 *
 * 1. Strip non-digits
 * 2. Deve ter exatamente 8 dígitos numéricos
 */
export function isValidCEP(cep: string): boolean {
  const digits = stripCEP(cep);
  return digits.length === 8;
}
