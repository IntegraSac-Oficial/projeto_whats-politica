const path = require('path');

console.log('\n=== TESTE FINAL DOS EMOJIS CORRIGIDOS ===\n');

// Função corrigida para gerar identificadores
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

// Teste específico para números problemáticos
console.log('🔍 TESTE ESPECÍFICO PARA NÚMEROS ACIMA DE 10:');
console.log('');

const testNumbers = [10, 11, 12, 13, 20, 25, 99];

testNumbers.forEach(num => {
  const index = num - 1; // index é sempre number - 1
  const emoji = generateIdentifier(index, 'emojis');
  console.log(`Número ${num} (index ${index}): ${emoji}`);
});

console.log('\n📋 MENU COMPLETO COM EMOJIS CORRIGIDOS:');
console.log('Escolha uma das opções abaixo:\n');

// Simular um menu com 15 opções
const options = [
  'Suporte Técnico',
  'Vendas', 
  'Financeiro',
  'Cancelamento',
  'Outros',
  'Reclamações',
  'Elogios',
  'Sugestões',
  'Parcerias',
  'Imprensa',
  'Recursos Humanos',
  'Jurídico',
  'Diretoria',
  'Ouvidoria',
  'Emergência'
];

options.forEach((option, index) => {
  const identifier = generateIdentifier(index, 'emojis');
  console.log(`${identifier} - ${option}`);
});

console.log('\n✅ Teste concluído! Verifique se os números acima de 10 estão com dois emojis separados.');
console.log('Exemplo: 11 = 1️⃣1️⃣, 12 = 1️⃣2️⃣, etc.');