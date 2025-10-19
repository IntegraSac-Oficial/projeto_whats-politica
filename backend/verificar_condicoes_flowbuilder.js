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

async function verificarCondicoesFlowBuilder() {
  try {
    console.log('🔍 VERIFICANDO CONDIÇÕES PARA EXECUÇÃO DO FLOWBUILDER');
    console.log('====================================================\n');

    // Verificar tickets recentes e suas condições
    const ticketsComDetalhes = await sequelize.query(`
      SELECT 
        t.id,
        t.status,
        t."queueId",
        t."userId",
        t."useIntegration",
        t."integrationId",
        t."whatsappId",
        t."createdAt",
        q.name as queue_name,
        m.body as last_message,
        m."fromMe" as message_from_me,
        m."createdAt" as message_time
      FROM "Tickets" t
      LEFT JOIN "Queues" q ON t."queueId" = q.id
      LEFT JOIN "Messages" m ON t.id = m."ticketId"
      WHERE t."createdAt" > NOW() - INTERVAL '2 hours'
        AND m.id = (
          SELECT MAX(id) FROM "Messages" 
          WHERE "ticketId" = t.id 
          AND "fromMe" = false
          AND body IS NOT NULL 
          AND body != ''
        )
      ORDER BY t."createdAt" DESC
      LIMIT 10
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log(`✅ Analisando ${ticketsComDetalhes.length} tickets recentes:\n`);

    ticketsComDetalhes.forEach((ticket, index) => {
      console.log(`${index + 1}. TICKET ${ticket.id}:`);
      console.log(`   Status: ${ticket.status}`);
      console.log(`   Queue ID: ${ticket.queueId || 'NULL'}`);
      console.log(`   Queue Name: ${ticket.queue_name || 'NULL'}`);
      console.log(`   User ID: ${ticket.userId || 'NULL'}`);
      console.log(`   Use Integration: ${ticket.useIntegration}`);
      console.log(`   Integration ID: ${ticket.integrationId || 'NULL'}`);
      console.log(`   WhatsApp ID: ${ticket.whatsappId}`);
      console.log(`   Última mensagem: "${ticket.last_message}"`);
      console.log(`   Mensagem do bot: ${ticket.message_from_me}`);

      // Verificar condições do wbotMessageListener
      const condicoes = {
        hasQueue: !!ticket.queueId,
        hasQueueId: !!ticket.queueId,
        notFromMe: !ticket.message_from_me,
        notUseIntegration: !ticket.useIntegration,
        notIntegrationId: !ticket.integrationId
      };

      const todasCondicoes = Object.values(condicoes).every(c => c);

      console.log(`   \n   CONDIÇÕES PARA FLOWBUILDER:`);
      console.log(`   ✓ ticket.queue: ${condicoes.hasQueue ? '✅' : '❌'}`);
      console.log(`   ✓ ticket.queueId: ${condicoes.hasQueueId ? '✅' : '❌'}`);
      console.log(`   ✓ !msg.key.fromMe: ${condicoes.notFromMe ? '✅' : '❌'}`);
      console.log(`   ✓ !ticket.useIntegration: ${condicoes.notUseIntegration ? '✅' : '❌'}`);
      console.log(`   ✓ !ticket.integrationId: ${condicoes.notIntegrationId ? '✅' : '❌'}`);
      
      console.log(`   \n   RESULTADO: ${todasCondicoes ? '✅ EXECUTARIA FLOWBUILDER' : '❌ NÃO EXECUTARIA FLOWBUILDER'}`);
      
      if (!todasCondicoes) {
        const problemas = [];
        if (!condicoes.hasQueue) problemas.push('Ticket sem queue');
        if (!condicoes.hasQueueId) problemas.push('Ticket sem queueId');
        if (!condicoes.notFromMe) problemas.push('Mensagem enviada pelo bot');
        if (!condicoes.notUseIntegration) problemas.push('Ticket usa integração');
        if (!condicoes.notIntegrationId) problemas.push('Ticket tem integrationId');
        
        console.log(`   PROBLEMAS: ${problemas.join(', ')}`);
      }
      
      console.log('\n' + '─'.repeat(60) + '\n');
    });

    // Verificar quantos tickets atendem todas as condições
    const ticketsElegiveis = ticketsComDetalhes.filter(ticket => {
      return ticket.queueId && 
             !ticket.message_from_me && 
             !ticket.useIntegration && 
             !ticket.integrationId;
    });

    console.log('📊 RESUMO:');
    console.log(`Total de tickets analisados: ${ticketsComDetalhes.length}`);
    console.log(`Tickets elegíveis para FlowBuilder: ${ticketsElegiveis.length}`);
    
    if (ticketsElegiveis.length === 0) {
      console.log('\n❌ PROBLEMA IDENTIFICADO:');
      console.log('Nenhum ticket atende às condições necessárias para executar o FlowBuilder!');
      console.log('\n🔧 SOLUÇÕES POSSÍVEIS:');
      console.log('1. Verificar se os tickets estão sendo criados com queueId');
      console.log('2. Verificar configuração de integração nos tickets');
      console.log('3. Verificar se as mensagens não estão sendo marcadas como fromMe incorretamente');
    } else {
      console.log('\n✅ Há tickets elegíveis, o problema pode estar em outro lugar');
    }

    // Verificar configuração de queues
    console.log('\n🔍 VERIFICANDO CONFIGURAÇÃO DE QUEUES:');
    const queues = await sequelize.query(`
      SELECT id, name, "companyId"
      FROM "Queues"
      ORDER BY id
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log(`Queues disponíveis: ${queues.length}`);
    queues.forEach(queue => {
      console.log(`   - ID: ${queue.id}, Nome: "${queue.name}", Company: ${queue.companyId}`);
    });

  } catch (error) {
    console.error('❌ Erro durante verificação:', error);
  } finally {
    await sequelize.close();
  }
}

verificarCondicoesFlowBuilder();