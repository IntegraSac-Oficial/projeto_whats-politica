const fs = require('fs');

console.log('=== COMPARAÇÃO ENTRE SISTEMAS ===\n');

console.log('SISTEMA BASE (helpchats21-main):');
console.log('- NÃO possui FlowBuilderHelper.ts');
console.log('- NÃO possui handleFlowExecution');
console.log('- USA handleMessageIntegration para FlowBuilder');
console.log('- FlowBuilder é acionado via integrationId do WhatsApp');
console.log('- Condições para FlowBuilder:');
console.log('  * !ticket.imported');
console.log('  * !msg.key.fromMe');
console.log('  * !ticket.isGroup');
console.log('  * !ticket.queue');
console.log('  * !ticket.user');
console.log('  * !isNil(whatsapp.integrationId)');
console.log('  * !ticket.useIntegration');
console.log('');

console.log('SISTEMA PRODUÇÃO (helpchatsV2-production):');
console.log('- POSSUI FlowBuilderHelper.ts');
console.log('- POSSUI handleFlowExecution');
console.log('- USA handleFlowExecution para FlowBuilder');
console.log('- FlowBuilder é acionado via queue do ticket');
console.log('- Condições para FlowBuilder:');
console.log('  * ticket.queue (OBRIGATÓRIO)');
console.log('  * ticket.queueId (OBRIGATÓRIO)');
console.log('  * !msg.key.fromMe');
console.log('  * !ticket.useIntegration');
console.log('  * !ticket.integrationId');
console.log('');

console.log('=== PROBLEMA IDENTIFICADO ===');
console.log('O sistema de produção exige que o ticket tenha queue/queueId,');
console.log('mas o sistema base funciona sem essa exigência.');
console.log('');
console.log('O sistema base usa whatsapp.integrationId para acionar o FlowBuilder,');
console.log('enquanto o sistema de produção usa ticket.queue/queueId.');
console.log('');

console.log('=== SOLUÇÕES POSSÍVEIS ===');
console.log('1. Modificar wbotMessageListener para usar handleMessageIntegration');
console.log('2. Modificar FlowBuilderHelper para não exigir queue/queueId');
console.log('3. Garantir que todos os tickets tenham queue/queueId automaticamente');
console.log('');

console.log('=== RECOMENDAÇÃO ===');
console.log('Implementar a lógica do sistema base no sistema de produção,');
console.log('usando whatsapp.integrationId em vez de ticket.queue/queueId');