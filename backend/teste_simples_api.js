const axios = require('axios');

async function testeSimples() {
  try {
    console.log('🧪 TESTE SIMPLES DA API\n');

    const baseURL = 'http://localhost:8080';
    
    // Testar se o servidor está respondendo
    console.log('1️⃣ Testando se servidor está online...');
    try {
      const healthCheck = await axios.get(`${baseURL}/health`, { timeout: 5000 });
      console.log('✅ Servidor online:', healthCheck.status);
    } catch (error) {
      console.log('❌ Servidor offline ou sem rota /health');
      console.log('Tentando rota alternativa...');
      
      try {
        const altCheck = await axios.get(`${baseURL}/`, { timeout: 5000 });
        console.log('✅ Servidor respondendo na rota raiz:', altCheck.status);
      } catch (error2) {
        console.log('❌ Servidor completamente offline');
        console.log('Erro:', error2.message);
        return;
      }
    }

    // Testar rota de login
    console.log('\n2️⃣ Testando rota de login...');
    try {
      const loginResponse = await axios.post(`${baseURL}/auth/login`, {
        email: 'teste@teste.com',
        password: 'senha_errada'
      }, { timeout: 5000 });
      console.log('Resposta inesperada:', loginResponse.status);
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Rota de login funcionando (erro 401 esperado)');
      } else {
        console.log('❌ Problema na rota de login:', error.message);
      }
    }

    // Testar rota do flowbuilder (sem autenticação)
    console.log('\n3️⃣ Testando rota do flowbuilder...');
    try {
      const flowResponse = await axios.get(`${baseURL}/flowbuilder`, { timeout: 5000 });
      console.log('Resposta inesperada (deveria dar erro 401):', flowResponse.status);
    } catch (error) {
      if (error.response && error.response.status === 401) {
        console.log('✅ Rota do flowbuilder funcionando (erro 401 esperado - precisa autenticação)');
      } else {
        console.log('❌ Problema na rota do flowbuilder:', error.message);
      }
    }

    console.log('\n🎯 DIAGNÓSTICO:');
    console.log('Se todas as rotas estão funcionando, o problema pode ser:');
    console.log('1. Frontend não está fazendo as requisições');
    console.log('2. Problema de autenticação/token');
    console.log('3. Erro no JavaScript do frontend');
    console.log('4. Cache do navegador');
    
    console.log('\n💡 PRÓXIMOS PASSOS:');
    console.log('1. Abra o DevTools (F12) no navegador');
    console.log('2. Vá na aba Console e procure por erros');
    console.log('3. Vá na aba Network e veja se aparecem requisições quando edita');
    console.log('4. Recarregue a página com Ctrl+Shift+R (limpa cache)');

  } catch (error) {
    console.error('❌ Erro geral no teste:', error.message);
  }
}

testeSimples();