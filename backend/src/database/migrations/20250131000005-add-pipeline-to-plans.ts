import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar e adicionar usePipeline
    const [usePipelineExists] = await queryInterface.sequelize.query(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name = 'Plans' AND column_name = 'usePipeline';
    `);
    
    if ((usePipelineExists as any[]).length === 0) {
      await queryInterface.addColumn("Plans", "usePipeline", {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        allowNull: false
      });
    }

    // Verificar e adicionar maxPipelines
    const [maxPipelinesExists] = await queryInterface.sequelize.query(`
      SELECT column_name FROM information_schema.columns 
      WHERE table_name = 'Plans' AND column_name = 'maxPipelines';
    `);
    
    if ((maxPipelinesExists as any[]).length === 0) {
      await queryInterface.addColumn("Plans", "maxPipelines", {
        type: DataTypes.INTEGER,
        defaultValue: 3,
        allowNull: true
      });
    }
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeColumn("Plans", "usePipeline").catch(() => {});
    await queryInterface.removeColumn("Plans", "maxPipelines").catch(() => {});
  }
};

