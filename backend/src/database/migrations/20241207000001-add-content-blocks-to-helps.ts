import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const tableDescription: any = await queryInterface.describeTable("Helps");
    
    if (!tableDescription || !tableDescription.contentBlocks) {
      return queryInterface.addColumn("Helps", "contentBlocks", {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: null
      });
    }
    
    return Promise.resolve();
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.removeColumn("Helps", "contentBlocks").catch(() => {});
  }
};

