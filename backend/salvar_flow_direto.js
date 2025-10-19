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

async function salvarFlowDireto() {
  try {
    console.log('💾 SALVAMENTO DIRETO NO BANCO\n');

    // Estrutura de exemplo para testar
    const flowEstrutura = {
      nodes: [
        {
          id: "start-1",
          type: "start",
          position: { x: 100, y: 100 },
          data: { label: "Início" }
        },
        {
          id: "singleBlock-1",
          type: "singleBlock",
          position: { x: 300, y: 200 },
          data: {
            label: "Mensagem",
            elements: [
              { number: 1, type: "message", value: "TESTE SALVAMENTO DIRETO - Mensagem 1" },
              { number: 2, type: "message", value: "TESTE SALVAMENTO DIRETO - Mensagem 2" },
              { number: 3, type: "interval", value: "3" },
              { number: 4, type: "message", value: "TESTE SALVAMENTO DIRETO - Mensagem 3" }
            ],
            seq: [1, 2, 3, 4]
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
        { id: "conn-1", source: "start-1", target: "singleBlock-1" },
        { id: "conn-2", source: "singleBlock-1", target: "end-1" }
      ]
    };

    console.log('1️⃣ Salvando Flow 6 diretamente no banco...');
    
    const resultado = await sequelize.query(`
      UPDATE "FlowBuilders" 
      SET 
        flow = :flow,
        variables = :variables,
        "updatedAt" = NOW()
      WHERE id = 6 AND "companyId" = 1
      RETURNING id, name, "updatedAt"
    `, {
      replacements: {
        flow: JSON.stringify(flowEstrutura),
        variables: JSON.stringify({})
      },
      type: Sequelize.QueryTypes.UPDATE
    });

    if (resultado[1] > 0) {
      console.log('✅ Flow 6 salvo com sucesso!');
      console.log(`   Atualizado em: ${new Date().toLocaleString('pt-BR')}`);
    } else {
      console.log('❌ Flow 6 não encontrado');
    }

    // Verificar se foi salvo
    console.log('\n2️⃣ Verificando se foi salvo...');
    const verificacao = await sequelize.query(`
      SELECT id, name, flow, "updatedAt"
      FROM "FlowBuilders" 
      WHERE id = 6 AND "companyId" = 1
    `, { type: Sequelize.QueryTypes.SELECT });

    if (verificacao.length > 0) {
      const flow = verificacao[0];
      console.log('✅ Flow encontrado:');
      console.log(`   ID: ${flow.id}`);
      console.log(`   Nome: ${flow.name}`);
      console.log(`   Última atualização: ${new Date(flow.updatedAt).toLocaleString('pt-BR')}`);
      
      if (flow.flow && flow.flow.nodes) {
        const singleBlockNode = flow.flow.nodes.find(n => n.type === 'singleBlock');
        if (singleBlockNode && singleBlockNode.data && singleBlockNode.data.elements) {
          console.log('\n   📋 Elementos salvos:');
          singleBlockNode.data.elements.forEach((el, idx) => {
            console.log(`      ${idx + 1}. ${el.type}: "${el.value}"`);
          });
        }
      }
    }

    console.log('\n🎯 TESTE AGORA:');
    console.log('Envie "oi" como Arly e deve receber as mensagens atualizadas!');

  } catch (error) {
    console.error('❌ Erro:', error);
  } finally {
    await sequelize.close();
  }
}

salvarFlowDireto();