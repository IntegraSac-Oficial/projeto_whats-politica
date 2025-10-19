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

async function diagnosticoChatbot() {
  try {
    console.log('🔍 DIAGNÓSTICO COMPLETO DO CHATBOT\n');

    // 1. Verificar tickets recentes
    console.log('1️⃣ TICKETS RECENTES:');
    const tickets = await sequelize.query(`
      SELECT 
        t.id,
        t.status,
        t."userId",
        t."queueId",
        t."contactId",
        t."whatsappId",
        t."amountUsedBotQueues",
        t."useIntegration",
        t."integrationId",
        c.name as contact_name,
        c.number as contact_number,
        q.name as queue_name,
        u.name as user_name,
        w.name as whatsapp_name,
        w.status as whatsapp_status
      FROM "Tickets" t
      LEFT JOIN "Contacts" c ON t."contactId" = c.id
      LEFT JOIN "Queues" q ON t."queueId" = q.id
      LEFT JOIN "Users" u ON t."userId" = u.id
      LEFT JOIN "Whatsapps" w ON t."whatsappId" = w.id
      WHERE t."companyId" = 1
      ORDER BY t."updatedAt" DESC
      LIMIT 10
    `, { type: Sequelize.QueryTypes.SELECT });

    tickets.forEach(ticket => {
      console.log(`📋 Ticket ${ticket.id}:`);
      console.log(`   Status: ${ticket.status}`);
      console.log(`   Usuário: ${ticket.user_name || 'SEM USUÁRIO'}`);
      console.log(`   Fila: ${ticket.queue_name || 'SEM FILA'}`);
      console.log(`   Contato: ${ticket.contact_name} (${ticket.contact_number})`);
      console.log(`   WhatsApp: ${ticket.whatsapp_name} (${ticket.whatsapp_status})`);
      console.log(`   Bot Queues: ${ticket.amountUsedBotQueues}`);
      console.log(`   Integração: ${ticket.useIntegration ? 'SIM' : 'NÃO'}`);
      console.log(`   Integration ID: ${ticket.integrationId || 'NENHUMA'}`);
      
      // Análise das condições
      const temFila = !!ticket.queueId;
      const temUsuario = !!ticket.userId;
      const temIntegracao = ticket.useIntegration || ticket.integrationId;
      const whatsappConectado = ticket.whatsapp_status === 'CONNECTED';
      
      console.log(`   ✅ Condições para chatbot:`);
      console.log(`      - Tem fila: ${temFila ? '✅' : '❌'}`);
      console.log(`      - Sem usuário: ${!temUsuario ? '✅' : '❌'}`);
      console.log(`      - Sem integração: ${!temIntegracao ? '✅' : '❌'}`);
      console.log(`      - WhatsApp conectado: ${whatsappConectado ? '✅' : '❌'}`);
      
      const podeExecutarChatbot = temFila && !temUsuario && !temIntegracao && whatsappConectado;
      console.log(`   🎯 PODE EXECUTAR CHATBOT: ${podeExecutarChatbot ? '✅ SIM' : '❌ NÃO'}`);
      console.log('');
    });

    // 2. Verificar filas e chatbots
    console.log('\n2️⃣ FILAS E CHATBOTS:');
    const filas = await sequelize.query(`
      SELECT 
        q.id,
        q.name,
        q.chatbots,
        q."companyId"
      FROM "Queues" q
      WHERE q."companyId" = 1
      ORDER BY q.id
    `, { type: Sequelize.QueryTypes.SELECT });

    filas.forEach(fila => {
      console.log(`🎯 Fila ${fila.id}: ${fila.name}`);
      try {
        const chatbots = JSON.parse(fila.chatbots || '[]');
        console.log(`   Chatbots: ${chatbots.length > 0 ? chatbots.length + ' configurados' : 'NENHUM'}`);
        if (chatbots.length > 0) {
          chatbots.forEach((bot, idx) => {
            console.log(`     ${idx + 1}. ${bot.name || 'Sem nome'} (${bot.option || 'sem opção'})`);
          });
        }
      } catch (e) {
        console.log(`   ❌ Erro ao parsear chatbots: ${e.message}`);
      }
      console.log('');
    });

    // 3. Verificar FlowBuilders ativos
    console.log('\n3️⃣ FLOWBUILDERS ATIVOS:');
    const flows = await sequelize.query(`
      SELECT 
        id,
        name,
        active,
        "triggerType",
        "triggerKeywords",
        "triggerQueues",
        "triggerTags",
        "triggerSchedule",
        priority
      FROM "FlowBuilders"
      WHERE "companyId" = 1 AND active = true
      ORDER BY priority DESC, id
    `, { type: Sequelize.QueryTypes.SELECT });

    flows.forEach(flow => {
      console.log(`🔄 Flow ${flow.id}: ${flow.name}`);
      console.log(`   Tipo: ${flow.triggerType || 'all'}`);
      console.log(`   Prioridade: ${flow.priority}`);
      console.log(`   Keywords: ${flow.triggerKeywords || 'NENHUMA'}`);
      console.log(`   Queues: ${flow.triggerQueues || 'NENHUMA'}`);
      console.log(`   Tags: ${flow.triggerTags || 'NENHUMA'}`);
      console.log(`   Schedule: ${flow.triggerSchedule || 'NENHUMA'}`);
      console.log('');
    });

    // 4. Verificar mensagens recentes
    console.log('\n4️⃣ MENSAGENS RECENTES:');
    const mensagens = await sequelize.query(`
      SELECT 
        m.id,
        m.body,
        m.fromMe,
        m."ticketId",
        m."createdAt",
        t.status as ticket_status,
        t."userId" as ticket_user,
        t."queueId" as ticket_queue
      FROM "Messages" m
      JOIN "Tickets" t ON m."ticketId" = t.id
      WHERE t."companyId" = 1
      ORDER BY m."createdAt" DESC
      LIMIT 20
    `, { type: Sequelize.QueryTypes.SELECT });

    mensagens.forEach(msg => {
      console.log(`💬 Mensagem ${msg.id} (Ticket ${msg.ticketId}):`);
      console.log(`   De mim: ${msg.fromMe ? 'SIM' : 'NÃO'}`);
      console.log(`   Corpo: "${msg.body.substring(0, 50)}${msg.body.length > 50 ? '...' : ''}"`);
      console.log(`   Ticket Status: ${msg.ticket_status}`);
      console.log(`   Ticket User: ${msg.ticket_user || 'SEM USUÁRIO'}`);
      console.log(`   Ticket Queue: ${msg.ticket_queue || 'SEM FILA'}`);
      console.log(`   Data: ${new Date(msg.createdAt).toLocaleString('pt-BR')}`);
      console.log('');
    });

    // 5. Verificar conexões WhatsApp
    console.log('\n5️⃣ CONEXÕES WHATSAPP:');
    const whatsapps = await sequelize.query(`
      SELECT 
        id,
        name,
        status,
        "queueIds",
        "flowIdWelcome",
        "flowIdNotPhrase"
      FROM "Whatsapps"
      WHERE "companyId" = 1
      ORDER BY id
    `, { type: Sequelize.QueryTypes.SELECT });

    whatsapps.forEach(wa => {
      console.log(`📱 WhatsApp ${wa.id}: ${wa.name}`);
      console.log(`   Status: ${wa.status}`);
      console.log(`   Filas: ${wa.queueIds || 'NENHUMA'}`);
      console.log(`   Flow Welcome: ${wa.flowIdWelcome || 'NENHUM'}`);
      console.log(`   Flow Not Phrase: ${wa.flowIdNotPhrase || 'NENHUM'}`);
      console.log('');
    });

    console.log('\n🎯 RESUMO DO DIAGNÓSTICO:');
    console.log('Para o chatbot funcionar, é necessário:');
    console.log('1. Ticket com fila (queueId)');
    console.log('2. Ticket sem usuário atribuído (userId = null)');
    console.log('3. Ticket sem integração (useIntegration = false, integrationId = null)');
    console.log('4. WhatsApp conectado (status = CONNECTED)');
    console.log('5. Fila com chatbots configurados OU FlowBuilder ativo');
    console.log('\nVerifique os logs acima para identificar qual condição não está sendo atendida.');

  } catch (error) {
    console.error('❌ Erro no diagnóstico:', error);
  } finally {
    await sequelize.close();
  }
}

diagnosticoChatbot();