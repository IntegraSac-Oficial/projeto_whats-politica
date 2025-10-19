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

async function corrigirFlow6() {
  try {
    console.log('🔧 CORRIGINDO FLOW 6\n');

    // Estrutura correta baseada na imagem: Início → Mensagem → Fim
    const flowCorreto = {
      nodes: [
        {
          id: "start-1",
          type: "start",
          position: { x: 100, y: 100 },
          data: {
            label: "Início do Fluxo"
          }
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
          data: {
            label: "Fim"
          }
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
    };

    const variaveisCorretas = {};

    // Atualizar Flow 6
    const resultado = await sequelize.query(`
      UPDATE "FlowBuilders" 
      SET 
        flow = :flow,
        variables = :variables,
        active = true,
        "triggerType" = 'all',
        priority = 50
      WHERE id = 6 AND "companyId" = 1
      RETURNING id, name
    `, {
      replacements: {
        flow: JSON.stringify(flowCorreto),
        variables: JSON.stringify(variaveisCorretas)
      },
      type: Sequelize.QueryTypes.UPDATE
    });

    if (resultado[1] > 0) {
      console.log('✅ Flow 6 corrigido com sucesso!');
      console.log('📋 Estrutura aplicada:');
      console.log('   - Início → Mensagem ("asdadasdasdasdasd") → Fim');
      console.log('   - TriggerType: all');
      console.log('   - Prioridade: 50');
      console.log('   - Ativo: true');
    } else {
      console.log('❌ Flow 6 não encontrado ou não atualizado');
    }

    // Verificar se a correção funcionou
    console.log('\n🔍 VERIFICANDO CORREÇÃO:');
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
      
      try {
        const flowData = JSON.parse(flow.flow);
        console.log(`   ✅ Nodes: ${flowData.nodes.length}`);
        console.log(`   ✅ Connections: ${flowData.connections.length}`);
        
        flowData.nodes.forEach(node => {
          if (node.type === 'singleBlock') {
            const message = node.data.elements?.[0]?.value || 'sem mensagem';
            console.log(`   📝 Mensagem configurada: "${message}"`);
          }
        });
      } catch (e) {
        console.log(`   ❌ Ainda há erro no JSON: ${e.message}`);
      }
      
      try {
        const variables = JSON.parse(flow.variables);
        console.log(`   ✅ Variáveis: ${Object.keys(variables).length} definidas`);
      } catch (e) {
        console.log(`   ❌ Ainda há erro nas variáveis: ${e.message}`);
      }
    }

    console.log('\n🎯 PRÓXIMOS PASSOS:');
    console.log('1. Teste enviando "oi" novamente como Arly');
    console.log('2. O Flow 6 agora deve executar e enviar: "asdadasdasdasdasd"');
    console.log('3. Se ainda não funcionar, verifique os logs do backend (npm run dev)');

  } catch (error) {
    console.error('❌ Erro ao corrigir flow:', error);
  } finally {
    await sequelize.close();
  }
}

corrigirFlow6();