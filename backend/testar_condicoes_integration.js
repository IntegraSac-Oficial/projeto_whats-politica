const { Sequelize } = require('sequelize');

// Configuração do banco de dados
const sequelize = new Sequelize('onticket', 'onticket', '123456', {
  host: 'localhost',
  port: 5432,
  dialect: 'postgres',
  logging: false
});

async function testarCondicoesIntegration() {
  try {
    console.log('=== TESTANDO CONDIÇÕES PARA handleMessageIntegration ===\n');

    // Buscar tickets recentes
    const tickets = await sequelize.query(`
      SELECT 
        t.id,
        t.status,
        t."queueId",
        t."userId",
        t."isBot",
        t."useIntegration",
        t."integrationId",
        t.imported,
        t."isGroup",
        w.id as whatsapp_id,
        w."integrationId" as whatsapp_integration_id,
        w.name as whatsapp_name
      FROM "Tickets" t
      JOIN "Whatsapps" w ON t."whatsappId" = w.id
      WHERE t."createdAt" >= NOW() - INTERVAL '24 hours'
      ORDER BY t."createdAt" DESC
      LIMIT 10
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log('Analisando tickets recentes para handleMessageIntegration:\n');

    tickets.forEach((ticket, index) => {
      console.log(`--- TICKET ${ticket.id} ---`);
      console.log(`Status: ${ticket.status}`);
      console.log(`Queue ID: ${ticket.queueId || 'NULL'}`);
      console.log(`User ID: ${ticket.userId || 'NULL'}`);
      console.log(`Is Bot: ${ticket.isBot}`);
      console.log(`Use Integration: ${ticket.useIntegration}`);
      console.log(`Integration ID: ${ticket.integrationId || 'NULL'}`);
      console.log(`Imported: ${ticket.imported}`);
      console.log(`Is Group: ${ticket.isGroup}`);
      console.log(`WhatsApp Integration ID: ${ticket.whatsapp_integration_id || 'NULL'}`);
      
      // Verificar condições para handleMessageIntegration
      const conditions = {
        'não importado': !ticket.imported,
        'não é grupo': !ticket.isGroup,
        'não tem queue': !ticket.queueId,
        'não tem user': !ticket.userId,
        'é bot': ticket.isBot,
        'whatsapp tem integrationId': !!ticket.whatsapp_integration_id,
        'não usa integração': !ticket.useIntegration
      };
      
      console.log('\nCondições para handleMessageIntegration:');
      let allConditionsMet = true;
      
      Object.entries(conditions).forEach(([condition, met]) => {
        const status = met ? '✓' : '✗';
        console.log(`  ${status} ${condition}: ${met}`);
        if (!met) allConditionsMet = false;
      });
      
      console.log(`\n${allConditionsMet ? '✅ ELEGÍVEL' : '❌ NÃO ELEGÍVEL'} para handleMessageIntegration\n`);
    });

    // Verificar integração
    const integration = await sequelize.query(`
      SELECT * FROM "QueueIntegrations" 
      WHERE id = 1 AND type = 'flowbuilder'
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log('=== INTEGRAÇÃO FLOWBUILDER ===');
    if (integration.length > 0) {
      console.log('✓ Integração flowbuilder encontrada (ID: 1)');
      console.log(`  Nome: ${integration[0].name}`);
      console.log(`  Tipo: ${integration[0].type}`);
    } else {
      console.log('✗ Integração flowbuilder NÃO encontrada');
    }

  } catch (error) {
    console.error('Erro:', error.message);
  } finally {
    await sequelize.close();
  }
}

testarCondicoesIntegration();