/**
 * Script para habilitar grupos em uma instância WhatsApp via API
 * 
 * Uso:
 *   node scripts/enable-groups-via-api.js <TOKEN> [WHATSAPP_ID]
 * 
 * Exemplos:
 *   # Com token (busca o ID automaticamente)
 *   node scripts/enable-groups-via-api.js FnoD9D5jTAZnnYJdTvTghaVAvru2RD
 * 
 *   # Com token e ID (mais rápido)
 *   node scripts/enable-groups-via-api.js FnoD9D5jTAZnnYJdTvTghaVAvru2RD 91
 */

const http = require('http');
const https = require('https');

const token = process.argv[2];
const whatsappId = process.argv[3];

const API_BASE_URL = process.env.API_URL || process.env.APP_URL || 'http://localhost:8080';

if (!token) {
  console.error('❌ Erro: Token não fornecido');
  console.log('\nUso: node scripts/enable-groups-via-api.js <TOKEN> [WHATSAPP_ID]');
  console.log('\nExemplos:');
  console.log('  node scripts/enable-groups-via-api.js FnoD9D5jTAZnnYJdTvTghaVAvru2RD');
  console.log('  node scripts/enable-groups-via-api.js FnoD9D5jTAZnnYJdTvTghaVAvru2RD 91');
  process.exit(1);
}

function makeRequest(url, options, data) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const requestModule = isHttps ? https : http;
    
    const requestOptions = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    const req = requestModule.request(requestOptions, (res) => {
      let body = '';
      
      res.on('data', (chunk) => {
        body += chunk;
      });
      
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({ status: res.statusCode, data: parsed, headers: res.headers });
        } catch (e) {
          resolve({ status: res.statusCode, data: body, headers: res.headers });
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

async function findWhatsappIdByToken(token) {
  try {
    console.log(`🔍 Buscando instância WhatsApp com token: ${token.substring(0, 10)}...`);
    
    const url = `${API_BASE_URL}/whatsapp/`;
    const response = await makeRequest(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json'
      }
    });

    if (response.status !== 200) {
      if (response.status === 401) {
        console.error('❌ Erro de autenticação. Verifique se o token está correto.');
      } else {
        console.error(`❌ Erro ao buscar instância: Status ${response.status}`);
        console.error('Detalhes:', response.data);
      }
      return null;
    }

    const whatsapps = Array.isArray(response.data) ? response.data : (response.data.whatsapps || []);
    
    const whatsapp = whatsapps.find(w => w.token === token);
    
    if (whatsapp) {
      console.log(`✅ Instância encontrada: ID ${whatsapp.id}, Nome: ${whatsapp.name || 'N/A'}`);
      return whatsapp.id;
    }

    console.error('❌ Instância WhatsApp não encontrada com o token fornecido');
    return null;
  } catch (error) {
    console.error(`❌ Erro ao buscar instância: ${error.message}`);
    return null;
  }
}

async function enableGroups(token, whatsappId) {
  try {
    console.log(`\n🔧 Habilitando grupos para a instância ID: ${whatsappId}...`);
    
    const url = `${API_BASE_URL}/whatsapp/${whatsappId}`;
    const response = await makeRequest(url, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    }, { allowGroup: true });

    if (response.status !== 200) {
      if (response.status === 401) {
        console.error('❌ Erro de autenticação. Verifique se o token está correto.');
      } else if (response.status === 403) {
        console.error('❌ Acesso negado. Verifique se o token tem permissão para atualizar esta instância.');
      } else if (response.status === 404) {
        console.error(`❌ Instância WhatsApp com ID ${whatsappId} não encontrada.`);
      } else {
        console.error(`❌ Erro ao habilitar grupos: Status ${response.status}`);
        console.error('Detalhes:', JSON.stringify(response.data, null, 2));
      }
      return false;
    }

    const whatsapp = response.data;
    
    if (whatsapp.allowGroup === true) {
      console.log(`\n✅ Grupos habilitados com sucesso!`);
      console.log(`   Instância: ${whatsapp.name || whatsappId}`);
      console.log(`   AllowGroup: ${whatsapp.allowGroup}`);
      console.log(`   Provider: ${whatsapp.provider || 'N/A'}`);
      console.log(`\n🎉 Agora você pode usar os endpoints de grupos com este token.`);
      return true;
    } else {
      console.error(`\n❌ Erro: AllowGroup ainda está ${whatsapp.allowGroup}`);
      return false;
    }
  } catch (error) {
    console.error(`❌ Erro ao habilitar grupos: ${error.message}`);
    return false;
  }
}

async function main() {
  console.log('🚀 Script de habilitação de grupos via API\n');
  console.log(`📍 URL da API: ${API_BASE_URL}\n`);

  let id = whatsappId ? parseInt(whatsappId) : null;

  // Se não forneceu o ID, buscar pelo token
  if (!id) {
    id = await findWhatsappIdByToken(token);
    if (!id) {
      process.exit(1);
    }
  } else {
    console.log(`📱 Usando ID fornecido: ${id}`);
  }

  // Habilitar grupos
  const success = await enableGroups(token, id);

  process.exit(success ? 0 : 1);
}

main();

