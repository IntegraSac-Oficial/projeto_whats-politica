/**
 * Script para habilitar grupos em uma instância WhatsApp via API
 * 
 * Uso:
 *   npx ts-node scripts/enable-groups-via-api.ts <TOKEN> [WHATSAPP_ID]
 * 
 * Exemplos:
 *   # Com token (busca o ID automaticamente)
 *   npx ts-node scripts/enable-groups-via-api.ts FnoD9D5jTAZnnYJdTvTghaVAvru2RD
 * 
 *   # Com token e ID (mais rápido)
 *   npx ts-node scripts/enable-groups-via-api.ts FnoD9D5jTAZnnYJdTvTghaVAvru2RD 91
 */

import axios from "axios";

const token = process.argv[2];
const whatsappId = process.argv[3];

const API_BASE_URL = process.env.API_URL || process.env.APP_URL || "http://localhost:8080";

if (!token) {
  console.error("❌ Erro: Token não fornecido");
  console.log("\nUso: npx ts-node scripts/enable-groups-via-api.ts <TOKEN> [WHATSAPP_ID]");
  console.log("\nExemplos:");
  console.log("  npx ts-node scripts/enable-groups-via-api.ts FnoD9D5jTAZnnYJdTvTghaVAvru2RD");
  console.log("  npx ts-node scripts/enable-groups-via-api.ts FnoD9D5jTAZnnYJdTvTghaVAvru2RD 91");
  process.exit(1);
}

async function findWhatsappIdByToken(token: string): Promise<number | null> {
  try {
    console.log(`🔍 Buscando instância WhatsApp com token: ${token.substring(0, 10)}...`);
    
    const response = await axios.get(`${API_BASE_URL}/whatsapp/`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json"
      }
    });

    const whatsapps = Array.isArray(response.data) ? response.data : response.data.whatsapps || [];
    
    const whatsapp = whatsapps.find((w: any) => w.token === token);
    
    if (whatsapp) {
      console.log(`✅ Instância encontrada: ID ${whatsapp.id}, Nome: ${whatsapp.name}`);
      return whatsapp.id;
    }

    console.error(`❌ Instância WhatsApp não encontrada com o token fornecido`);
    return null;
  } catch (error: any) {
    if (error.response?.status === 401) {
      console.error("❌ Erro de autenticação. Verifique se o token está correto.");
    } else {
      console.error(`❌ Erro ao buscar instância: ${error.message}`);
      if (error.response?.data) {
        console.error("Detalhes:", error.response.data);
      }
    }
    return null;
  }
}

async function enableGroups(token: string, whatsappId: number): Promise<boolean> {
  try {
    console.log(`\n🔧 Habilitando grupos para a instância ID: ${whatsappId}...`);
    
    const response = await axios.put(
      `${API_BASE_URL}/whatsapp/${whatsappId}`,
      { allowGroup: true },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json"
        }
      }
    );

    const whatsapp = response.data;
    
    if (whatsapp.allowGroup === true) {
      console.log(`\n✅ Grupos habilitados com sucesso!`);
      console.log(`   Instância: ${whatsapp.name || whatsappId}`);
      console.log(`   AllowGroup: ${whatsapp.allowGroup}`);
      console.log(`   Provider: ${whatsapp.provider || "N/A"}`);
      console.log(`\n🎉 Agora você pode usar os endpoints de grupos com este token.`);
      return true;
    } else {
      console.error(`\n❌ Erro: AllowGroup ainda está ${whatsapp.allowGroup}`);
      return false;
    }
  } catch (error: any) {
    if (error.response?.status === 401) {
      console.error("❌ Erro de autenticação. Verifique se o token está correto.");
    } else if (error.response?.status === 403) {
      console.error("❌ Acesso negado. Verifique se o token tem permissão para atualizar esta instância.");
    } else if (error.response?.status === 404) {
      console.error(`❌ Instância WhatsApp com ID ${whatsappId} não encontrada.`);
    } else {
      console.error(`❌ Erro ao habilitar grupos: ${error.message}`);
      if (error.response?.data) {
        console.error("Detalhes:", JSON.stringify(error.response.data, null, 2));
      }
    }
    return false;
  }
}

async function main() {
  console.log("🚀 Script de habilitação de grupos via API\n");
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

