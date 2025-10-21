const path = require('path');

// Simulação da função generateIdentifier do frontend
const generateIdentifier = (index, type) => {
  switch (type) {
    case 'letters':
      return String.fromCharCode(65 + index); // A, B, C, ...
    case 'emojis':
      const number = index + 1;
      if (number <= 10) {
        const emojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
        return emojis[index];
      } else {
        // Para números acima de 10, usar dois emojis separados
        const numberStr = number.toString();
        const emojiMap = {
          '0': '0️⃣', '1': '1️⃣', '2': '2️⃣', '3': '3️⃣', '4': '4️⃣',
          '5': '5️⃣', '6': '6️⃣', '7': '7️⃣', '8': '8️⃣', '9': '9️⃣'
        };
        return numberStr.split('').map(digit => emojiMap[digit]).join('');
      }
    case 'numbers':
    default:
      return (index + 1).toString();
  }
};

// Simulação da formatação de mensagem do backend
const formatMenuMessage = (message, options, identifierType) => {
  let formattedMessage = message + '\n\n';
  
  options.forEach((option, index) => {
    const identifier = option.identifier || generateIdentifier(index, identifierType);
    formattedMessage += `${identifier} - ${option.value}\n`;
  });
  
  return formattedMessage.trim();
};

// Teste com diferentes tipos de identificadores
console.log('=== TESTE DOS IDENTIFICADORES DE MENU ===\n');

const menuMessage = 'Escolha uma das opções abaixo:';
const options = [
  { value: 'Suporte Técnico', number: 1 },
  { value: 'Vendas', number: 2 },
  { value: 'Financeiro', number: 3 },
  { value: 'Cancelamento', number: 4 },
  { value: 'Outros', number: 5 }
];

// Teste com números
console.log('📊 TESTE COM NÚMEROS:');
console.log(formatMenuMessage(menuMessage, options, 'numbers'));
console.log('\n' + '='.repeat(50) + '\n');

// Teste com letras
console.log('🔤 TESTE COM LETRAS:');
const optionsWithLetters = options.map((option, index) => ({
  ...option,
  identifier: generateIdentifier(index, 'letters')
}));
console.log(formatMenuMessage(menuMessage, optionsWithLetters, 'letters'));
console.log('\n' + '='.repeat(50) + '\n');

// Teste com emojis
console.log('😀 TESTE COM EMOJIS:');
const optionsWithEmojis = options.map((option, index) => ({
  ...option,
  identifier: generateIdentifier(index, 'emojis')
}));
console.log(formatMenuMessage(menuMessage, optionsWithEmojis, 'emojis'));
console.log('\n' + '='.repeat(50) + '\n');

// Teste com mais de 10 opções (para testar fallback dos emojis)
console.log('🔢 TESTE COM MAIS DE 10 OPÇÕES (EMOJIS):');
const manyOptions = Array.from({ length: 12 }, (_, index) => ({
  value: `Opção ${index + 1}`,
  number: index + 1,
  identifier: generateIdentifier(index, 'emojis')
}));
console.log(formatMenuMessage('Menu com muitas opções:', manyOptions, 'emojis'));
console.log('\n' + '='.repeat(50) + '\n');

console.log('✅ Teste concluído! Verifique se os identificadores estão corretos.');