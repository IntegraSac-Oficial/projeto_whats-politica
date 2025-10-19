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

async function atualizarFlow6Completo() {
  try {
    console.log('🔧 ATUALIZANDO FLOW 6 COM ESTRUTURA COMPLETA\n');

    // Estrutura baseada nas imagens: múltiplas mensagens + intervalo
    const flowCompleto = {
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
            seq: [1, 2, 3, 4], // Sequência: msg1, msg2, intervalo, msg3
            elements: [
              {
                number: 1,
                type: "message",
                value: "teste mensagem 1"
              },
              {
                number: 2,
                type: "message", 
                value: "teste mensagem 2"
              },
              {
                number: 3,
                type: "interval",
                value: "3" // 3 segundos
              },
              {
                number: 4,
                type: "message",
                value: "teste mensagem 3"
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

    console.log('📋 ESTRUTURA QUE SERÁ APLICADA:');
    console.log('   Início → SingleBlock → Fim');
    console.log('   SingleBlock contém:');
    console.log('     1. "teste mensagem 1"');
    console.log('     2. "teste mensagem 2"');
    console.log('     3. Intervalo de 3 segundos');
    console.log('     4. "teste mensagem 3"');

    // Atualizar Flow 6
    await sequelize.query(`
      UPDATE "FlowBuilders" 
      SET 
        flow = $1::jsonb,
        variables = $2::jsonb,
        active = true,
        "triggerType" = 'all',
        priority = 50,
        "updatedAt" = NOW()
      WHERE id = 6 AND "companyId" = 1
    `, {
      bind: [JSON.stringify(flowCompleto), JSON.stringify(variaveisCorretas)],
      type: Sequelize.QueryTypes.UPDATE
    });

    console.log('\n✅ Flow 6 atualizado com sucesso!');

    // Verificar se a atualização funcionou
    console.log('\n🔍 VERIFICANDO ATUALIZAÇÃO:');
    const flowVerificacao = await sequelize.query(`
      SELECT 
        id,
        name,
        active,
        "triggerType",
        priority,
        flow,
        "updatedAt"
      FROM "FlowBuilders"
      WHERE id = 6 AND "companyId" = 1
    `, { type: Sequelize.QueryTypes.SELECT });

    if (flowVerificacao.length > 0) {
      const flow = flowVerificacao[0];
      console.log(`🔄 Flow ${flow.id}: ${flow.name}`);
      console.log(`   Atualizado: ${new Date(flow.updatedAt).toLocaleString('pt-BR')}`);
      console.log(`   Ativo: ${flow.active ? 'SIM' : 'NÃO'}`);
      console.log(`   Tipo: ${flow.triggerType}`);
      console.log(`   Prioridade: ${flow.priority}`);
      
      if (flow.flow && typeof flow.flow === 'object') {
        console.log(`   ✅ Flow JSON válido com ${flow.flow.nodes?.length || 0} nodes`);
        
        const singleBlockNode = flow.flow.nodes?.find(n => n.type === 'singleBlock');
        if (singleBlockNode && singleBlockNode.data?.elements) {
          console.log('\n   📋 ELEMENTOS CONFIGURADOS:');
          singleBlockNode.data.elements.forEach((element, index) => {
            if (element.type === 'message') {
              console.log(`      ${index + 1}. Mensagem: "${element.value}"`);
            } else if (element.type === 'interval') {
              console.log(`      ${index + 1}. Intervalo: ${element.value} segundos`);
            }
          });
          
          console.log(`\n   🔄 Sequência de execução: ${JSON.stringify(singleBlockNode.data.seq)}`);
        }
      }
    }

    console.log('\n🎯 TESTE AGORA:');
    console.log('Envie "oi" como Arly e deve receber:');
    console.log('1. "teste mensagem 1"');
    console.log('2. "teste mensagem 2"');
    console.log('3. [pausa de 3 segundos]');
    console.log('4. "teste mensagem 3"');

    console.log('\n💡 OBSERVAÇÃO:');
    console.log('Se a interface ainda mostra o texto antigo, isso confirma que');
    console.log('o problema é no salvamento da interface, não na execução.');

  } catch (error) {
    console.error('❌ Erro ao atualizar flow:', error);
  } finally {
    await sequelize.close();
  }
}

atualizarFlow6Completo();