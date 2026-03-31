import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const tableDesc = await queryInterface.describeTable("Companies");
    if (!tableDesc["mandateType"]) {
      await queryInterface.addColumn("Companies", "mandateType", {
        type: DataTypes.STRING,
        allowNull: true,
      });
    }
  },
  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeColumn("Companies", "mandateType");
  },
};
