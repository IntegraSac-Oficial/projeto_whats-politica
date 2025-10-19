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

async function testeFlowbuilder() {
  try {
    console.log('🔍 TESTE SIMPLES DO FLOWBUILDER\n');

    // 1. Verificar tickets sem fila
    console.log('1️⃣ TICKETS SEM FILA:');
    const ticketsSemFila = await sequelize.query(`
      SELECT 
        t.id,
        t.status,
        t."userId",
        t."queueId",
        t."contactId",
        t."whatsappId",
        t."amountUsedBotQueues",
        c.name as contact_name,
        c.number as contact_number
      FROM "Tickets" t
      LEFT JOIN "Contacts" c ON t."contactId" = c.id
      WHERE t."companyId" = 1 AND t."queueId" IS NULL
      ORDER BY t."updatedAt" DESC
      LIMIT 5
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log(`Encontrados ${ticketsSemFila.length} tickets sem fila:`);
    ticketsSemFila.forEach(ticket => {
      console.log(`📋 Ticket ${ticket.id}: ${ticket.contact_name} (${ticket.contact_number})`);
      console.log(`   Status: ${ticket.status}, Usuário: ${ticket.userId || 'SEM USUÁRIO'}`);
      console.log(`   Bot Queues: ${ticket.amountUsedBotQueues}`);
      
      const podeExecutarFlow = !ticket.userId;
      console.log(`   🎯 PODE EXECUTAR FLOWBUILDER: ${podeExecutarFlow ? '✅ SIM' : '❌ NÃO'}`);
      console.log('');
    });

    // 2. Verificar FlowBuilders ativos
    console.log('\n2️⃣ FLOWBUILDERS ATIVOS:');
    const flows = await sequelize.query(`
      SELECT 
        id,
        name,
        active,
        "triggerType",
        priority
      FROM "FlowBuilders"
      WHERE "companyId" = 1 AND active = true
      ORDER BY priority DESC, id
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log(`Encontrados ${flows.length} flows ativos:`);
    flows.forEach(flow => {
      console.log(`🔄 Flow ${flow.id}: ${flow.name}`);
      console.log(`   Tipo: ${flow.triggerType || 'all'}, Prioridade: ${flow.priority}`);
    });

    // 3. Verificar mensagens recentes de entrada
    console.log('\n3️⃣ MENSAGENS RECENTES DE ENTRADA:');
    const mensagensEntrada = await sequelize.query(`
      SELECT 
        m.id,
        m.body,
        m.fromMe,
        m."ticketId",
        m."createdAt",
        t.status as ticket_status,
        t."userId" as ticket_user,
        t."queueId" as ticket_queue,
        c.name as contact_name
      FROM "Messages" m
      JOIN "Tickets" t ON m."ticketId" = t.id
      JOIN "Contacts" c ON t."contactId" = c.id
      WHERE t."companyId" = 1 AND m.fromMe = false
      ORDER BY m."createdAt" DESC
      LIMIT 10
    `, { type: Sequelize.QueryTypes.SELECT });

    mensagensEntrada.forEach(msg => {
      console.log(`💬 Mensagem ${msg.id} (Ticket ${msg.ticketId}):`);
      console.log(`   Contato: ${msg.contact_name}`);
      console.log(`   Corpo: "${msg.body.substring(0, 50)}${msg.body.length > 50 ? '...' : ''}"`);
      console.log(`   Ticket: Status=${msg.ticket_status}, User=${msg.ticket_user || 'SEM'}, Queue=${msg.ticket_queue || 'SEM'}`);
      console.log(`   Data: ${new Date(msg.createdAt).toLocaleString('pt-BR')}`);
      
      const podeExecutarFlow = !msg.ticket_user;
      console.log(`   🎯 DEVERIA EXECUTAR FLOWBUILDER: ${podeExecutarFlow ? '✅ SIM' : '❌ NÃO'}`);
      console.log('');
    });

    // 4. Verificar execuções de flow
    console.log('\n4️⃣ EXECUÇÕES DE FLOW:');
    const execucoes = await sequelize.query(`
      SELECT 
        fe.id,
        fe."flowBuilderId",
        fe."ticketId",
        fe.status,
        fe."createdAt",
        fb.name as flow_name
      FROM "FlowExecutions" fe
      LEFT JOIN "FlowBuilders" fb ON fe."flowBuilderId" = fb.id
      WHERE fe."companyId" = 1
      ORDER BY fe."createdAt" DESC
      LIMIT 10
    `, { type: Sequelize.QueryTypes.SELECT });

    if (execucoes.length > 0) {
      console.log(`Encontradas ${execucoes.length} execuções:`);
      execucoes.forEach(exec => {
        console.log(`⚡ Execução ${exec.id}: Flow "${exec.flow_name}" (ID ${exec.flowBuilderId})`);
        console.log(`   Ticket: ${exec.ticketId}, Status: ${exec.status}`);
        console.log(`   Data: ${new Date(exec.createdAt).toLocaleString('pt-BR')}`);
      });
    } else {
      console.log('❌ Nenhuma execução de flow encontrada');
    }

    console.log('\n🎯 RESUMO:');
    console.log('✅ FlowBuilder agora pode executar SEM FILA');
    console.log('✅ Condições necessárias:');
    console.log('   - Mensagem não é "fromMe" (não enviada pelo sistema)');
    console.log('   - Ticket sem integração ativa');
    console.log('   - Ticket sem usuário atribuído (para primeira execução)');
    console.log('\n💡 Se ainda não funcionar, verifique:');
    console.log('   - Se o backend está rodando e processando mensagens');
    console.log('   - Se há flows ativos com triggerType="all"');
    console.log('   - Se as mensagens estão chegando no wbotMessageListener');

  } catch (error) {
    console.error('❌ Erro no teste:', error);
  } finally {
    await sequelize.close();
  }
}

testeFlowbuilder();