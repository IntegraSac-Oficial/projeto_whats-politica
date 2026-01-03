import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const tableDescription: any = await queryInterface.describeTable("PipelineStages");
    
    // Adicionar isDefaultForNewOrders se não existir
    if (!tableDescription.isDefaultForNewOrders) {
      await queryInterface.addColumn("PipelineStages", "isDefaultForNewOrders", {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      });
      
      // Adicionar índice para melhor performance nas consultas
      await queryInterface.addIndex("PipelineStages", ["isDefaultForNewOrders"]);
    }
  },

  down: async (queryInterface: QueryInterface) => {
    const tableDescription: any = await queryInterface.describeTable("PipelineStages");
    
    if (tableDescription.isDefaultForNewOrders) {
      await queryInterface.removeIndex("PipelineStages", ["isDefaultForNewOrders"]);
      await queryInterface.removeColumn("PipelineStages", "isDefaultForNewOrders");
    }
  }
};

