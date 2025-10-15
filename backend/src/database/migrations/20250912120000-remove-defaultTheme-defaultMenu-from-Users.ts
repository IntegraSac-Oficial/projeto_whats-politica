import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    try {
      await queryInterface.removeColumn("Users", "defaultTheme");
    } catch (e) {}
    try {
      await queryInterface.removeColumn("Users", "defaultMenu");
    } catch (e) {}
  },
  down: async (queryInterface: QueryInterface) => {
    try {
      await queryInterface.addColumn("Users", "defaultTheme", {
        type: DataTypes.STRING,
        defaultValue: "light",
        allowNull: false
      });
    } catch (e) {}
    try {
      await queryInterface.addColumn("Users", "defaultMenu", {
        type: DataTypes.STRING,
        defaultValue: "closed",
        allowNull: false
      });
    } catch (e) {}
  }
};
