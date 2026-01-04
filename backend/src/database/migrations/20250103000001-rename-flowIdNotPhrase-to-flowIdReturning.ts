import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Renomear coluna flowIdNotPhrase para flowIdReturning
    await queryInterface.renameColumn("Whatsapps", "flowIdNotPhrase", "flowIdReturning");
  },

  down: async (queryInterface: QueryInterface) => {
    // Reverter: renomear flowIdReturning de volta para flowIdNotPhrase
    await queryInterface.renameColumn("Whatsapps", "flowIdReturning", "flowIdNotPhrase");
  }
};

