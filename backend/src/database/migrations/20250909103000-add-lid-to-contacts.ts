import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    try {
      await queryInterface.addColumn("Contacts", "lid", {
        type: DataTypes.STRING,
        allowNull: true,
      });
    } catch (e) {
      // ignore if already exists
    }
  },

  down: async (queryInterface: QueryInterface) => {
    try {
      await queryInterface.removeColumn("Contacts", "lid");
    } catch (e) {
      // ignore
    }
  }
};
