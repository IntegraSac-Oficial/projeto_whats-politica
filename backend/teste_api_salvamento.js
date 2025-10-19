const axios = require('axios');

async function testeApiSalvamento() {
  try {
    console.log('🧪 TESTE DA API DE SALVAMENTO\n');

    const baseURL = 'http://localhost:8080';
    
    // Primeiro, fazer login para obter token
    console.log('1️⃣ Fazendo login...');
    const loginResponse = await axios.post(`${baseURL}/auth/login`, {
      email: 'admin@onticket.club',
      password: '123456'
    });

    const token = loginResponse.data.token;
    console.log('✅ Login realizado com sucesso');

    const headers = {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };

    // Testar endpoint de salvamento
    console.log('\n2️⃣ Testando endpoint POST /flowbuilder/flow...');
    
    const flowData = {
      flowBuilderId: 6,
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
              { number: 1, type: "message", value: "TESTE API - Mensagem 1" },
              { number: 2, type: "message", value: "TESTE API - Mensagem 2" }
            ],
            seq: [1, 2]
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
      ],
      variables: {}
    };

    console.log('📤 Enviando dados:', JSON.stringify(flowData, null, 2));

    const saveResponse = await axios.post(`${baseURL}/flowbuilder/flow`, flowData, { headers });
    
    console.log('✅ Resposta da API:', saveResponse.data);
    console.log('✅ Status:', saveResponse.status);

    // Verificar se foi salvo no banco
    console.log('\n3️⃣ Verificando se foi salvo no banco...');
    const { Sequelize } = require('sequelize');
    
    const sequelize = new Sequelize({
      dialect: 'postgres',
      host: 'localhost',
      port: 5432,
      database: 'onticket',
      username: 'onticket',
      password: '123456',
      logging: false
    });

    const flow6 = await sequelize.query(`
      SELECT id, name, flow, "updatedAt"
      FROM "FlowBuilders" 
      WHERE id = 6 AND "companyId" = 1
    `, { type: Sequelize.QueryTypes.SELECT });

    if (flow6.length > 0) {
      console.log('✅ Flow encontrado no banco:');
      console.log(`   ID: ${flow6[0].id}`);
      console.log(`   Nome: ${flow6[0].name}`);
      console.log(`   Última atualização: ${new Date(flow6[0].updatedAt).toLocaleString('pt-BR')}`);
      
      if (flow6[0].flow && flow6[0].flow.nodes) {
        const singleBlockNode = flow6[0].flow.nodes.find(n => n.type === 'singleBlock');
        if (singleBlockNode && singleBlockNode.data && singleBlockNode.data.elements) {
          console.log('   📋 Elementos salvos:');
          singleBlockNode.data.elements.forEach((el, idx) => {
            console.log(`      ${idx + 1}. ${el.type}: "${el.value}"`);
          });
        }
      }
    } else {
      console.log('❌ Flow não encontrado no banco');
    }

    await sequelize.close();

  } catch (error) {
    console.error('❌ Erro no teste:', error.response?.data || error.message);
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Headers:', error.response.headers);
    }
  }
}

testeApiSalvamento();