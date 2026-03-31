/**
 * Script para geocodificar contatos existentes que têm endereço mas não têm coordenadas
 * 
 * Uso: node geocodificar_contatos_existentes.js
 */

const { Sequelize } = require('sequelize');
const axios = require('axios');

// Configuração do banco de dados - ajuste conforme seu .env
const sequelize = new Sequelize(
  process.env.DB_NAME || 'helpchats',
  process.env.DB_USER || 'postgres',
  process.env.DB_PASS || 'postgres',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: false
  }
);

// Função para validar CEP
function isValidCEP(cep) {
  if (!cep) return false;
  const cleaned = cep.replace(/\D/g, '');
  return cleaned.length === 8;
}

// Função para limpar CEP
function stripCEP(cep) {
  return cep.replace(/\D/g, '');
}

// Função para geocodificar por CEP
async function geocodeByCEP(cep) {
  try {
    const stripped = stripCEP(cep);
    
    if (!isValidCEP(stripped)) {
      return null;
    }

    // 1. Buscar endereço no ViaCEP
    const viaCepResponse = await axios.get(
      `https://viacep.com.br/ws/${stripped}/json/`,
      { timeout: 5000 }
    );

    if (viaCepResponse.data.erro) {
      console.log(`   ⚠️  CEP ${cep} não encontrado no ViaCEP`);
      return null;
    }

    const addressParts = [
      viaCepResponse.data.logradouro,
      viaCepResponse.data.bairro,
      viaCepResponse.data.localidade,
      viaCepResponse.data.uf,
      'Brasil'
    ].filter(Boolean);

    const address = addressParts.join(', ');

    // 2. Buscar coordenadas no Nominatim
    const nominatimResponse = await axios.get(
      'https://nominatim.openstreetmap.org/search',
      {
        params: {
          format: 'json',
          q: address
        },
        headers: {
          'User-Agent': 'HelpChats-CRM/1.0 (geocoding-script)'
        },
        timeout: 5000
      }
    );

    if (!nominatimResponse.data || nominatimResponse.data.length === 0) {
      console.log(`   ⚠️  Nenhum resultado Nominatim para: ${address}`);
      return null;
    }

    const first = nominatimResponse.data[0];
    const latitude = parseFloat(first.lat);
    const longitude = parseFloat(first.lon);

    if (isNaN(latitude) || isNaN(longitude)) {
      return null;
    }

    return { latitude, longitude };
  } catch (error) {
    console.log(`   ❌ Erro ao geocodificar CEP ${cep}: ${error.message}`);
    return null;
  }
}

// Função para geocodificar por endereço completo
async function geocodeByAddress(street, neighborhood, city, state) {
  try {
    const addressParts = [street, neighborhood, city, state, 'Brasil'].filter(Boolean);
    
    if (addressParts.length < 2) {
      return null;
    }

    const address = addressParts.join(', ');

    const response = await axios.get(
      'https://nominatim.openstreetmap.org/search',
      {
        params: {
          format: 'json',
          q: address
        },
        headers: {
          'User-Agent': 'HelpChats-CRM/1.0 (geocoding-script)'
        },
        timeout: 5000
      }
    );

    if (!response.data || response.data.length === 0) {
      return null;
    }

    const first = response.data[0];
    const latitude = parseFloat(first.lat);
    const longitude = parseFloat(first.lon);

    if (isNaN(latitude) || isNaN(longitude)) {
      return null;
    }

    return { latitude, longitude };
  } catch (error) {
    console.log(`   ❌ Erro ao geocodificar endereço: ${error.message}`);
    return null;
  }
}

// Função principal
async function main() {
  console.log('🚀 Iniciando geocodificação de contatos existentes...\n');

  try {
    // Testar conexão
    await sequelize.authenticate();
    console.log('✅ Conectado ao banco de dados\n');

    // Buscar contatos sem coordenadas mas com endereço
    const [contacts] = await sequelize.query(`
      SELECT 
        id, 
        name, 
        cep, 
        street, 
        neighborhood, 
        city, 
        state,
        latitude,
        longitude
      FROM "Contacts"
      WHERE 
        (latitude IS NULL OR longitude IS NULL)
        AND (
          (cep IS NOT NULL AND cep != '') OR
          (street IS NOT NULL AND street != '') OR
          (neighborhood IS NOT NULL AND neighborhood != '') OR
          (city IS NOT NULL AND city != '')
        )
      ORDER BY id
      LIMIT 500
    `);

    console.log(`📊 Encontrados ${contacts.length} contatos para geocodificar\n`);

    if (contacts.length === 0) {
      console.log('✅ Todos os contatos já estão geocodificados!\n');
      process.exit(0);
    }

    let geocoded = 0;
    let failed = 0;

    for (let i = 0; i < contacts.length; i++) {
      const contact = contacts[i];
      console.log(`\n[${i + 1}/${contacts.length}] Processando: ${contact.name} (ID: ${contact.id})`);

      let result = null;

      // Prioridade 1: Geocodificar por CEP
      if (contact.cep) {
        console.log(`   🔍 Tentando por CEP: ${contact.cep}`);
        result = await geocodeByCEP(contact.cep);
      }

      // Prioridade 2: Geocodificar por endereço completo
      if (!result && (contact.street || contact.neighborhood || contact.city)) {
        const addr = [contact.street, contact.neighborhood, contact.city, contact.state]
          .filter(Boolean)
          .join(', ');
        console.log(`   🔍 Tentando por endereço: ${addr}`);
        result = await geocodeByAddress(
          contact.street,
          contact.neighborhood,
          contact.city,
          contact.state
        );
      }

      if (result) {
        // Atualizar contato no banco
        await sequelize.query(`
          UPDATE "Contacts"
          SET 
            latitude = :latitude,
            longitude = :longitude,
            "updatedAt" = NOW()
          WHERE id = :id
        `, {
          replacements: {
            id: contact.id,
            latitude: result.latitude,
            longitude: result.longitude
          }
        });

        console.log(`   ✅ Geocodificado: (${result.latitude}, ${result.longitude})`);
        geocoded++;
      } else {
        console.log(`   ❌ Não foi possível geocodificar`);
        failed++;
      }

      // Rate limiting: aguardar 1.2s entre requisições (Nominatim permite 1 req/s)
      if (i < contacts.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1200));
      }
    }

    console.log('\n' + '='.repeat(60));
    console.log('📊 RESUMO:');
    console.log('='.repeat(60));
    console.log(`✅ Geocodificados com sucesso: ${geocoded}`);
    console.log(`❌ Falhas: ${failed}`);
    console.log(`📍 Total processado: ${contacts.length}`);
    console.log('='.repeat(60) + '\n');

    console.log('✨ Processo concluído!\n');
    console.log('💡 Dica: Acesse o mapa interativo para ver os contatos geocodificados.\n');

  } catch (error) {
    console.error('❌ Erro:', error.message);
    console.error(error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

// Executar
main();
