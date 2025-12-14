/**
 * Script para habilitar grupos em uma instância WhatsApp diretamente no banco
 * Usa Sequelize para conexão direta (não precisa de API)
 * 
 * Uso:
 *   node scripts/enable-groups-direct.js <TOKEN>
 * 
 * Exemplo:
 *   node scripts/enable-groups-direct.js FnoD9D5jTAZnnYJdTvTghaVAvru2RD
 */

require('dotenv').config();
const { Sequelize, DataTypes } = require('sequelize');

const token = process.argv[2];

if (!token) {
  console.error('❌ Erro: Token não fornecido');
  console.log('\nUso: node scripts/enable-groups-direct.js <TOKEN>');
  console.log('Exemplo: node scripts/enable-groups-direct.js FnoD9D5jTAZnnYJdTvTghaVAvru2RD');
  process.exit(1);
}

// Configuração do Sequelize
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: process.env.DB_DIALECT || 'postgres',
    logging: false,
    pool: {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

// Modelo simples do Whatsapp
const Whatsapp = sequelize.define('Whatsapp', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: DataTypes.TEXT,
  token: DataTypes.TEXT,
  allowGroup: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  provider: DataTypes.STRING,
  channel: DataTypes.STRING
}, {
  tableName: 'Whatsapps',
  timestamps: true,
  underscored: false
});

async function enableGroups() {
  try {
    // Testar conexão
    await sequelize.authenticate();
    console.log('✅ Conectado ao banco de dados\n');

    // Buscar instância pelo token
    const whatsapp = await Whatsapp.findOne({ 
      where: { token },
      attributes: ['id', 'name', 'token', 'allowGroup', 'provider', 'channel']
    });

    if (!whatsapp) {
      console.error(`❌ Instância WhatsApp não encontrada com o token: ${token}`);
      process.exit(1);
    }

    console.log('📱 Instância encontrada:');
    console.log(`   ID: ${whatsapp.id}`);
    console.log(`   Nome: ${whatsapp.name || 'N/A'}`);
    console.log(`   Provider: ${whatsapp.provider || 'N/A'}`);
    console.log(`   Channel: ${whatsapp.channel || 'N/A'}`);
    console.log(`   AllowGroup atual: ${whatsapp.allowGroup}\n`);

    if (whatsapp.allowGroup) {
      console.log('✅ Grupos já estão habilitados para esta instância!');
      await sequelize.close();
      process.exit(0);
    }

    // Atualizar allowGroup
    await whatsapp.update({ allowGroup: true });
    await whatsapp.reload();

    console.log('✅ Grupos habilitados com sucesso!');
    console.log(`   AllowGroup atualizado: ${whatsapp.allowGroup}`);
    console.log('\n🎉 Agora você pode usar os endpoints de grupos com este token.');

    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao habilitar grupos:', error.message);
    if (error.original) {
      console.error('Detalhes:', error.original.message);
    }
    await sequelize.close();
    process.exit(1);
  }
}

enableGroups();

