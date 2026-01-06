import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const tableName = "Whatsapps";
    const oldColumnName = "flowIdNotPhrase";
    const newColumnName = "flowIdReturning";

    // Verificar se a coluna flowIdReturning já existe
    const [columns] = await queryInterface.sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = '${tableName}' 
      AND column_name = '${newColumnName}';
    `);

    const newColumnExists = Array.isArray(columns) && columns.length > 0;

    if (newColumnExists) {
      // Coluna já existe com o nome correto, não fazer nada
      return Promise.resolve();
    }

    // Verificar se a coluna flowIdNotPhrase existe
    const [oldColumns] = await queryInterface.sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = '${tableName}' 
      AND column_name = '${oldColumnName}';
    `);

    const oldColumnExists = Array.isArray(oldColumns) && oldColumns.length > 0;

    if (oldColumnExists) {
      // Coluna antiga existe, renomear
      await queryInterface.renameColumn(tableName, oldColumnName, newColumnName);
    } else {
      // Coluna antiga não existe, criar diretamente com o nome correto
      // Verificar se a tabela FlowBuilders existe antes de criar foreign key
      const [flowBuildersTables] = await queryInterface.sequelize.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'FlowBuilders';
      `);
      
      const flowBuildersExists = Array.isArray(flowBuildersTables) && flowBuildersTables.length > 0;
      
      // Criar coluna sem foreign key primeiro (a foreign key será adicionada depois pela migração de outubro)
      await queryInterface.addColumn(tableName, newColumnName, {
        type: DataTypes.INTEGER,
        allowNull: true
      });
      
      // Se FlowBuilders existe, adicionar foreign key agora
      if (flowBuildersExists) {
        await queryInterface.sequelize.query(`
          ALTER TABLE "${tableName}" 
          ADD CONSTRAINT "${tableName}_${newColumnName}_fkey" 
          FOREIGN KEY ("${newColumnName}") 
          REFERENCES "FlowBuilders"("id") 
          ON UPDATE CASCADE 
          ON DELETE SET NULL;
        `);
      }
    }
  },

  down: async (queryInterface: QueryInterface) => {
    const tableName = "Whatsapps";
    const oldColumnName = "flowIdNotPhrase";
    const newColumnName = "flowIdReturning";

    // Verificar se a coluna flowIdReturning existe
    const [columns] = await queryInterface.sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = '${tableName}' 
      AND column_name = '${newColumnName}';
    `);

    const newColumnExists = Array.isArray(columns) && columns.length > 0;

    if (newColumnExists) {
      // Verificar se a coluna antiga já existe
      const [oldColumns] = await queryInterface.sequelize.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = '${tableName}' 
        AND column_name = '${oldColumnName}';
      `);

      const oldColumnExists = Array.isArray(oldColumns) && oldColumns.length > 0;

      if (!oldColumnExists) {
        // Renomear de volta para flowIdNotPhrase
        await queryInterface.renameColumn(tableName, newColumnName, oldColumnName);
      }
    }
  }
};

