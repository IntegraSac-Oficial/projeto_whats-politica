/**
 * Formata um Group ID para JID completo do grupo
 * Aceita: número puro, JID completo (@g.us)
 */

export const formatGroupId = (groupId: string): { formattedId: string | null; error: string | null } => {
  try {
    let input = groupId.toString().trim();
    
    // Se já é um JID de grupo válido, usar diretamente
    if (input.includes('@g.us')) {
      return { formattedId: input, error: null };
    }
    
    // Se contém @ mas não é grupo, é inválido
    if (input.includes('@') && !input.includes('@g.us')) {
      return { formattedId: null, error: "Invalid group ID format" };
    }
    
    // Remover todos os caracteres especiais, mantendo apenas números
    const cleanNumber = input.replace(/[^\d]/g, '');
    
    // Validar se tem pelo menos dígitos suficientes para um ID de grupo
    if (cleanNumber.length < 10) {
      return { formattedId: null, error: "Group ID too short" };
    }
    
    // Formar o JID do grupo
    const formattedId = `${cleanNumber}@g.us`;
    return { formattedId, error: null };
    
  } catch (error: any) {
    return { formattedId: null, error: `Formatting error: ${error.message}` };
  }
};

