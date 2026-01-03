import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se a tabela Pipelines existe
    const [tables] = await queryInterface.sequelize.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_name = 'Pipelines';
    `);
    
    if ((tables as any[]).length === 0) {
      // Tabela ainda não existe, pular esta migration
      return;
    }

    // Verificar se o enum existe e adicionar 'leads' se não existir
    try {
      const [enumExists] = await queryInterface.sequelize.query(`
        SELECT EXISTS (
          SELECT 1 FROM pg_type WHERE typname = 'enum_Pipelines_type'
        ) as exists;
      `);
      
      if ((enumExists as any[])[0]?.exists) {
        // Verificar se 'leads' já existe no enum
        const [leadsExists] = await queryInterface.sequelize.query(`
          SELECT EXISTS (
            SELECT 1 FROM pg_enum 
            WHERE enumlabel = 'leads' 
            AND enumtypid = (
              SELECT oid FROM pg_type WHERE typname = 'enum_Pipelines_type'
            )
          ) as exists;
        `);
        
        if (!(leadsExists as any[])[0]?.exists) {
          await queryInterface.sequelize.query(`
            ALTER TYPE "enum_Pipelines_type" ADD VALUE 'leads';
          `);
        }
      }
    } catch (err: any) {
      console.error("Erro ao adicionar 'leads' ao enum:", err);
      // Não falhar a migration se houver erro
    }
  },

  down: async (queryInterface: QueryInterface) => {
    // Não é possível remover um valor de enum no PostgreSQL facilmente
    // Deixar vazio ou implementar lógica mais complexa se necessário
    // Por enquanto, apenas não fazer nada no down
  }
};

