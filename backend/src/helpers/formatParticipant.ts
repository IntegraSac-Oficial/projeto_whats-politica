/**
 * Formata um participante (número de telefone) para JID do WhatsApp
 * Suporta formatos diversos e normaliza para formato brasileiro quando necessário
 */

export const formatParticipant = (participant: string): { jid: string | null; error: string | null } => {
  try {
    let input = participant.toString().trim();
    
    // Se já é um JID válido, usar diretamente
    if (input.includes('@s.whatsapp.net')) {
      return { jid: input, error: null };
    }
    
    // Se é um JID de grupo, não processar
    if (input.includes('@g.us')) {
      return { jid: null, error: "Group JID not allowed as participant" };
    }
    
    // Remover todos os caracteres especiais, mantendo apenas números
    const cleanNumber = input.replace(/[^\d]/g, '');
    
    // Validar se tem pelo menos dígitos suficientes
    if (cleanNumber.length < 10) {
      return { jid: null, error: "Number too short" };
    }
    
    let formattedNumber = cleanNumber;
    
    // Lógica para números brasileiros
    if (cleanNumber.length >= 10) {
      // Casos possíveis:
      // 13 dígitos: 5511987654321 (código país + DDD + 9 + número)
      // 12 dígitos: 551187654321 (código país + DDD + número sem 9) 
      // 11 dígitos: 11987654321 (DDD + 9 + número)
      // 10 dígitos: 1187654321 (DDD + número sem 9)
      
      if (cleanNumber.length === 13 && cleanNumber.startsWith('55')) {
        // Já tem código do país completo
        formattedNumber = cleanNumber;
      } else if (cleanNumber.length === 12 && cleanNumber.startsWith('55')) {
        // Código país + DDD + número (pode precisar do 9 para celular)
        const ddd = cleanNumber.substring(2, 4);
        const numero = cleanNumber.substring(4);
        
        // Se o número tem 8 dígitos e o primeiro dígito é 6,7,8,9 é celular
        if (numero.length === 8 && ['6', '7', '8', '9'].includes(numero[0])) {
          formattedNumber = `55${ddd}9${numero}`;
        } else {
          formattedNumber = cleanNumber;
        }
      } else if (cleanNumber.length === 11) {
        // DDD + número (pode ter ou não ter o 9)
        const ddd = cleanNumber.substring(0, 2);
        const restante = cleanNumber.substring(2);
        
        // Se tem 9 dígitos restantes, já tem o 9
        if (restante.length === 9) {
          formattedNumber = `55${cleanNumber}`;
        } else if (restante.length === 8) {
          // Verificar se é celular para adicionar o 9
          if (['6', '7', '8', '9'].includes(restante[0])) {
            formattedNumber = `55${ddd}9${restante}`;
          } else {
            formattedNumber = `55${cleanNumber}`;
          }
        }
      } else if (cleanNumber.length === 10) {
        // DDD + número sem 9
        const ddd = cleanNumber.substring(0, 2);
        const numero = cleanNumber.substring(2);
        
        // Se o primeiro dígito indica celular, adicionar 9
        if (['6', '7', '8', '9'].includes(numero[0])) {
          formattedNumber = `55${ddd}9${numero}`;
        } else {
          formattedNumber = `55${cleanNumber}`;
        }
      } else if (cleanNumber.length > 13) {
        return { jid: null, error: "Number too long" };
      } else {
        // Para outros casos, assumir formato brasileiro
        formattedNumber = cleanNumber.startsWith('55') ? cleanNumber : `55${cleanNumber}`;
      }
    }
    
    // Validar tamanho final (deve ter entre 12-13 dígitos para números brasileiros)
    if (formattedNumber.length < 12 || formattedNumber.length > 14) {
      return { jid: null, error: "Invalid number format after processing" };
    }
    
    const jid = `${formattedNumber}@s.whatsapp.net`;
    return { jid, error: null };
    
  } catch (error: any) {
    return { jid: null, error: `Formatting error: ${error.message}` };
  }
};

