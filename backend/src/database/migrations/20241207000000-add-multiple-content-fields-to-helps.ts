import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const tableDescription: any = await queryInterface.describeTable("Helps");
    
    const promises = [];
    
    if (!tableDescription || !tableDescription.textItems) {
      promises.push(
        queryInterface.addColumn("Helps", "textItems", {
          type: DataTypes.JSON,
          allowNull: true,
          defaultValue: null
        })
      );
    }
    
    if (!tableDescription || !tableDescription.imageItems) {
      promises.push(
        queryInterface.addColumn("Helps", "imageItems", {
          type: DataTypes.JSON,
          allowNull: true,
          defaultValue: null
        })
      );
    }
    
    if (!tableDescription || !tableDescription.videoItems) {
      promises.push(
        queryInterface.addColumn("Helps", "videoItems", {
          type: DataTypes.JSON,
          allowNull: true,
          defaultValue: null
        })
      );
    }
    
    return Promise.all(promises);
  },

  down: (queryInterface: QueryInterface) => {
    return Promise.all([
      queryInterface.removeColumn("Helps", "textItems").catch(() => {}),
      queryInterface.removeColumn("Helps", "imageItems").catch(() => {}),
      queryInterface.removeColumn("Helps", "videoItems").catch(() => {})
    ]);
  }
};

