const { Sequelize } = require('sequelize');

// Configuração do banco de dados
const sequelize = new Sequelize('onticket', 'onticket', '123456', {
  host: 'localhost',
  port: 5432,
  dialect: 'postgres',
  logging: false
});

async function verificarIntegrationId() {
  try {
    console.log('=== VERIFICANDO INTEGRATION ID ===\n');

    // Verificar WhatsApp connections
    const whatsapps = await sequelize.query(`
      SELECT 
        id,
        name,
        "integrationId",
        "flowIdWelcome",
        "flowIdNotPhrase",
        status
      FROM "Whatsapps" 
      WHERE "companyId" = 1
      ORDER BY id
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log('WhatsApp Connections:');
    whatsapps.forEach(whatsapp => {
      console.log(`- ID: ${whatsapp.id}`);
      console.log(`  Nome: ${whatsapp.name}`);
      console.log(`  Integration ID: ${whatsapp.integrationId || 'NULL'}`);
      console.log(`  Flow Welcome: ${whatsapp.flowIdWelcome || 'NULL'}`);
      console.log(`  Flow NotPhrase: ${whatsapp.flowIdNotPhrase || 'NULL'}`);
      console.log(`  Status: ${whatsapp.status}`);
      console.log('');
    });

    // Verificar QueueIntegrations
    const integrations = await sequelize.query(`
      SELECT 
        id,
        type,
        name,
        "projectName",
        "jsonContent",
        "language",
        "urlN8N"
      FROM "QueueIntegrations" 
      WHERE "companyId" = 1
      ORDER BY id
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log('Queue Integrations:');
    if (integrations.length === 0) {
      console.log('- Nenhuma integração encontrada');
    } else {
      integrations.forEach(integration => {
        console.log(`- ID: ${integration.id}`);
        console.log(`  Tipo: ${integration.type}`);
        console.log(`  Nome: ${integration.name}`);
        console.log(`  Project Name: ${integration.projectName || 'NULL'}`);
        console.log(`  URL N8N: ${integration.urlN8N || 'NULL'}`);
        console.log('');
      });
    }

    // Verificar se há flows configurados
    const flows = await sequelize.query(`
      SELECT 
        id,
        name,
        active
      FROM "FlowBuilders" 
      WHERE active = true
      ORDER BY id
    `, { type: Sequelize.QueryTypes.SELECT });

    console.log('Flows Ativos:');
    flows.forEach(flow => {
      console.log(`- ID: ${flow.id}, Nome: ${flow.name}`);
    });

    console.log('\n=== DIAGNÓSTICO ===');
    
    const hasIntegrationId = whatsapps.some(w => w.integrationId);
    const hasFlowIds = whatsapps.some(w => w.flowIdWelcome || w.flowIdNotPhrase);
    
    if (hasIntegrationId) {
      console.log('✓ WhatsApp tem integrationId configurado');
      console.log('  → Sistema pode usar handleMessageIntegration');
    } else {
      console.log('✗ WhatsApp NÃO tem integrationId configurado');
    }
    
    if (hasFlowIds) {
      console.log('✓ WhatsApp tem flowIds configurados');
      console.log('  → Sistema atual usa flowIdWelcome/flowIdNotPhrase');
    } else {
      console.log('✗ WhatsApp NÃO tem flowIds configurados');
    }

    if (integrations.length > 0) {
      const flowBuilderIntegration = integrations.find(i => i.type === 'flowbuilder');
      if (flowBuilderIntegration) {
        console.log('✓ Existe integração do tipo flowbuilder');
      } else {
        console.log('✗ NÃO existe integração do tipo flowbuilder');
      }
    }

  } catch (error) {
    console.error('Erro:', error.message);
  } finally {
    await sequelize.close();
  }
}

verificarIntegrationId();