const fs = require('fs');
const path = require('path');

// Caminho para o FlowBuilderHelper
const helperPath = path.join(__dirname, 'src', 'helpers', 'FlowBuilderHelper.ts');

// Backup do arquivo original
const backupPath = helperPath + '.backup';

console.log('🔧 ADICIONANDO LOGS DE DEBUG NO FLOWBUILDER');
console.log('==========================================\n');

try {
  // Fazer backup do arquivo original
  const originalContent = fs.readFileSync(helperPath, 'utf8');
  fs.writeFileSync(backupPath, originalContent);
  console.log('✅ Backup criado:', backupPath);

  // Adicionar logs de debug
  const debugContent = originalContent.replace(
    'export const handleFlowExecution = async ({',
    `export const handleFlowExecution = async ({`
  ).replace(
    'try {',
    `try {
    console.log('🚀 [DEBUG] handleFlowExecution CHAMADO:', {
      ticketId: ticket.id,
      contactId: contact.id,
      message: message?.substring(0, 50),
      companyId,
      whatsappId,
      isFirstMessage
    });`
  ).replace(
    'if (!shouldExecuteFlow(ticket)) {',
    `console.log('🔍 [DEBUG] Verificando shouldExecuteFlow para ticket:', {
      ticketId: ticket.id,
      status: ticket.status,
      userId: ticket.userId,
      queueId: ticket.queueId
    });
    
    if (!shouldExecuteFlow(ticket)) {
      console.log('❌ [DEBUG] shouldExecuteFlow retornou FALSE');`
  ).replace(
    'if (!flowToExecute) {',
    `console.log('🔍 [DEBUG] Flow selecionado:', flowToExecute ? {
      id: flowToExecute.id,
      name: flowToExecute.name,
      triggerType: flowToExecute.triggerType
    } : 'NENHUM');
    
    if (!flowToExecute) {`
  ).replace(
    'logger.info(`Executing flow ${flowToExecute.id} for ticket ${ticket.id}`);',
    `logger.info(\`Executing flow \${flowToExecute.id} for ticket \${ticket.id}\`);
    console.log('🎯 [DEBUG] EXECUTANDO FLOW:', {
      flowId: flowToExecute.id,
      flowName: flowToExecute.name,
      ticketId: ticket.id
    });`
  ).replace(
    'return true;',
    `console.log('✅ [DEBUG] Flow executado com SUCESSO');
    return true;`
  ).replace(
    'logger.error(`Error in handleFlowExecution: ${error}`);',
    `logger.error(\`Error in handleFlowExecution: \${error}\`);
    console.log('❌ [DEBUG] ERRO em handleFlowExecution:', error);`
  );

  // Salvar arquivo com debug
  fs.writeFileSync(helperPath, debugContent);
  console.log('✅ Logs de debug adicionados ao FlowBuilderHelper');

  console.log('\n📋 INSTRUÇÕES:');
  console.log('1. Agora envie uma mensagem no WhatsApp');
  console.log('2. Observe os logs no terminal do backend');
  console.log('3. Para remover os logs de debug, execute: node remove_debug_flowbuilder.js');

} catch (error) {
  console.error('❌ Erro ao adicionar logs de debug:', error);
}