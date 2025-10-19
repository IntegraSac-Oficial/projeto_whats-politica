import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const table = "Whatsapps";
    
    await queryInterface.addColumn(table, "flowIdWelcome", {
      type: DataTypes.INTEGER,
      references: { model: "FlowBuilders", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
      allowNull: true
    });

    await queryInterface.addColumn(table, "flowIdNotPhrase", {
      type: DataTypes.INTEGER,
      references: { model: "FlowBuilders", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
      allowNull: true
    });
  },

  down: (queryInterface: QueryInterface) => {
    return Promise.all([
      queryInterface.removeColumn("Whatsapps", "flowIdWelcome"),
      queryInterface.removeColumn("Whatsapps", "flowIdNotPhrase")
    ]);
  }
};

