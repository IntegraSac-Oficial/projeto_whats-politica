import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se as colunas já existem
    const tableDescription: any = await queryInterface.describeTable("Orders");
    
    // Adicionar stageId se não existir
    if (!tableDescription.stageId) {
      await queryInterface.addColumn("Orders", "stageId", {
        type: DataTypes.INTEGER,
        references: { model: "PipelineStages", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true
      });
      
      await queryInterface.addIndex("Orders", ["stageId"]);
    }
    
    // Adicionar pipelineId se não existir
    if (!tableDescription.pipelineId) {
      await queryInterface.addColumn("Orders", "pipelineId", {
        type: DataTypes.INTEGER,
        references: { model: "Pipelines", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true
      });
      
      await queryInterface.addIndex("Orders", ["pipelineId"]);
    }
    
    // Adicionar índice composto para melhor performance
    const indexes: any = await queryInterface.showIndex("Orders");
    const compositeIndexExists = Array.isArray(indexes) && indexes.some(
      (idx: any) => 
        idx.fields && 
        idx.fields.length === 2 && 
        idx.fields.some((f: any) => f.attribute === "pipelineId") &&
        idx.fields.some((f: any) => f.attribute === "stageId")
    );
    
    if (!compositeIndexExists) {
      await queryInterface.addIndex("Orders", ["pipelineId", "stageId"]);
    }
  },

  down: async (queryInterface: QueryInterface) => {
    const tableDescription: any = await queryInterface.describeTable("Orders");
    
    if (tableDescription.stageId) {
      await queryInterface.removeIndex("Orders", ["stageId"]);
      await queryInterface.removeColumn("Orders", "stageId");
    }
    
    if (tableDescription.pipelineId) {
      await queryInterface.removeIndex("Orders", ["pipelineId"]);
      
      // Remover índice composto se existir
      try {
        await queryInterface.removeIndex("Orders", ["pipelineId", "stageId"]);
      } catch (err) {
        // Índice pode não existir, ignorar erro
      }
      
      await queryInterface.removeColumn("Orders", "pipelineId");
    }
  }
};

