const { Sequelize } = require('sequelize');
const config = require('./dist/config/database.js');

const sequelize = new Sequelize(config);

async function ativarFlows() {
  try {
    console.log('🔧 ATIVANDO FLOWS...\n');
    
    // Listar flows inativos
    const inactiveFlows = await sequelize.query(
      'SELECT id, name, active, "triggerType", "triggerKeywords" FROM "FlowBuilders" WHERE active = false',
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    console.log(`Flows inativos encontrados: ${inactiveFlows.length}`);
    
    if (inactiveFlows.length === 0) {
      console.log('✅ Todos os flows já estão ativos!');
      return;
    }
    
    inactiveFlows.forEach((flow, index) => {
      console.log(`${index + 1}. ${flow.name} (ID: ${flow.id})`);
      console.log(`   Trigger: ${flow.triggerType || 'Não definido'}`);
      console.log(`   Keywords: ${flow.triggerKeywords || 'Nenhuma'}`);
    });
    
    console.log('\n🚀 ATIVANDO TODOS OS FLOWS...');
    
    const result = await sequelize.query(
      'UPDATE "FlowBuilders" SET active = true WHERE active = false',
      { type: Sequelize.QueryTypes.UPDATE }
    );
    
    console.log(`✅ ${inactiveFlows.length} flows foram ativados com sucesso!`);
    
    // Verificar resultado
    const activeFlows = await sequelize.query(
      'SELECT id, name, active FROM "FlowBuilders" WHERE active = true',
      { type: Sequelize.QueryTypes.SELECT }
    );
    
    console.log(`\n📊 RESULTADO: ${activeFlows.length} flows ativos`);
    activeFlows.forEach(flow => {
      console.log(`  ✅ ${flow.name} (ID: ${flow.id})`);
    });
    
    console.log('\n🎯 PRÓXIMOS PASSOS:');
    console.log('1. Teste enviando uma mensagem no WhatsApp');
    console.log('2. Verifique se o flow é executado');
    console.log('3. Se ainda não funcionar, verifique os triggers (keywords, etc.)');
    
  } catch (error) {
    console.error('❌ Erro:', error.message);
  } finally {
    await sequelize.close();
  }
}

ativarFlows();