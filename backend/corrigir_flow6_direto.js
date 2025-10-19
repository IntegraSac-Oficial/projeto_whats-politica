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

async function corrigirFlow6Direto() {
  try {
    console.log('🔧 CORREÇÃO DIRETA DO FLOW 6\n');

    // Primeiro, vamos ver o que está no banco
    console.log('1️⃣ ESTADO ATUAL:');
    const flowAtual = await sequelize.query(`
      SELECT flow, variables FROM "FlowBuilders" WHERE id = 6 AND "companyId" = 1
    `, { type: Sequelize.QueryTypes.SELECT });

    if (flowAtual.length > 0) {
      console.log('Flow atual:', typeof flowAtual[0].flow, flowAtual[0].flow);
      console.log('Variables atual:', typeof flowAtual[0].variables, flowAtual[0].variables);
    }

    // Estrutura correta como string JSON
    const flowCorretoString = JSON.stringify({
      nodes: [
        {
          id: "start-1",
          type: "start",
          position: { x: 100, y: 100 },
          data: { label: "Início do Fluxo" }
        },
        {
          id: "message-1", 
          type: "singleBlock",
          position: { x: 300, y: 200 },
          data: {
            label: "Mensagem",
            seq: [1],
            elements: [
              {
                number: 1,
                type: "message",
                value: "asdadasdasdasdasd"
              }
            ]
          }
        },
        {
          id: "end-1",
          type: "end", 
          position: { x: 500, y: 300 },
          data: { label: "Fim" }
        }
      ],
      connections: [
        {
          id: "conn-1",
          source: "start-1",
          target: "message-1",
          sourceHandle: null,
          targetHandle: null
        },
        {
          id: "conn-2", 
          source: "message-1",
          target: "end-1",
          sourceHandle: null,
          targetHandle: null
        }
      ]
    });

    const variaveisCorretasString = JSON.stringify({});

    console.log('\n2️⃣ APLICANDO CORREÇÃO:');
    
    // Usar query raw para garantir que o JSON seja inserido corretamente
    await sequelize.query(`
      UPDATE "FlowBuilders" 
      SET 
        flow = $1::jsonb,
        variables = $2::jsonb,
        active = true,
        "triggerType" = 'all',
        priority = 50
      WHERE id = 6 AND "companyId" = 1
    `, {
      bind: [flowCorretoString, variaveisCorretasString],
      type: Sequelize.QueryTypes.UPDATE
    });

    console.log('✅ Atualização aplicada');

    // Verificar novamente
    console.log('\n3️⃣ VERIFICAÇÃO FINAL:');
    const flowVerificacao = await sequelize.query(`
      SELECT 
        id,
        name,
        active,
        "triggerType",
        priority,
        flow,
        variables
      FROM "FlowBuilders"
      WHERE id = 6 AND "companyId" = 1
    `, { type: Sequelize.QueryTypes.SELECT });

    if (flowVerificacao.length > 0) {
      const flow = flowVerificacao[0];
      console.log(`🔄 Flow ${flow.id}: ${flow.name}`);
      console.log(`   Ativo: ${flow.active ? 'SIM' : 'NÃO'}`);
      console.log(`   Tipo: ${flow.triggerType}`);
      console.log(`   Prioridade: ${flow.priority}`);
      
      console.log('   Flow type:', typeof flow.flow);
      console.log('   Variables type:', typeof flow.variables);
      
      if (typeof flow.flow === 'object' && flow.flow !== null) {
        console.log(`   ✅ Flow JSON válido com ${flow.flow.nodes?.length || 0} nodes`);
        
        if (flow.flow.nodes) {
          flow.flow.nodes.forEach(node => {
            if (node.type === 'singleBlock') {
              const message = node.data?.elements?.[0]?.value || 'sem mensagem';
              console.log(`   📝 Mensagem: "${message}"`);
            }
          });
        }
      } else {
        console.log('   ❌ Flow ainda não é um objeto válido');
      }
      
      if (typeof flow.variables === 'object' && flow.variables !== null) {
        console.log(`   ✅ Variables JSON válido`);
      } else {
        console.log('   ❌ Variables ainda não é um objeto válido');
      }
    }

    console.log('\n🎯 TESTE AGORA:');
    console.log('Envie "oi" como Arly - deve receber: "asdadasdasdasdasd"');

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await sequelize.close();
  }
}

corrigirFlow6Direto();