const { Sequelize } = require('sequelize');

// Configuração do banco
const sequelize = new Sequelize({
  dialect: 'postgres',
  host: 'localhost',
  port: 5432,
  database: 'onticket',
  username: 'onticket',
  password: '123456',
  logging: false
});

async function debugArlyFlow() {
  try {
    console.log('🔍 DEBUG ESPECÍFICO - ARLY E FLOW 6\n');

    // 1. Verificar contato Arly
    console.log('1️⃣ CONTATO ARLY:');
    const arly = await sequelize.query(`
      SELECT 
        id,
        name,
        number,
        "remoteJid",
        "companyId"
      FROM "Contacts"
      WHERE name ILIKE '%arly%' OR number LIKE '%557592314744%'
      ORDER BY "updatedAt" DESC
    `, { type: Sequelize.QueryTypes.SELECT });

    if (arly.length > 0) {
      arly.forEach(contact => {
        console.log(`👤 Contato ${contact.id}: ${contact.name} (${contact.number})`);
        console.log(`   RemoteJid: ${contact.remoteJid || 'NENHUM'}`);
        console.log(`   Company: ${contact.companyId}`);
      });
    } else {
      console.log('❌ Nenhum contato Arly encontrado');
    }

    // 2. Verificar tickets do Arly
    console.log('\n2️⃣ TICKETS DO ARLY:');
    const ticketsArly = await sequelize.query(`
      SELECT 
        t.id,
        t.status,
        t."userId",
        t."queueId",
        t."whatsappId",
        t."amountUsedBotQueues",
        t."useIntegration",
        t."integrationId",
        t."createdAt",
        t."updatedAt",
        c.name as contact_name,
        w.name as whatsapp_name,
        w.status as whatsapp_status
      FROM "Tickets" t
      JOIN "Contacts" c ON t."contactId" = c.id
      LEFT JOIN "Whatsapps" w ON t."whatsappId" = w.id
      WHERE c.name ILIKE '%arly%' OR c.number LIKE '%557592314744%'
      ORDER BY t."updatedAt" DESC
      LIMIT 5
    `, { type: Sequelize.QueryTypes.SELECT });

    ticketsArly.forEach(ticket => {
      console.log(`🎫 Ticket ${ticket.id}: ${ticket.contact_name}`);
      console.log(`   Status: ${ticket.status}`);
      console.log(`   Usuário: ${ticket.userId || 'SEM USUÁRIO'}`);
      console.log(`   Fila: ${ticket.queueId || 'SEM FILA'}`);
      console.log(`   WhatsApp: ${ticket.whatsapp_name} (${ticket.whatsapp_status})`);
      console.log(`   Bot Queues: ${ticket.amountUsedBotQueues}`);
      console.log(`   Integração: ${ticket.useIntegration ? 'SIM' : 'NÃO'}`);
      console.log(`   Criado: ${new Date(ticket.createdAt).toLocaleString('pt-BR')}`);
      console.log(`   Atualizado: ${new Date(ticket.updatedAt).toLocaleString('pt-BR')}`);
      
      // Verificar condições para FlowBuilder
      const podeExecutar = !ticket.useIntegration && !ticket.integrationId && !ticket.userId;
      console.log(`   🎯 PODE EXECUTAR FLOWBUILDER: ${podeExecutar ? '✅ SIM' : '❌ NÃO'}`);
      console.log('');
    });

    // 3. Verificar mensagens recentes do Arly
    console.log('\n3️⃣ MENSAGENS RECENTES DO ARLY:');
    const mensagensArly = await sequelize.query(`
      SELECT 
        m.id,
        m.body,
        m."fromMe",
        m."ticketId",
        m."createdAt",
        t.status as ticket_status,
        t."userId" as ticket_user
      FROM "Messages" m
      JOIN "Tickets" t ON m."ticketId" = t.id
      JOIN "Contacts" c ON t."contactId" = c.id
      WHERE (c.name ILIKE '%arly%' OR c.number LIKE '%557592314744%')
      ORDER BY m."createdAt" DESC
      LIMIT 10
    `, { type: Sequelize.QueryTypes.SELECT });

    mensagensArly.forEach(msg => {
      console.log(`💬 Mensagem ${msg.id} (Ticket ${msg.ticketId}):`);
      console.log(`   De mim: ${msg.fromMe ? 'SIM' : 'NÃO'}`);
      console.log(`   Corpo: "${msg.body}"`);
      console.log(`   Ticket Status: ${msg.ticket_status}`);
      console.log(`   Ticket User: ${msg.ticket_user || 'SEM USUÁRIO'}`);
      console.log(`   Data: ${new Date(msg.createdAt).toLocaleString('pt-BR')}`);
      console.log('');
    });

    // 4. Analisar Flow 6 especificamente
    console.log('\n4️⃣ ANÁLISE DO FLOW 6:');
    const flow6 = await sequelize.query(`
      SELECT 
        id,
        name,
        active,
        "triggerType",
        "triggerKeywords",
        "triggerQueues",
        "triggerTags",
        "triggerSchedule",
        priority,
        flow,
        variables
      FROM "FlowBuilders"
      WHERE id = 6 AND "companyId" = 1
    `, { type: Sequelize.QueryTypes.SELECT });

    if (flow6.length > 0) {
      const flow = flow6[0];
      console.log(`🔄 Flow ${flow.id}: ${flow.name}`);
      console.log(`   Ativo: ${flow.active ? 'SIM' : 'NÃO'}`);
      console.log(`   Tipo: ${flow.triggerType || 'all'}`);
      console.log(`   Prioridade: ${flow.priority}`);
      
      try {
        const flowData = JSON.parse(flow.flow);
        console.log(`   Nodes: ${flowData.nodes ? flowData.nodes.length : 0}`);
        console.log(`   Connections: ${flowData.connections ? flowData.connections.length : 0}`);
        
        if (flowData.nodes) {
          console.log('\n   📋 NODES DO FLOW:');
          flowData.nodes.forEach(node => {
            console.log(`      ${node.type} (${node.id}): ${node.data?.message || node.data?.value || 'sem dados'}`);
          });
        }
        
        if (flowData.connections) {
          console.log('\n   🔗 CONEXÕES:');
          flowData.connections.forEach(conn => {
            console.log(`      ${conn.source} → ${conn.target}`);
          });
        }
      } catch (e) {
        console.log(`   ❌ Erro ao parsear flow: ${e.message}`);
      }
      
      try {
        const variables = JSON.parse(flow.variables || '{}');
        console.log(`   Variáveis: ${Object.keys(variables).length} definidas`);
      } catch (e) {
        console.log(`   ❌ Erro ao parsear variáveis: ${e.message}`);
      }
    } else {
      console.log('❌ Flow 6 não encontrado');
    }

    // 5. Verificar execuções de flow do Arly
    console.log('\n5️⃣ EXECUÇÕES DE FLOW DO ARLY:');
    const execucoesArly = await sequelize.query(`
      SELECT 
        fe.id,
        fe."flowBuilderId",
        fe."ticketId",
        fe.status,
        fe."createdAt",
        fb.name as flow_name,
        t.id as ticket_id
      FROM "FlowExecutions" fe
      LEFT JOIN "FlowBuilders" fb ON fe."flowBuilderId" = fb.id
      LEFT JOIN "Tickets" t ON fe."ticketId" = t.id
      LEFT JOIN "Contacts" c ON t."contactId" = c.id
      WHERE (c.name ILIKE '%arly%' OR c.number LIKE '%557592314744%')
      ORDER BY fe."createdAt" DESC
      LIMIT 10
    `, { type: Sequelize.QueryTypes.SELECT });

    if (execucoesArly.length > 0) {
      execucoesArly.forEach(exec => {
        console.log(`⚡ Execução ${exec.id}: Flow "${exec.flow_name}" (ID ${exec.flowBuilderId})`);
        console.log(`   Ticket: ${exec.ticketId}, Status: ${exec.status}`);
        console.log(`   Data: ${new Date(exec.createdAt).toLocaleString('pt-BR')}`);
      });
    } else {
      console.log('❌ Nenhuma execução de flow encontrada para Arly');
    }

    console.log('\n🎯 DIAGNÓSTICO:');
    console.log('Se Arly enviou "oi" e nada aconteceu, verifique:');
    console.log('1. Se a mensagem chegou no banco (seção 3)');
    console.log('2. Se o ticket foi criado sem usuário e sem integração (seção 2)');
    console.log('3. Se o Flow 6 está ativo e bem estruturado (seção 4)');
    console.log('4. Se houve tentativa de execução (seção 5)');
    console.log('5. Se o backend está processando mensagens (logs do npm run dev)');

  } catch (error) {
    console.error('❌ Erro no debug:', error);
  } finally {
    await sequelize.close();
  }
}

debugArlyFlow();