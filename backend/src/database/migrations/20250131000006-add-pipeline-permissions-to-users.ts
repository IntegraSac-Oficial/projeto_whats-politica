import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se a coluna já existe
    const [columnExists] = await queryInterface.sequelize.query(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name = 'Users' AND column_name = 'allowPipeline';
    `);
    
    if ((columnExists as any[]).length === 0) {
      // Usar VARCHAR em vez de ENUM para evitar problemas de compatibilidade
      await queryInterface.addColumn("Users", "allowPipeline", {
        type: DataTypes.STRING,
        defaultValue: "disabled",
        allowNull: false
      });
    }
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeColumn("Users", "allowPipeline").catch(() => {});
  }
};

