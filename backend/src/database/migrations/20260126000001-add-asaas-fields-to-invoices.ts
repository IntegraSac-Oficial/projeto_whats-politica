import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    try {
      await queryInterface.addColumn("Invoices", "asaasPaymentId", {
        type: DataTypes.STRING,
        allowNull: true,
      });
    } catch (e) {
      // ignore if already exists
    }

    try {
      await queryInterface.addColumn("Invoices", "paymentGateway", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: "gerencianet",
      });
    } catch (e) {
      // ignore if already exists
    }

    try {
      await queryInterface.addColumn("Invoices", "billingType", {
        type: DataTypes.STRING,
        allowNull: true,
      });
    } catch (e) {
      // ignore if already exists
    }
  },

  down: async (queryInterface: QueryInterface) => {
    try {
      await queryInterface.removeColumn("Invoices", "asaasPaymentId");
    } catch (e) {
      // ignore
    }

    try {
      await queryInterface.removeColumn("Invoices", "paymentGateway");
    } catch (e) {
      // ignore
    }

    try {
      await queryInterface.removeColumn("Invoices", "billingType");
    } catch (e) {
      // ignore
    }
  }
};
