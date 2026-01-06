import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se a tabela Pipelines existe
    const tables = await queryInterface.sequelize.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name = 'Pipelines';
    `);
    
    const tableList = tables && tables[0] ? tables[0] : [];
    
    if (!Array.isArray(tableList) || tableList.length === 0) {
      // Tabela ainda não existe, pular esta migration
      return Promise.resolve();
    }

    // Verificar se o enum existe e adicionar 'leads' se não existir
    try {
      const enumExistsResult = await queryInterface.sequelize.query(`
        SELECT EXISTS (
          SELECT 1 FROM pg_type WHERE typname = 'enum_Pipelines_type'
        ) as exists;
      `);
      
      const enumExistsArray = enumExistsResult && enumExistsResult[0] ? enumExistsResult[0] : [];
      const enumExists = Array.isArray(enumExistsArray) && enumExistsArray[0] ? (enumExistsArray as any[])[0]?.exists : false;
      
      if (enumExists) {
        // Verificar se 'leads' já existe no enum
        const leadsExistsResult = await queryInterface.sequelize.query(`
          SELECT EXISTS (
            SELECT 1 FROM pg_enum 
            WHERE enumlabel = 'leads' 
            AND enumtypid = (
              SELECT oid FROM pg_type WHERE typname = 'enum_Pipelines_type'
            )
          ) as exists;
        `);
        
        const leadsExistsArray = leadsExistsResult && leadsExistsResult[0] ? leadsExistsResult[0] : [];
        const leadsExists = Array.isArray(leadsExistsArray) && leadsExistsArray[0] ? (leadsExistsArray as any[])[0]?.exists : false;
        
        if (!leadsExists) {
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

