const { QueryInterface, Sequelize } = require("sequelize");

// Configuração do banco de dados
const sequelize = new Sequelize("onticket", "onticket", "123456", {
  host: "localhost",
  port: 5432,
  dialect: "postgres",
  logging: false,
});

async function testarLogicaBase() {
  try {
    console.log("=== TESTANDO LÓGICA DO SISTEMA BASE ===\n");

    // 1. Verificar WhatsApp connections
    console.log("1. Verificando WhatsApp connections:");
    const whatsapps = await sequelize.query(`
      SELECT 
        id,
        name,
        "integrationId",
        "flowIdWelcome",
        "flowIdNotPhrase"
      FROM "Whatsapps"
      LIMIT 5
    `, { type: Sequelize.QueryTypes.SELECT });

    whatsapps.forEach(w => {
      console.log(`WhatsApp: ${w.name} (ID: ${w.id})`);
      console.log(`  - Integration ID: ${w.integrationId}`);
      console.log(`  - Flow Welcome: ${w.flowIdWelcome}`);
      console.log(`  - Flow Not Phrase: ${w.flowIdNotPhrase}`);
      console.log("");
    });

    // 2. Verificar filas e suas integrações
    console.log("2. Verificando filas:");
    const queues = await sequelize.query(`
      SELECT 
        id,
        name,
        "integrationId"
      FROM "Queues"
      LIMIT 5
    `, { type: Sequelize.QueryTypes.SELECT });

    queues.forEach(q => {
      console.log(`Fila: ${q.name} (ID: ${q.id})`);
      console.log(`  - Integration ID: ${q.integrationId}`);
      console.log("");
    });

    // 3. Verificar tickets recentes
    console.log("3. Verificando tickets recentes:");
    const tickets = await sequelize.query(`
      SELECT 
        t.id,
        t.status,
        t."isGroup",
        t."whatsappId",
        t."queueId",
        t."userId",
        t."isBot",
        t."useIntegration",
        w.name as whatsapp_name,
        w."integrationId" as whatsapp_integration_id
      FROM "Tickets" t
      JOIN "Whatsapps" w ON t."whatsappId" = w.id
      WHERE t."createdAt" > NOW() - INTERVAL '1 day'
      ORDER BY t."createdAt" DESC
      LIMIT 3
    `, { type: Sequelize.QueryTypes.SELECT });

    for (const ticket of tickets) {
      console.log(`Ticket ${ticket.id}:`);
      console.log(`  - WhatsApp: ${ticket.whatsapp_name} (ID: ${ticket.whatsappId})`);
      console.log(`  - WhatsApp Integration ID: ${ticket.whatsapp_integration_id}`);
      console.log(`  - isGroup: ${ticket.isGroup}`);
      console.log(`  - queueId: ${ticket.queueId}`);
      console.log(`  - isBot: ${ticket.isBot}`);
      console.log(`  - useIntegration: ${ticket.useIntegration}`);

      // Simular a lógica do sistema base
      // No sistema base: queues.length === 1 && !chatbot && !msg.key.fromMe && !ticket.isGroup && queues[0].integrationId
      
      // Verificar quantas filas o WhatsApp tem
      const whatsappQueues = await sequelize.query(`
        SELECT 
          q.id,
          q.name,
          q."integrationId"
        FROM "Queues" q
        JOIN "WhatsappQueues" wq ON q.id = wq."queueId"
        WHERE wq."whatsappId" IS NULL OR wq."whatsappId" = :whatsappId
      `, { 
        replacements: { whatsappId: ticket.whatsappId },
        type: Sequelize.QueryTypes.SELECT 
      });

      console.log(`  - Número de filas associadas: ${whatsappQueues.length}`);
      
      if (whatsappQueues.length === 1) {
        const queue = whatsappQueues[0];
        console.log(`  - Fila única: ${queue.name} (Integration ID: ${queue.integrationId})`);
        
        // Condições do sistema base:
        // queues.length === 1 && !ticket.isGroup && queues[0].integrationId
        const wouldTriggerIntegration = !ticket.isGroup && queue.integrationId;
        
        console.log(`  - Condições para integração (sistema base):`);
        console.log(`    - queues.length === 1: ${whatsappQueues.length === 1}`);
        console.log(`    - !isGroup: ${!ticket.isGroup}`);
        console.log(`    - queue.integrationId exists: ${!!queue.integrationId}`);
        console.log(`    - RESULTADO: ${wouldTriggerIntegration ? '✅ ATIVARIA INTEGRAÇÃO' : '❌ NÃO ATIVARIA'}`);
      } else if (whatsappQueues.length === 0) {
        console.log(`  - ❌ Nenhuma fila associada - não ativaria integração`);
      } else {
        console.log(`  - ❌ Múltiplas filas (${whatsappQueues.length}) - não ativaria integração`);
      }

      // Verificar condições atuais do sistema de produção
      console.log(`  - Condições atuais (sistema produção):`);
      console.log(`    - !isGroup: ${!ticket.isGroup}`);
      console.log(`    - !queueId: ${!ticket.queueId}`);
      console.log(`    - !userId: ${!ticket.userId}`);
      console.log(`    - isBot: ${ticket.isBot}`);
      console.log(`    - whatsapp.integrationId: ${!!ticket.whatsapp_integration_id}`);
      console.log(`    - !useIntegration: ${!ticket.useIntegration}`);
      
      const currentSystemWouldTrigger = !ticket.isGroup && !ticket.queueId && !ticket.userId && 
                                       ticket.isBot && ticket.whatsapp_integration_id && !ticket.useIntegration;
      console.log(`    - RESULTADO ATUAL: ${currentSystemWouldTrigger ? '✅ ATIVARIA' : '❌ NÃO ATIVARIA'}`);
      
      console.log("");
    }

    // 4. Verificar integrações disponíveis
    console.log("4. Integrações disponíveis:");
    const integrations = await sequelize.query(`
      SELECT 
        id,
        type,
        name,
        "projectName",
        "urlN8N"
      FROM "QueueIntegrations"
    `, { type: Sequelize.QueryTypes.SELECT });

    integrations.forEach(int => {
      console.log(`Integração: ${int.name} (Tipo: ${int.type})`);
      console.log(`  - ID: ${int.id}`);
      console.log(`  - Projeto: ${int.projectName}`);
      console.log(`  - URL N8N: ${int.urlN8N || 'N/A'}`);
      console.log("");
    });

    console.log("=== ANÁLISE COMPARATIVA ===");
    console.log("SISTEMA BASE:");
    console.log("- Verifica se há apenas 1 fila associada ao WhatsApp");
    console.log("- Verifica se essa fila tem integrationId");
    console.log("- Verifica se não é grupo");
    console.log("- NÃO verifica isBot!");
    console.log("");
    console.log("SISTEMA PRODUÇÃO:");
    console.log("- Verifica se não é grupo");
    console.log("- Verifica se não tem queueId");
    console.log("- Verifica se não tem userId");
    console.log("- Verifica se isBot é true (PROBLEMA!)");
    console.log("- Verifica se whatsapp tem integrationId");
    console.log("- Verifica se não está usando integração");
    console.log("");
    console.log("SOLUÇÃO: Modificar as condições para seguir a lógica do sistema base!");

  } catch (error) {
    console.error("Erro:", error.message);
  } finally {
    await sequelize.close();
  }
}

testarLogicaBase();