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

async function verificarAlteracoesFlow6() {
  try {
    console.log('🔍 VERIFICANDO ALTERAÇÕES NO FLOW 6\n');

    // Verificar estado atual do Flow 6
    console.log('1️⃣ ESTADO ATUAL DO FLOW 6:');
    const flow6 = await sequelize.query(`
      SELECT 
        id,
        name,
        active,
        "triggerType",
        priority,
        flow,
        variables,
        "updatedAt"
      FROM "FlowBuilders"
      WHERE id = 6 AND "companyId" = 1
    `, { type: Sequelize.QueryTypes.SELECT });

    if (flow6.length > 0) {
      const flow = flow6[0];
      console.log(`🔄 Flow ${flow.id}: ${flow.name}`);
      console.log(`   Última atualização: ${new Date(flow.updatedAt).toLocaleString('pt-BR')}`);
      console.log(`   Ativo: ${flow.active ? 'SIM' : 'NÃO'}`);
      console.log(`   Tipo: ${flow.triggerType}`);
      console.log(`   Prioridade: ${flow.priority}`);
      
      if (flow.flow && typeof flow.flow === 'object') {
        console.log(`   ✅ Flow JSON válido com ${flow.flow.nodes?.length || 0} nodes`);
        
        if (flow.flow.nodes) {
          console.log('\n   📋 NODES ATUAIS:');
          flow.flow.nodes.forEach((node, index) => {
            console.log(`      ${index + 1}. ${node.type} (${node.id})`);
            
            if (node.type === 'singleBlock') {
              console.log(`         Label: ${node.data?.label || 'sem label'}`);
              console.log(`         Sequência: ${JSON.stringify(node.data?.seq || [])}`);
              
              if (node.data?.elements) {
                console.log(`         Elementos: ${node.data.elements.length}`);
                node.data.elements.forEach((element, elemIndex) => {
                  console.log(`           ${elemIndex + 1}. Tipo: ${element.type}, Valor: "${element.value}"`);
                });
              }
            }
          });
        }
        
        if (flow.flow.connections) {
          console.log('\n   🔗 CONEXÕES:');
          flow.flow.connections.forEach((conn, index) => {
            console.log(`      ${index + 1}. ${conn.source} → ${conn.target}`);
          });
        }
      } else {
        console.log('   ❌ Flow JSON inválido');
      }
    } else {
      console.log('❌ Flow 6 não encontrado');
    }

    // Verificar histórico de atualizações recentes
    console.log('\n2️⃣ HISTÓRICO DE ATUALIZAÇÕES:');
    const historico = await sequelize.query(`
      SELECT 
        id,
        name,
        "updatedAt",
        "createdAt"
      FROM "FlowBuilders"
      WHERE "companyId" = 1
      ORDER BY "updatedAt" DESC
      LIMIT 10
    `, { type: Sequelize.QueryTypes.SELECT });

    historico.forEach(flow => {
      const isFlow6 = flow.id === 6;
      console.log(`${isFlow6 ? '🎯' : '📋'} Flow ${flow.id}: ${flow.name}`);
      console.log(`   Criado: ${new Date(flow.createdAt).toLocaleString('pt-BR')}`);
      console.log(`   Atualizado: ${new Date(flow.updatedAt).toLocaleString('pt-BR')}`);
      console.log('');
    });

    // Verificar se há algum problema de cache ou sessão
    console.log('\n3️⃣ DIAGNÓSTICO:');
    console.log('Se você alterou o texto na interface mas ainda aparece "asdadasdasdasdasd":');
    console.log('');
    console.log('✅ Possíveis causas:');
    console.log('   1. As alterações não foram salvas no banco');
    console.log('   2. Há cache no frontend que não foi limpo');
    console.log('   3. O backend não está recebendo as atualizações');
    console.log('   4. Problema na API de atualização do FlowBuilder');
    console.log('');
    console.log('🔧 Soluções:');
    console.log('   1. Verifique se clicou em "SALVAR" na interface');
    console.log('   2. Recarregue a página do FlowBuilder (F5)');
    console.log('   3. Limpe o cache do navegador');
    console.log('   4. Verifique os logs do backend para erros de salvamento');

    // Mostrar como atualizar manualmente se necessário
    console.log('\n4️⃣ ATUALIZAÇÃO MANUAL (se necessário):');
    console.log('Se quiser atualizar o texto manualmente, me informe:');
    console.log('- Qual o novo texto que deveria aparecer?');
    console.log('- Posso atualizar diretamente no banco para teste');

  } catch (error) {
    console.error('❌ Erro na verificação:', error);
  } finally {
    await sequelize.close();
  }
}

verificarAlteracoesFlow6();