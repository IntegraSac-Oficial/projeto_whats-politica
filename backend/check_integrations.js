const { Sequelize } = require('sequelize');
const config = require('./dist/config/database.js');

const sequelize = new Sequelize(config);

async function checkIntegrations() {
  try {
    console.log('=== DIAGNÓSTICO COMPLETO FLOWBUILDER ===\n');
    
    // 1. Verificar integração FlowBuilder
    console.log('1. Verificando integração FlowBuilder...');
    const flowbuilderIntegration = await sequelize.query(
      'SELECT * FROM "QueueIntegrations" WHERE type = \'flowbuilder\'',
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    if (flowbuilderIntegration.length > 0) {
      console.log('✅ Integração FlowBuilder encontrada:');
      console.log(`   - ID: ${flowbuilderIntegration[0].id}`);
      console.log(`   - Nome: ${flowbuilderIntegration[0].name}`);
      console.log(`   - Tipo: ${flowbuilderIntegration[0].type}`);
    } else {
      console.log('❌ Nenhuma integração FlowBuilder encontrada');
      return;
    }
    
    // 2. Verificar conexões WhatsApp
    console.log('\n2. Verificando conexões WhatsApp...');
    const whatsappConnections = await sequelize.query(
      'SELECT id, name, "integrationId" FROM "Whatsapps"',
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    console.log(`Conexões WhatsApp encontradas: ${whatsappConnections.length}`);
    whatsappConnections.forEach(conn => {
      console.log(`   - ID: ${conn.id}, Nome: ${conn.name}, IntegrationId: ${conn.integrationId}`);
      if (conn.integrationId === flowbuilderIntegration[0].id) {
        console.log('     ✅ Esta conexão está vinculada ao FlowBuilder!');
      } else if (conn.integrationId === null) {
        console.log('     ❌ Esta conexão NÃO tem integração vinculada');
      } else {
        console.log('     ⚠️  Esta conexão tem outra integração vinculada');
      }
    });
    
    // 3. Verificar filas
    console.log('\n3. Verificando filas...');
    const queues = await sequelize.query(
      'SELECT id, name, "integrationId" FROM "Queues"',
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    console.log(`Filas encontradas: ${queues.length}`);
    queues.forEach(queue => {
      console.log(`   - ID: ${queue.id}, Nome: ${queue.name}, IntegrationId: ${queue.integrationId}`);
      if (queue.integrationId === flowbuilderIntegration[0].id) {
        console.log('     ✅ Esta fila está vinculada ao FlowBuilder!');
      } else if (queue.integrationId === null) {
        console.log('     ❌ Esta fila NÃO tem integração vinculada');
      } else {
        console.log('     ⚠️  Esta fila tem outra integração vinculada');
      }
    });
    
    // 4. Resumo e próximos passos
    console.log('\n=== RESUMO ===');
    const whatsappWithFlowBuilder = whatsappConnections.filter(conn => conn.integrationId === flowbuilderIntegration[0].id);
    const queuesWithFlowBuilder = queues.filter(queue => queue.integrationId === flowbuilderIntegration[0].id);
    
    if (whatsappWithFlowBuilder.length === 0 && queuesWithFlowBuilder.length === 0) {
      console.log('❌ PROBLEMA IDENTIFICADO:');
      console.log('   A integração FlowBuilder existe, mas não está vinculada a nenhuma conexão WhatsApp ou fila.');
      console.log('\n📋 PRÓXIMOS PASSOS:');
      console.log('   1. Vá em Conexões > Editar sua conexão WhatsApp');
      console.log('   2. Clique na aba "INTEGRAÇÕES"');
      console.log('   3. Selecione a integração "flow" no dropdown');
      console.log('   4. Salve a configuração');
    } else {
      console.log('✅ FlowBuilder configurado corretamente!');
    }
    
  } catch (error) {
    console.error('Erro:', error);
  } finally {
    await sequelize.close();
  }
}

checkIntegrations();