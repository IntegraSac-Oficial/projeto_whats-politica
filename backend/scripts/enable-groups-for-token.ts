/**
 * Script para habilitar grupos em uma instância WhatsApp pelo token
 * 
 * Uso:
 *   npx ts-node scripts/enable-groups-for-token.ts <TOKEN>
 * 
 * Exemplo:
 *   npx ts-node scripts/enable-groups-for-token.ts FnoD9D5jTAZnnYJdTvTghaVAvru2RD
 */

import Whatsapp from "../src/models/Whatsapp";
import sequelize from "../src/database";

const token = process.argv[2];

if (!token) {
  console.error("❌ Erro: Token não fornecido");
  console.log("\nUso: npx ts-node scripts/enable-groups-for-token.ts <TOKEN>");
  console.log("Exemplo: npx ts-node scripts/enable-groups-for-token.ts FnoD9D5jTAZnnYJdTvTghaVAvru2RD");
  process.exit(1);
}

async function enableGroups() {
  try {
    await sequelize.authenticate();
    console.log("✅ Conectado ao banco de dados");

    const whatsapp = await Whatsapp.findOne({ where: { token } });

    if (!whatsapp) {
      console.error(`❌ Instância WhatsApp não encontrada com o token: ${token}`);
      process.exit(1);
    }

    console.log(`\n📱 Instância encontrada:`);
    console.log(`   ID: ${whatsapp.id}`);
    console.log(`   Nome: ${whatsapp.name}`);
    console.log(`   Provider: ${whatsapp.provider}`);
    console.log(`   Channel: ${whatsapp.channel}`);
    console.log(`   AllowGroup atual: ${whatsapp.allowGroup}`);

    if (whatsapp.allowGroup) {
      console.log(`\n✅ Grupos já estão habilitados para esta instância!`);
      process.exit(0);
    }

    await whatsapp.update({ allowGroup: true });
    await whatsapp.reload();

    console.log(`\n✅ Grupos habilitados com sucesso!`);
    console.log(`   AllowGroup atualizado: ${whatsapp.allowGroup}`);
    console.log(`\n🎉 Agora você pode usar os endpoints de grupos com este token.`);

    await sequelize.close();
    process.exit(0);
  } catch (error: any) {
    console.error("❌ Erro ao habilitar grupos:", error.message);
    console.error(error);
    process.exit(1);
  }
}

enableGroups();

