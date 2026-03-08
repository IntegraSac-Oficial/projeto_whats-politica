import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const tableDesc = await queryInterface.describeTable("Companies");
    if (!tableDesc["lastPreExpirationNotification"]) {
      await queryInterface.addColumn("Companies", "lastPreExpirationNotification", {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null
      });
    }
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeColumn("Companies", "lastPreExpirationNotification");
  }
};
