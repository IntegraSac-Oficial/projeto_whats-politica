require('dotenv').config();
const { Sequelize } = require('sequelize');

// Configuração do banco de dados
const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: console.log
  }
);

async function adicionarCancelledEnum() {
  try {
    console.log('🔄 Adicionando "cancelled" ao enum enum_FlowExecutions_status...');
    
    await sequelize.query(`
      ALTER TYPE "enum_FlowExecutions_status" 
      ADD VALUE IF NOT EXISTS 'cancelled';
    `);
    
    console.log('✅ Valor "cancelled" adicionado ao enum com sucesso!');
    
    // Verificar se foi adicionado
    const [result] = await sequelize.query(`
      SELECT unnest(enum_range(NULL::"enum_FlowExecutions_status")) AS value;
    `);
    
    console.log('\n📋 Valores atuais do enum:');
    result.forEach(row => {
      console.log(`   - ${row.value}`);
    });
    
    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao adicionar valor ao enum:', error.message);
    if (error.message.includes('already exists')) {
      console.log('ℹ️  O valor "cancelled" já existe no enum. Nada a fazer.');
    }
    await sequelize.close();
    process.exit(1);
  }
}

adicionarCancelledEnum();



