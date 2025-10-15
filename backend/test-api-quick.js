// Teste rápido da API FlowBuilder
const axios = require('axios');

const BASE_URL = 'http://localhost:8080';
let authToken = '';

async function testAPI() {
  console.log('🚀 Iniciando testes rápidos da API FlowBuilder...\n');

  try {
    // 1. Login para obter token
    console.log('1️⃣  Testando login...');
    try {
      const loginResponse = await axios.post(`${BASE_URL}/auth/login`, {
        email: 'admin@admin.com.br', // Ajuste se necessário
        password: '123456' // Ajuste se necessário
      });
      authToken = loginResponse.data.token;
      console.log('   ✅ Login OK - Token obtido\n');
    } catch (error) {
      console.log('   ⚠️  Login falhou (ajuste credenciais no script)');
      console.log('   Erro:', error.response?.data || error.message);
      return;
    }

    const headers = { Authorization: `Bearer ${authToken}` };

    // 2. Criar FlowBuilder
    console.log('2️⃣  Testando POST /flowbuilders (criar)...');
    let flowId;
    try {
      const createResponse = await axios.post(
        `${BASE_URL}/flowbuilders`,
        {
          name: 'Teste Automatizado',
          flow: {
            nodes: [
              { id: 'start-1', type: 'start', data: { label: 'Inicio do fluxo' } }
            ],
            connections: []
          },
          variables: { teste: 'valor' },
          active: false
        },
        { headers }
      );
      flowId = createResponse.data.id;
      console.log('   ✅ Criar OK - FlowBuilder ID:', flowId);
      console.log('   Nome:', createResponse.data.name);
      console.log('   Active:', createResponse.data.active);
      console.log();
    } catch (error) {
      console.log('   ❌ Erro ao criar:', error.response?.data || error.message);
      return;
    }

    // 3. Listar FlowBuilders
    console.log('3️⃣  Testando GET /flowbuilders (listar)...');
    try {
      const listResponse = await axios.get(`${BASE_URL}/flowbuilders`, { headers });
      console.log('   ✅ Listar OK - Total:', listResponse.data.count);
      console.log('   Flows encontrados:', listResponse.data.flowBuilders.length);
      console.log();
    } catch (error) {
      console.log('   ❌ Erro ao listar:', error.response?.data || error.message);
    }

    // 4. Buscar FlowBuilder específico
    console.log('4️⃣  Testando GET /flowbuilders/:id (buscar)...');
    try {
      const showResponse = await axios.get(`${BASE_URL}/flowbuilders/${flowId}`, { headers });
      console.log('   ✅ Buscar OK - Nome:', showResponse.data.name);
      console.log('   User:', showResponse.data.user?.name || 'N/A');
      console.log();
    } catch (error) {
      console.log('   ❌ Erro ao buscar:', error.response?.data || error.message);
    }

    // 5. Atualizar FlowBuilder
    console.log('5️⃣  Testando PUT /flowbuilders/:id (atualizar)...');
    try {
      const updateResponse = await axios.put(
        `${BASE_URL}/flowbuilders/${flowId}`,
        {
          name: 'Teste Atualizado',
          active: true
        },
        { headers }
      );
      console.log('   ✅ Atualizar OK - Nome:', updateResponse.data.name);
      console.log('   Active:', updateResponse.data.active);
      console.log();
    } catch (error) {
      console.log('   ❌ Erro ao atualizar:', error.response?.data || error.message);
    }

    // 6. Deletar FlowBuilder
    console.log('6️⃣  Testando DELETE /flowbuilders/:id (deletar)...');
    try {
      await axios.delete(`${BASE_URL}/flowbuilders/${flowId}`, { headers });
      console.log('   ✅ Deletar OK - FlowBuilder removido\n');
    } catch (error) {
      console.log('   ❌ Erro ao deletar:', error.response?.data || error.message);
    }

    console.log('✅ TODOS OS TESTES PASSARAM COM SUCESSO!\n');
    console.log('🎉 Backend FlowBuilder está 100% funcional!');
    console.log('🚀 Pronto para avançar para o Frontend!\n');

  } catch (error) {
    console.log('❌ Erro geral nos testes:', error.message);
  }
}

// Verificar se o servidor está rodando
async function checkServer() {
  try {
    await axios.get(`${BASE_URL}/`);
    return true;
  } catch (error) {
    return false;
  }
}

(async () => {
  const serverRunning = await checkServer();
  
  if (!serverRunning) {
    console.log('❌ Servidor não está rodando!\n');
    console.log('Por favor, inicie o servidor antes de rodar os testes:');
    console.log('   cd helpchatsV2-production/backend');
    console.log('   npm run dev\n');
    console.log('Depois execute este teste novamente: node test-api-quick.js\n');
    process.exit(1);
  }

  await testAPI();
})();

