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
    logging: false
  }
);

async function verificarEnum() {
  try {
    console.log('🔍 Verificando valores do enum enum_FlowExecutions_status...\n');
    
    // Verificar valores atuais do enum
    const [result] = await sequelize.query(`
      SELECT unnest(enum_range(NULL::"enum_FlowExecutions_status")) AS value
      ORDER BY value;
    `);
    
    console.log('📋 Valores atuais do enum:');
    const valores = result.map(row => row.value);
    valores.forEach(valor => {
      console.log(`   - ${valor}`);
    });
    
    const temCancelled = valores.includes('cancelled');
    
    if (!temCancelled) {
      console.log('\n❌ O valor "cancelled" NÃO existe no enum!');
      console.log('🔄 Tentando adicionar...\n');
      
      try {
        await sequelize.query(`
          ALTER TYPE "enum_FlowExecutions_status" 
          ADD VALUE IF NOT EXISTS 'cancelled';
        `);
        
        console.log('✅ Valor "cancelled" adicionado com sucesso!');
        
        // Verificar novamente
        const [result2] = await sequelize.query(`
          SELECT unnest(enum_range(NULL::"enum_FlowExecutions_status")) AS value
          ORDER BY value;
        `);
        
        console.log('\n📋 Valores após adição:');
        result2.forEach(row => {
          console.log(`   - ${row.value}`);
        });
      } catch (error) {
        console.error('❌ Erro ao adicionar valor:', error.message);
        if (error.message.includes('already exists')) {
          console.log('ℹ️  O valor já existe (pode ser cache do Sequelize)');
        }
      }
    } else {
      console.log('\n✅ O valor "cancelled" já existe no enum!');
    }
    
    await sequelize.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro ao verificar enum:', error.message);
    console.error(error);
    await sequelize.close();
    process.exit(1);
  }
}

verificarEnum();


