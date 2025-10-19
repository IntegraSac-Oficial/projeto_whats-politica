const { Sequelize } = require('sequelize');
const config = require('./dist/config/database.js');

const sequelize = new Sequelize(config);

async function investigacaoDetalhada() {
  try {
    console.log('🔍 === INVESTIGAÇÃO MINUCIOSA DO FLOWBUILDER ===\n');
    
    // 1. VERIFICAR TODOS OS FLOWS (ATIVOS E INATIVOS)
    console.log('1. 📊 ANÁLISE COMPLETA DOS FLOWS...');
    const allFlows = await sequelize.query(
      'SELECT * FROM "FlowBuilders" ORDER BY "createdAt" DESC',
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    console.log(`Total de flows encontrados: ${allFlows.length}`);
    
    if (allFlows.length === 0) {
      console.log('❌ NENHUM FLOW ENCONTRADO NO BANCO!');
      return;
    }
    
    allFlows.forEach((flow, index) => {
      console.log(`\n--- FLOW ${index + 1} ---`);
      console.log(`ID: ${flow.id}`);
      console.log(`Nome: ${flow.name}`);
      console.log(`Ativo: ${flow.active ? '✅ SIM' : '❌ NÃO'}`);
      console.log(`Empresa: ${flow.companyId}`);
      console.log(`Usuário: ${flow.userId}`);
      console.log(`Criado em: ${flow.createdAt}`);
      console.log(`Atualizado em: ${flow.updatedAt}`);
      
      // Analisar triggers
      console.log(`Tipo de Trigger: ${flow.triggerType || 'Não definido'}`);
      console.log(`Keywords: ${flow.triggerKeywords || 'Nenhuma'}`);
      console.log(`Filas: ${flow.triggerQueues || 'Nenhuma'}`);
      console.log(`Tags: ${flow.triggerTags || 'Nenhuma'}`);
      console.log(`Schedule: ${flow.triggerSchedule || 'Nenhum'}`);
      console.log(`Prioridade: ${flow.priority || 'Não definida'}`);
      
      // Analisar estrutura do flow
      try {
        const flowData = JSON.parse(flow.flow || '{}');
        const nodes = flowData.nodes || [];
        const edges = flowData.edges || [];
        console.log(`Nodes: ${nodes.length}`);
        console.log(`Conexões: ${edges.length}`);
        
        if (nodes.length > 0) {
          console.log(`Tipos de nodes: ${[...new Set(nodes.map(n => n.type))].join(', ')}`);
        }
      } catch (e) {
        console.log(`❌ Erro ao parsear estrutura do flow: ${e.message}`);
      }
      
      // Analisar variáveis
      try {
        const variables = JSON.parse(flow.variables || '{}');
        console.log(`Variáveis: ${Object.keys(variables).length}`);
      } catch (e) {
        console.log(`❌ Erro ao parsear variáveis: ${e.message}`);
      }
    });
    
    // 2. VERIFICAR EXECUÇÕES
    console.log('\n\n2. 📈 ANÁLISE DE EXECUÇÕES...');
    const executions = await sequelize.query(
      `SELECT fe.*, fb.name as flow_name 
       FROM "FlowExecutions" fe 
       LEFT JOIN "FlowBuilders" fb ON fe."flowBuilderId" = fb.id 
       ORDER BY fe."createdAt" DESC 
       LIMIT 20`,
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    console.log(`Total de execuções encontradas: ${executions.length}`);
    
    if (executions.length === 0) {
      console.log('❌ NENHUMA EXECUÇÃO REGISTRADA!');
      console.log('   Isso confirma que o FlowBuilder não está sendo acionado.');
    } else {
      executions.forEach((exec, index) => {
        console.log(`\n--- EXECUÇÃO ${index + 1} ---`);
        console.log(`ID: ${exec.id}`);
        console.log(`Flow: ${exec.flow_name} (ID: ${exec.flowBuilderId})`);
        console.log(`Ticket: ${exec.ticketId}`);
        console.log(`Status: ${exec.status}`);
        console.log(`Node Atual: ${exec.currentNodeId}`);
        console.log(`Última Execução: ${exec.lastExecutedAt}`);
        console.log(`Completado em: ${exec.completedAt}`);
        console.log(`Erro: ${exec.errorMessage || 'Nenhum'}`);
        console.log(`Criado: ${exec.createdAt}`);
        console.log(`Atualizado: ${exec.updatedAt}`);
      });
    }
    
    // 3. VERIFICAR INTEGRAÇÃO WHATSAPP
    console.log('\n\n3. 🔗 VERIFICAÇÃO DE INTEGRAÇÃO WHATSAPP...');
    const whatsappConnections = await sequelize.query(
      'SELECT id, name, "integrationId", status FROM "Whatsapps"',
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    const flowBuilderIntegration = await sequelize.query(
      'SELECT * FROM "QueueIntegrations" WHERE type = \'flowbuilder\'',
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    console.log(`Conexões WhatsApp: ${whatsappConnections.length}`);
    console.log(`Integração FlowBuilder: ${flowBuilderIntegration.length > 0 ? 'ENCONTRADA' : 'NÃO ENCONTRADA'}`);
    
    if (flowBuilderIntegration.length > 0) {
      const integrationId = flowBuilderIntegration[0].id;
      const connectedWhatsapps = whatsappConnections.filter(w => w.integrationId === integrationId);
      
      console.log(`\nConexões vinculadas ao FlowBuilder: ${connectedWhatsapps.length}`);
      connectedWhatsapps.forEach(conn => {
        console.log(`  - ${conn.name} (ID: ${conn.id}, Status: ${conn.status})`);
      });
    }
    
    // 4. VERIFICAR MENSAGENS RECENTES E TICKETS
    console.log('\n\n4. 💬 ANÁLISE DE MENSAGENS RECENTES...');
    const recentMessages = await sequelize.query(
      `SELECT m.id, m.body, m."fromMe", m."createdAt", 
              t.id as ticket_id, t.status as ticket_status,
              c.name as contact_name, c.number,
              w.name as whatsapp_name, w."integrationId"
       FROM "Messages" m
       LEFT JOIN "Tickets" t ON m."ticketId" = t.id
       LEFT JOIN "Contacts" c ON t."contactId" = c.id
       LEFT JOIN "Whatsapps" w ON t."whatsappId" = w.id
       WHERE m."fromMe" = false 
       ORDER BY m."createdAt" DESC 
       LIMIT 10`,
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    console.log(`Mensagens recentes recebidas: ${recentMessages.length}`);
    
    recentMessages.forEach((msg, index) => {
      console.log(`\n--- MENSAGEM ${index + 1} ---`);
      console.log(`Conteúdo: "${msg.body}"`);
      console.log(`De: ${msg.contact_name} (${msg.number})`);
      console.log(`WhatsApp: ${msg.whatsapp_name} (IntegrationId: ${msg.integrationId})`);
      console.log(`Ticket: ${msg.ticket_id} (Status: ${msg.ticket_status})`);
      console.log(`Data: ${msg.createdAt}`);
      
      // Verificar se deveria ter acionado algum flow
      const activeFlows = allFlows.filter(f => f.active);
      let shouldHaveTriggered = false;
      
      activeFlows.forEach(flow => {
        if (flow.triggerType === 'keyword' && flow.triggerKeywords) {
          try {
            const keywords = JSON.parse(flow.triggerKeywords);
            const messageBody = (msg.body || '').toLowerCase();
            
            const matches = keywords.some(keyword => 
              messageBody.includes(keyword.toLowerCase())
            );
            
            if (matches) {
              console.log(`  🔥 DEVERIA TER ACIONADO: Flow "${flow.name}" (keywords: ${flow.triggerKeywords})`);
              shouldHaveTriggered = true;
            }
          } catch (e) {
            // Ignore parsing errors
          }
        } else if (flow.triggerType === 'all') {
          console.log(`  🔥 DEVERIA TER ACIONADO: Flow "${flow.name}" (trigger: all)`);
          shouldHaveTriggered = true;
        }
      });
      
      if (!shouldHaveTriggered) {
        console.log(`  ✅ Nenhum flow deveria ter sido acionado para esta mensagem`);
      }
    });
    
    // 5. VERIFICAR ESTRUTURA DO CÓDIGO
    console.log('\n\n5. 🔧 VERIFICAÇÃO DE INTEGRAÇÃO NO CÓDIGO...');
    
    // Verificar se FlowBuilderHelper existe
    const fs = require('fs');
    const path = require('path');
    
    const helperPath = path.join(__dirname, 'src', 'helpers', 'FlowBuilderHelper.ts');
    const listenerPath = path.join(__dirname, 'src', 'services', 'WbotServices', 'wbotMessageListener.ts');
    
    console.log(`FlowBuilderHelper existe: ${fs.existsSync(helperPath) ? '✅ SIM' : '❌ NÃO'}`);
    console.log(`wbotMessageListener existe: ${fs.existsSync(listenerPath) ? '✅ SIM' : '❌ NÃO'}`);
    
    if (fs.existsSync(listenerPath)) {
      const listenerContent = fs.readFileSync(listenerPath, 'utf8');
      const hasFlowBuilderImport = listenerContent.includes('FlowBuilderHelper') || listenerContent.includes('handleFlowExecution');
      console.log(`wbotMessageListener integrado com FlowBuilder: ${hasFlowBuilderImport ? '✅ SIM' : '❌ NÃO'}`);
      
      if (!hasFlowBuilderImport) {
        console.log('❌ PROBLEMA ENCONTRADO: wbotMessageListener não está integrado com FlowBuilder!');
      }
    }
    
    // 6. RESUMO E DIAGNÓSTICO
    console.log('\n\n6. 🎯 DIAGNÓSTICO FINAL...');
    
    const activeFlows = allFlows.filter(f => f.active);
    const hasActiveFlows = activeFlows.length > 0;
    const hasExecutions = executions.length > 0;
    const hasIntegration = flowBuilderIntegration.length > 0;
    const hasConnectedWhatsapp = whatsappConnections.some(w => w.integrationId === (flowBuilderIntegration[0]?.id));
    
    console.log('\n=== CHECKLIST DE DIAGNÓSTICO ===');
    console.log(`✅ Flows criados: ${allFlows.length > 0 ? 'SIM' : 'NÃO'}`);
    console.log(`✅ Flows ativos: ${hasActiveFlows ? 'SIM' : 'NÃO'} (${activeFlows.length})`);
    console.log(`✅ Integração FlowBuilder: ${hasIntegration ? 'SIM' : 'NÃO'}`);
    console.log(`✅ WhatsApp conectado: ${hasConnectedWhatsapp ? 'SIM' : 'NÃO'}`);
    console.log(`❌ Execuções registradas: ${hasExecutions ? 'SIM' : 'NÃO'}`);
    
    if (hasActiveFlows && hasIntegration && hasConnectedWhatsapp && !hasExecutions) {
      console.log('\n🔍 POSSÍVEIS CAUSAS DO PROBLEMA:');
      console.log('1. ❌ wbotMessageListener não está chamando FlowBuilderHelper');
      console.log('2. ❌ Erro na lógica de matching de triggers');
      console.log('3. ❌ Problema na criação de FlowExecution');
      console.log('4. ❌ Erro silencioso durante execução');
      console.log('5. ❌ Backend não está processando mensagens do WhatsApp');
    }
    
  } catch (error) {
    console.error('❌ Erro na investigação:', error);
  } finally {
    await sequelize.close();
  }
}

investigacaoDetalhada();