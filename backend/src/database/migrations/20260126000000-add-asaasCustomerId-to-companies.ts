import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    try {
      await queryInterface.addColumn("Companies", "asaasCustomerId", {
        type: DataTypes.STRING,
        allowNull: true,
      });
    } catch (e) {
      // ignore if already exists
    }
  },

  down: async (queryInterface: QueryInterface) => {
    try {
      await queryInterface.removeColumn("Companies", "asaasCustomerId");
    } catch (e) {
      // ignore
    }
  }
};
