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
      // (caso de instalação do zero onde a migração de outubro ainda não foi executada)
      await queryInterface.addColumn(tableName, newColumnName, {
        type: DataTypes.INTEGER,
        references: { model: "FlowBuilders", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true
      });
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

