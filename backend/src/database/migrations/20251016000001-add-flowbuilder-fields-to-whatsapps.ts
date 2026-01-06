import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const table = "Whatsapps";
    
    // Verificar se flowIdWelcome já existe
    const [welcomeColumns] = await queryInterface.sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = '${table}' 
      AND column_name = 'flowIdWelcome';
    `);

    const welcomeExists = Array.isArray(welcomeColumns) && welcomeColumns.length > 0;

    if (!welcomeExists) {
      // Verificar se FlowBuilders existe antes de criar foreign key
      const [flowBuildersTables] = await queryInterface.sequelize.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'FlowBuilders';
      `);
      
      const flowBuildersExists = Array.isArray(flowBuildersTables) && flowBuildersTables.length > 0;
      
      // Criar coluna sem foreign key primeiro
      await queryInterface.addColumn(table, "flowIdWelcome", {
        type: DataTypes.INTEGER,
        allowNull: true
      });
      
      // Se FlowBuilders existe, adicionar foreign key
      if (flowBuildersExists) {
        await queryInterface.sequelize.query(`
          ALTER TABLE "${table}" 
          ADD CONSTRAINT "${table}_flowIdWelcome_fkey" 
          FOREIGN KEY ("flowIdWelcome") 
          REFERENCES "FlowBuilders"("id") 
          ON UPDATE CASCADE 
          ON DELETE SET NULL;
        `);
      }
    } else {
      // Se a coluna já existe, verificar se tem foreign key e adicionar se necessário
      try {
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
          const [flowBuildersTables] = await queryInterface.sequelize.query(`
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = 'FlowBuilders';
          `);
          
          const flowBuildersExists = Array.isArray(flowBuildersTables) && flowBuildersTables.length > 0;
          
          if (flowBuildersExists) {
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
    }

    // Verificar se flowIdNotPhrase ou flowIdReturning já existe
    const [notPhraseColumns] = await queryInterface.sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = '${table}' 
      AND column_name IN ('flowIdNotPhrase', 'flowIdReturning');
    `);

    const notPhraseOrReturningExists = Array.isArray(notPhraseColumns) && notPhraseColumns.length > 0;
    
    // Verificar se flowIdReturning existe
    const returningExists = notPhraseOrReturningExists && 
      notPhraseColumns.some((col: any) => col.column_name === 'flowIdReturning');
    
    // Verificar se flowIdNotPhrase existe
    const notPhraseExists = notPhraseOrReturningExists && 
      notPhraseColumns.some((col: any) => col.column_name === 'flowIdNotPhrase');

    if (!notPhraseOrReturningExists) {
      // Se nenhuma das duas colunas existe, criar flowIdReturning diretamente
      // Verificar se FlowBuilders existe antes de criar foreign key
      const [flowBuildersTables] = await queryInterface.sequelize.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'FlowBuilders';
      `);
      
      const flowBuildersExists = Array.isArray(flowBuildersTables) && flowBuildersTables.length > 0;
      
      // Criar coluna sem foreign key primeiro
      await queryInterface.addColumn(table, "flowIdReturning", {
        type: DataTypes.INTEGER,
        allowNull: true
      });
      
      // Se FlowBuilders existe, adicionar foreign key
      if (flowBuildersExists) {
        await queryInterface.sequelize.query(`
          ALTER TABLE "${table}" 
          ADD CONSTRAINT "${table}_flowIdReturning_fkey" 
          FOREIGN KEY ("flowIdReturning") 
          REFERENCES "FlowBuilders"("id") 
          ON UPDATE CASCADE 
          ON DELETE SET NULL;
        `);
      }
    } else if (notPhraseExists && !returningExists) {
      // Se flowIdNotPhrase existe mas flowIdReturning não, renomear
      await queryInterface.renameColumn(table, "flowIdNotPhrase", "flowIdReturning");
    }
    
    // Verificar se flowIdReturning existe sem foreign key e adicionar se necessário
    if (returningExists || notPhraseOrReturningExists) {
      try {
        // Verificar se a foreign key já existe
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
          // Adicionar foreign key se não existir
          await queryInterface.sequelize.query(`
            ALTER TABLE "${table}" 
            ADD CONSTRAINT "${table}_flowIdReturning_fkey" 
            FOREIGN KEY ("flowIdReturning") 
            REFERENCES "FlowBuilders"("id") 
            ON UPDATE CASCADE 
            ON DELETE SET NULL;
          `);
        }
      } catch (err: any) {
        // Se der erro (ex: constraint já existe com outro nome), ignorar
        console.log("Erro ao adicionar foreign key para flowIdReturning:", err.message);
      }
    }
  },

  down: (queryInterface: QueryInterface) => {
    return Promise.all([
      queryInterface.removeColumn("Whatsapps", "flowIdWelcome"),
      queryInterface.removeColumn("Whatsapps", "flowIdNotPhrase")
    ]);
  }
};

