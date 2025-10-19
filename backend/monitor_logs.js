const { spawn } = require('child_process');
const fs = require('fs');

console.log('🔍 MONITORANDO LOGS DO FLOWBUILDER EM TEMPO REAL');
console.log('===============================================');
console.log('Aguardando mensagens do WhatsApp...');
console.log('Pressione Ctrl+C para parar o monitoramento\n');

// Interceptar console.log para capturar logs de debug
const originalLog = console.log;
console.log = function(...args) {
  const message = args.join(' ');
  
  // Filtrar apenas logs relacionados ao FlowBuilder
  if (message.includes('[DEBUG]') || 
      message.includes('handleFlowExecution') || 
      message.includes('FlowBuilder') ||
      message.includes('shouldExecuteFlow') ||
      message.includes('GetActiveFlowService')) {
    
    const timestamp = new Date().toLocaleTimeString();
    originalLog(`[${timestamp}] ${message}`);
    
    // Salvar em arquivo de log também
    fs.appendFileSync('flowbuilder_debug.log', `[${timestamp}] ${message}\n`);
  }
};

// Manter o processo rodando
process.on('SIGINT', () => {
  console.log('\n\n📋 RESUMO DO MONITORAMENTO:');
  console.log('==========================');
  
  if (fs.existsSync('flowbuilder_debug.log')) {
    const logs = fs.readFileSync('flowbuilder_debug.log', 'utf8');
    if (logs.trim()) {
      console.log('✅ Logs capturados:');
      console.log(logs);
    } else {
      console.log('❌ Nenhum log de debug capturado');
      console.log('   Isso indica que handleFlowExecution não está sendo chamado');
    }
  } else {
    console.log('❌ Nenhum log de debug capturado');
  }
  
  process.exit(0);
});

// Manter o processo vivo
setInterval(() => {
  // Verificar se há novos logs
}, 1000);