const { Sequelize } = require('sequelize');

// Configuração do banco de dados
const sequelize = new Sequelize({
  dialect: 'postgres',
  host: 'localhost',
  port: 5432,
  database: 'onticket',
  username: 'onticket',
  password: '123456',
  logging: false
});

async function corrigirTicketsQueue() {
  try {
    console.log('🔧 CORRIGINDO TICKETS SEM QUEUE');
    console.log('===============================\n');

    // 1. Verificar queues disponíveis
    const queues = await sequelize.query(`
      SELECT id, name, "companyId"
      FROM "Queues"
      ORDER BY id
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log('📋 Queues disponíveis:');
    queues.forEach(queue => {
      console.log(`   - ID: ${queue.id}, Nome: "${queue.name}", Company: ${queue.companyId}`);
    });

    if (queues.length === 0) {
      console.log('❌ Nenhuma queue encontrada! É necessário criar uma queue primeiro.');
      return;
    }

    // Usar a primeira queue disponível (ID: 1, "Admin")
    const defaultQueue = queues[0];
    console.log(`\n✅ Usando queue padrão: "${defaultQueue.name}" (ID: ${defaultQueue.id})\n`);

    // 2. Verificar tickets sem queueId
    const ticketsSemQueue = await sequelize.query(`
      SELECT id, status, "queueId", "whatsappId", "companyId", "createdAt"
      FROM "Tickets"
      WHERE "queueId" IS NULL
        AND status IN ('pending', 'open')
        AND "createdAt" > NOW() - INTERVAL '24 hours'
      ORDER BY "createdAt" DESC
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log(`🔍 Encontrados ${ticketsSemQueue.length} tickets sem queue nas últimas 24h:`);
    
    if (ticketsSemQueue.length === 0) {
      console.log('✅ Todos os tickets já têm queue atribuída!');
      return;
    }

    ticketsSemQueue.forEach(ticket => {
      console.log(`   - Ticket ${ticket.id}: Status ${ticket.status}, WhatsApp ${ticket.whatsappId}`);
    });

    // 3. Atualizar tickets para usar a queue padrão
    console.log(`\n🔄 Atualizando tickets para usar queue "${defaultQueue.name}"...`);
    
    const ticketIds = ticketsSemQueue.map(t => t.id);
    
    const updateResult = await sequelize.query(`
      UPDATE "Tickets" 
      SET "queueId" = :queueId
      WHERE id IN (:ticketIds)
    `, {
      replacements: { 
        queueId: defaultQueue.id,
        ticketIds: ticketIds
      },
      type: Sequelize.QueryTypes.UPDATE
    });

    console.log(`✅ ${ticketIds.length} tickets atualizados com sucesso!`);

    // 4. Verificar resultado
    console.log('\n🔍 Verificando resultado...');
    const ticketsAtualizados = await sequelize.query(`
      SELECT id, status, "queueId", "whatsappId"
      FROM "Tickets"
      WHERE id IN (:ticketIds)
    `, {
      replacements: { ticketIds: ticketIds },
      type: Sequelize.QueryTypes.SELECT
    });

    console.log('📋 Tickets atualizados:');
    ticketsAtualizados.forEach(ticket => {
      console.log(`   - Ticket ${ticket.id}: Queue ${ticket.queueId} ✅`);
    });

    // 5. Verificar se agora atendem às condições do FlowBuilder
    console.log('\n🎯 VERIFICANDO CONDIÇÕES DO FLOWBUILDER:');
    
    const ticketsElegiveis = await sequelize.query(`
      SELECT 
        t.id,
        t.status,
        t."queueId",
        t."useIntegration",
        t."integrationId",
        m.body,
        m."fromMe"
      FROM "Tickets" t
      LEFT JOIN "Messages" m ON t.id = m."ticketId"
      WHERE t.id IN (:ticketIds)
        AND m.id = (
          SELECT MAX(id) FROM "Messages" 
          WHERE "ticketId" = t.id 
          AND "fromMe" = false
          AND body IS NOT NULL
        )
    `, {
      replacements: { ticketIds: ticketIds },
      type: Sequelize.QueryTypes.SELECT
    });

    let ticketsAptos = 0;
    ticketsElegiveis.forEach(ticket => {
      const apto = ticket.queueId && 
                   !ticket.fromMe && 
                   !ticket.useIntegration && 
                   !ticket.integrationId;
      
      console.log(`   - Ticket ${ticket.id}: ${apto ? '✅ APTO' : '❌ NÃO APTO'} para FlowBuilder`);
      if (apto) ticketsAptos++;
    });

    console.log(`\n📊 RESULTADO FINAL:`);
    console.log(`   - Tickets corrigidos: ${ticketIds.length}`);
    console.log(`   - Tickets aptos para FlowBuilder: ${ticketsAptos}`);
    
    if (ticketsAptos > 0) {
      console.log('\n🎉 SUCESSO! O FlowBuilder agora deve funcionar!');
      console.log('📱 Teste enviando uma nova mensagem no WhatsApp');
    } else {
      console.log('\n⚠️  Ainda há outros problemas impedindo o FlowBuilder');
    }

  } catch (error) {
    console.error('❌ Erro durante correção:', error);
  } finally {
    await sequelize.close();
  }
}

corrigirTicketsQueue();