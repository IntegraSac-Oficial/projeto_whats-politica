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

async function debugApiFlowbuilder() {
  try {
    console.log('🔍 DEBUG DA API DO FLOWBUILDER\n');

    console.log('📋 ENDPOINTS DISPONÍVEIS:');
    console.log('   GET    /flowbuilder           - Listar flows');
    console.log('   POST   /flowbuilder           - Criar flow');
    console.log('   GET    /flowbuilder/:id       - Buscar flow');
    console.log('   PUT    /flowbuilder/:id       - Atualizar flow (nome, ativo, etc)');
    console.log('   POST   /flowbuilder/flow      - Salvar estrutura do flow (nodes/connections)');
    console.log('   DELETE /flowbuilder/:id       - Deletar flow');
    console.log('   POST   /flowbuilder/duplicate - Duplicar flow');
    console.log('   POST   /flowbuilder/:id/execute - Executar flow');

    console.log('\n🎯 POSSÍVEIS PROBLEMAS:');
    console.log('1. Interface pode estar chamando endpoint errado');
    console.log('2. Dados podem estar sendo enviados em formato incorreto');
    console.log('3. Middleware de autenticação pode estar bloqueando');
    console.log('4. Validação pode estar rejeitando os dados');

    console.log('\n🔧 COMO DEBUGAR:');
    console.log('1. Abra o DevTools do navegador (F12)');
    console.log('2. Vá na aba "Network" (Rede)');
    console.log('3. Edite o flow e clique em "ATUALIZAR"');
    console.log('4. Observe qual requisição é feita:');
    console.log('   - URL da requisição');
    console.log('   - Método (GET, POST, PUT)');
    console.log('   - Status da resposta (200, 400, 500, etc)');
    console.log('   - Dados enviados no body');
    console.log('   - Resposta do servidor');

    console.log('\n📊 TESTE MANUAL DA API:');
    console.log('Vou testar os endpoints principais...\n');

    // Teste 1: Buscar Flow 6
    console.log('1️⃣ TESTANDO GET /flowbuilder/6');
    try {
      const flow6 = await sequelize.query(`
        SELECT id, name, active, flow, variables, "updatedAt"
        FROM "FlowBuilders" 
        WHERE id = 6 AND "companyId" = 1
      `, { type: Sequelize.QueryTypes.SELECT });

      if (flow6.length > 0) {
        console.log('   ✅ Flow 6 encontrado no banco');
        console.log(`   📝 Nome: ${flow6[0].name}`);
        console.log(`   🔄 Ativo: ${flow6[0].active}`);
        console.log(`   📅 Última atualização: ${new Date(flow6[0].updatedAt).toLocaleString('pt-BR')}`);
        
        if (flow6[0].flow && typeof flow6[0].flow === 'object') {
          const nodeCount = flow6[0].flow.nodes?.length || 0;
          console.log(`   🎯 Nodes: ${nodeCount}`);
          
          if (flow6[0].flow.nodes) {
            const singleBlockNode = flow6[0].flow.nodes.find(n => n.type === 'singleBlock');
            if (singleBlockNode && singleBlockNode.data?.elements) {
              console.log('   📋 Elementos no SingleBlock:');
              singleBlockNode.data.elements.forEach((el, idx) => {
                console.log(`      ${idx + 1}. ${el.type}: "${el.value}"`);
              });
            }
          }
        }
      } else {
        console.log('   ❌ Flow 6 não encontrado');
      }
    } catch (error) {
      console.log(`   ❌ Erro: ${error.message}`);
    }

    // Teste 2: Simular atualização
    console.log('\n2️⃣ SIMULANDO ATUALIZAÇÃO VIA SQL');
    try {
      const timestamp = new Date().toISOString();
      await sequelize.query(`
        UPDATE "FlowBuilders" 
        SET "updatedAt" = NOW()
        WHERE id = 6 AND "companyId" = 1
      `);
      console.log('   ✅ Timestamp de atualização modificado');
    } catch (error) {
      console.log(`   ❌ Erro na atualização: ${error.message}`);
    }

    console.log('\n🎯 PRÓXIMOS PASSOS:');
    console.log('1. Abra o FlowBuilder no navegador');
    console.log('2. Edite o Flow 6');
    console.log('3. Abra DevTools (F12) → Network');
    console.log('4. Clique em "ATUALIZAR"');
    console.log('5. Observe a requisição HTTP que é feita');
    console.log('6. Me informe:');
    console.log('   - Qual URL é chamada?');
    console.log('   - Qual o status da resposta?');
    console.log('   - Há algum erro no console?');

    console.log('\n💡 ENDPOINTS MAIS PROVÁVEIS:');
    console.log('   POST /flowbuilder/flow      - Para salvar nodes/connections');
    console.log('   PUT  /flowbuilder/6         - Para atualizar propriedades gerais');

  } catch (error) {
    console.error('❌ Erro no debug:', error);
  } finally {
    await sequelize.close();
  }
}

debugApiFlowbuilder();