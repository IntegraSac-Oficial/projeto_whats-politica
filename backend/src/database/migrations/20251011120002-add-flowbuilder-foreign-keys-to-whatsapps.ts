import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const table = "Whatsapps";

    // Verificar se FlowBuilders existe
    const [flowBuildersTables] = await queryInterface.sequelize.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'FlowBuilders';
    `);
    
    const flowBuildersExists = Array.isArray(flowBuildersTables) && flowBuildersTables.length > 0;
    
    if (!flowBuildersExists) {
      // Se FlowBuilders não existe, não fazer nada
      return Promise.resolve();
    }

    // Adicionar foreign key para flowIdWelcome se a coluna existe e não tem foreign key
    try {
      const [welcomeColumns] = await queryInterface.sequelize.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = '${table}' 
        AND column_name = 'flowIdWelcome';
      `);
      
      const welcomeExists = Array.isArray(welcomeColumns) && welcomeColumns.length > 0;
      
      if (welcomeExists) {
        const [constraints] = await queryInterface.sequelize.query(`
          SELECT constraint_name 
          FROM information_schema.table_constraints 
          WHERE table_schema = 'public' 
          AND table_name = '${table}' 
          AND constraint_type = 'FOREIGN KEY'
          AND constraint_name LIKE '%flowIdWelcome%';
        `);
        
        const fkExists = Array.isArray(constraints) && constraints.length > 0;
        
        if (!fkExists) {
          await queryInterface.sequelize.query(`
            ALTER TABLE "${table}" 
            ADD CONSTRAINT "${table}_flowIdWelcome_fkey" 
            FOREIGN KEY ("flowIdWelcome") 
            REFERENCES "FlowBuilders"("id") 
            ON UPDATE CASCADE 
            ON DELETE SET NULL;
          `);
        }
      }
    } catch (err: any) {
      console.log("Erro ao adicionar foreign key para flowIdWelcome:", err.message);
    }

    // Adicionar foreign key para flowIdReturning se a coluna existe e não tem foreign key
    try {
      const [returningColumns] = await queryInterface.sequelize.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = '${table}' 
        AND column_name = 'flowIdReturning';
      `);
      
      const returningExists = Array.isArray(returningColumns) && returningColumns.length > 0;
      
      if (returningExists) {
        const [constraints] = await queryInterface.sequelize.query(`
          SELECT constraint_name 
          FROM information_schema.table_constraints 
          WHERE table_schema = 'public' 
          AND table_name = '${table}' 
          AND constraint_type = 'FOREIGN KEY'
          AND constraint_name LIKE '%flowIdReturning%';
        `);
        
        const fkExists = Array.isArray(constraints) && constraints.length > 0;
        
        if (!fkExists) {
          await queryInterface.sequelize.query(`
            ALTER TABLE "${table}" 
            ADD CONSTRAINT "${table}_flowIdReturning_fkey" 
            FOREIGN KEY ("flowIdReturning") 
            REFERENCES "FlowBuilders"("id") 
            ON UPDATE CASCADE 
            ON DELETE SET NULL;
          `);
        }
      }
    } catch (err: any) {
      console.log("Erro ao adicionar foreign key para flowIdReturning:", err.message);
    }
  },

  down: async (queryInterface: QueryInterface) => {
    const table = "Whatsapps";
    
    // Remover foreign keys (se existirem)
    try {
      await queryInterface.sequelize.query(`
        ALTER TABLE "${table}" 
        DROP CONSTRAINT IF EXISTS "${table}_flowIdWelcome_fkey";
      `);
    } catch (err: any) {
      console.log("Erro ao remover foreign key flowIdWelcome:", err.message);
    }
    
    try {
      await queryInterface.sequelize.query(`
        ALTER TABLE "${table}" 
        DROP CONSTRAINT IF EXISTS "${table}_flowIdReturning_fkey";
      `);
    } catch (err: any) {
      console.log("Erro ao remover foreign key flowIdReturning:", err.message);
    }
  }
};









