import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.addColumn("WhatsappTemplates", "rejectionReason", {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Motivo da rejeição do template pela Meta API"
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeColumn("WhatsappTemplates", "rejectionReason");
  }
};


