const { Sequelize } = require('sequelize');
const config = require('./dist/config/database.js');

const sequelize = new Sequelize(config);

async function testFlowBuilder() {
  try {
    console.log('=== TESTE COMPLETO DO FLOWBUILDER ===\n');
    
    // 1. Verificar se existe algum flow ativo
    console.log('1. Verificando flows ativos...');
    const activeFlows = await sequelize.query(
      'SELECT * FROM "FlowBuilders" WHERE active = true',
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    if (activeFlows.length === 0) {
      console.log('❌ PROBLEMA: Não há flows ativos no sistema!');
      console.log('\n📋 SOLUÇÃO:');
      console.log('   1. Acesse o FlowBuilder no frontend');
      console.log('   2. Crie um flow ou ative um existente');
      console.log('   3. Configure triggers (keywords, filas, etc.)');
      return;
    }
    
    console.log(`✅ Encontrados ${activeFlows.length} flows ativos:`);
    activeFlows.forEach(flow => {
      console.log(`   - ID: ${flow.id}, Nome: ${flow.name}`);
      console.log(`     Triggers: ${flow.triggerType || 'Não configurado'}`);
      console.log(`     Keywords: ${flow.triggerKeywords || 'Nenhuma'}`);
    });
    
    // 2. Verificar execuções recentes
    console.log('\n2. Verificando execuções recentes...');
    const recentExecutions = await sequelize.query(
      `SELECT fe.*, fb.name as flow_name, t.id as ticket_id 
       FROM "FlowExecutions" fe 
       LEFT JOIN "FlowBuilders" fb ON fe."flowId" = fb.id 
       LEFT JOIN "Tickets" t ON fe."ticketId" = t.id 
       ORDER BY fe."createdAt" DESC 
       LIMIT 10`,
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    if (recentExecutions.length === 0) {
      console.log('❌ Nenhuma execução de flow encontrada!');
      console.log('   Isso indica que o FlowBuilder não está sendo acionado.');
    } else {
      console.log(`✅ Encontradas ${recentExecutions.length} execuções recentes:`);
      recentExecutions.forEach(exec => {
        console.log(`   - Flow: ${exec.flow_name} (ID: ${exec.flowId})`);
        console.log(`     Status: ${exec.status}, Ticket: ${exec.ticket_id}`);
        console.log(`     Data: ${exec.createdAt}`);
      });
    }
    
    // 3. Verificar tickets recentes
    console.log('\n3. Verificando tickets recentes...');
    const recentTickets = await sequelize.query(
      `SELECT t.id, t.status, c.name as contact_name, c.number, w.name as whatsapp_name
       FROM "Tickets" t
       LEFT JOIN "Contacts" c ON t."contactId" = c.id
       LEFT JOIN "Whatsapps" w ON t."whatsappId" = w.id
       WHERE t."companyId" = 1
       ORDER BY t."createdAt" DESC
       LIMIT 5`,
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    console.log(`Tickets recentes (últimos 5):`);
    recentTickets.forEach(ticket => {
      console.log(`   - Ticket ${ticket.id}: ${ticket.contact_name} (${ticket.number})`);
      console.log(`     WhatsApp: ${ticket.whatsapp_name}, Status: ${ticket.status}`);
    });
    
    // 4. Verificar mensagens recentes
    console.log('\n4. Verificando mensagens recentes...');
    const recentMessages = await sequelize.query(
      `SELECT m.id, m.body, m."fromMe", t.id as ticket_id, c.name as contact_name
       FROM "Messages" m
       LEFT JOIN "Tickets" t ON m."ticketId" = t.id
       LEFT JOIN "Contacts" c ON t."contactId" = c.id
       WHERE t."companyId" = 1 AND m."fromMe" = false
       ORDER BY m."createdAt" DESC
       LIMIT 5`,
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    console.log(`Mensagens recentes recebidas (últimas 5):`);
    recentMessages.forEach(msg => {
      console.log(`   - Ticket ${msg.ticket_id}: "${msg.body}"`);
      console.log(`     De: ${msg.contact_name}`);
    });
    
    // 5. Teste de matching de keywords
    console.log('\n5. Testando matching de keywords...');
    const flowsWithKeywords = activeFlows.filter(flow => flow.triggerKeywords);
    
    if (flowsWithKeywords.length === 0) {
      console.log('❌ Nenhum flow tem keywords configuradas!');
      console.log('   Configure keywords nos seus flows para acionamento automático.');
    } else {
      console.log('✅ Flows com keywords configuradas:');
      flowsWithKeywords.forEach(flow => {
        console.log(`   - Flow "${flow.name}": ${flow.triggerKeywords}`);
      });
      
      // Testar com mensagens recentes
      if (recentMessages.length > 0) {
        console.log('\n   Testando se alguma mensagem recente deveria ter acionado um flow:');
        recentMessages.forEach(msg => {
          flowsWithKeywords.forEach(flow => {
            try {
              const keywords = JSON.parse(flow.triggerKeywords || '[]');
              const messageBody = (msg.body || '').toLowerCase();
              
              const shouldTrigger = keywords.some(keyword => 
                messageBody.includes(keyword.toLowerCase())
              );
              
              if (shouldTrigger) {
                console.log(`   🔥 MATCH! Mensagem "${msg.body}" deveria ter acionado flow "${flow.name}"`);
              }
            } catch (e) {
              console.log(`   ⚠️  Erro ao parsear keywords do flow ${flow.name}`);
            }
          });
        });
      }
    }
    
    // 6. Diagnóstico final
    console.log('\n=== DIAGNÓSTICO FINAL ===');
    
    const hasActiveFlows = activeFlows.length > 0;
    const hasRecentExecutions = recentExecutions.length > 0;
    const hasKeywords = flowsWithKeywords.length > 0;
    
    if (hasActiveFlows && hasKeywords && !hasRecentExecutions) {
      console.log('🔍 POSSÍVEL PROBLEMA IDENTIFICADO:');
      console.log('   - ✅ Flows ativos existem');
      console.log('   - ✅ Keywords configuradas');
      console.log('   - ❌ Mas nenhuma execução foi registrada');
      console.log('\n💡 POSSÍVEIS CAUSAS:');
      console.log('   1. FlowBuilder não está integrado ao wbotMessageListener');
      console.log('   2. Erro na lógica de matching de triggers');
      console.log('   3. Problema na criação de FlowExecution');
      console.log('   4. Backend não está processando mensagens corretamente');
    } else if (!hasActiveFlows) {
      console.log('❌ PROBLEMA: Não há flows ativos');
    } else if (!hasKeywords) {
      console.log('❌ PROBLEMA: Flows não têm triggers configurados');
    } else if (hasRecentExecutions) {
      console.log('✅ SISTEMA FUNCIONANDO: Execuções encontradas!');
    }
    
  } catch (error) {
    console.error('Erro no teste:', error);
  } finally {
    await sequelize.close();
  }
}

testFlowBuilder();