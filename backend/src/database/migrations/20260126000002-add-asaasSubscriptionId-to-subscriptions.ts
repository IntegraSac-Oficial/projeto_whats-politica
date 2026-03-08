import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    try {
      await queryInterface.addColumn("Subscriptions", "asaasSubscriptionId", {
        type: DataTypes.STRING,
        allowNull: true,
      });
    } catch (e) {
      // ignore if already exists
    }
  },

  down: async (queryInterface: QueryInterface) => {
    try {
      await queryInterface.removeColumn("Subscriptions", "asaasSubscriptionId");
    } catch (e) {
      // ignore
    }
  }
};
