import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const tableDescription: any = await queryInterface.describeTable("Helps");
    
    const promises = [];
    
    if (!tableDescription || !tableDescription.helpType) {
      promises.push(
        queryInterface.addColumn("Helps", "helpType", {
          type: DataTypes.ENUM("general", "contextual"),
          allowNull: true,
          defaultValue: "general"
        })
      );
    }
    
    if (!tableDescription || !tableDescription.pageKey) {
      promises.push(
        queryInterface.addColumn("Helps", "pageKey", {
          type: DataTypes.STRING,
          allowNull: true
        })
      );
    }
    
    if (!tableDescription || !tableDescription.imageUrl) {
      promises.push(
        queryInterface.addColumn("Helps", "imageUrl", {
          type: DataTypes.STRING(500),
          allowNull: true
        })
      );
    }
    
    if (!tableDescription || !tableDescription.textContent) {
      promises.push(
        queryInterface.addColumn("Helps", "textContent", {
          type: DataTypes.TEXT,
          allowNull: true
        })
      );
    }
    
    return Promise.all(promises);
  },

  down: (queryInterface: QueryInterface) => {
    return Promise.all([
      queryInterface.removeColumn("Helps", "helpType").catch(() => {}),
      queryInterface.removeColumn("Helps", "pageKey").catch(() => {}),
      queryInterface.removeColumn("Helps", "imageUrl").catch(() => {}),
      queryInterface.removeColumn("Helps", "textContent").catch(() => {})
    ]);
  }
};

