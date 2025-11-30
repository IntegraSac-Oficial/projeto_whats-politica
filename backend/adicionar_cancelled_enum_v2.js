require('dotenv').config();
const { Pool } = require('pg');

// Configuração do banco de dados usando Pool diretamente
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  max: 1
});

async function adicionarCancelledEnum() {
  const client = await pool.connect();
  try {
    console.log('🔄 Verificando valores atuais do enum...\n');
    
    // Verificar valores atuais
    const checkResult = await client.query(`
      SELECT unnest(enum_range(NULL::"enum_FlowExecutions_status")) AS value
      ORDER BY value;
    `);
    
    console.log('📋 Valores atuais do enum:');
    const valores = checkResult.rows.map(row => row.value);
    valores.forEach(valor => {
      console.log(`   - ${valor}`);
    });
    
    if (valores.includes('cancelled')) {
      console.log('\n✅ O valor "cancelled" já existe no enum!');
    } else {
      console.log('\n❌ O valor "cancelled" NÃO existe. Adicionando...\n');
      
      // Adicionar o valor ao enum
      await client.query(`
        ALTER TYPE "enum_FlowExecutions_status" 
        ADD VALUE IF NOT EXISTS 'cancelled';
      `);
      
      console.log('✅ Comando executado. Verificando novamente...\n');
      
      // Verificar novamente
      const verifyResult = await client.query(`
        SELECT unnest(enum_range(NULL::"enum_FlowExecutions_status")) AS value
        ORDER BY value;
      `);
      
      console.log('📋 Valores após adição:');
      const novosValores = verifyResult.rows.map(row => row.value);
      novosValores.forEach(valor => {
        console.log(`   - ${valor}`);
      });
      
      if (novosValores.includes('cancelled')) {
        console.log('\n✅ SUCESSO! O valor "cancelled" foi adicionado ao enum!');
      } else {
        console.log('\n⚠️  ATENÇÃO: O valor ainda não aparece. Pode ser necessário reiniciar a conexão do Sequelize.');
      }
    }
    
    await client.release();
    await pool.end();
    process.exit(0);
  } catch (error) {
    console.error('❌ Erro:', error.message);
    console.error(error);
    await client.release();
    await pool.end();
    process.exit(1);
  }
}

adicionarCancelledEnum();


