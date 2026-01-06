import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Adicionar contactId em ContactListItems para vincular ao contato real
    await queryInterface.addColumn("ContactListItems", "contactId", {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "Contacts",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL"
    });

    // Adicionar tipo de lista (static ou dynamic) em ContactLists
    await queryInterface.addColumn("ContactLists", "type", {
      type: DataTypes.STRING,
      defaultValue: "static",
      allowNull: false
    });

    // Adicionar filtros para listas dinâmicas
    await queryInterface.addColumn("ContactLists", "dynamicFilters", {
      type: DataTypes.TEXT,
      allowNull: true
    });

    // Adicionar última sincronização para listas dinâmicas
    await queryInterface.addColumn("ContactLists", "lastSyncAt", {
      type: DataTypes.DATE,
      allowNull: true
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeColumn("ContactListItems", "contactId");
    await queryInterface.removeColumn("ContactLists", "type");
    await queryInterface.removeColumn("ContactLists", "dynamicFilters");
    await queryInterface.removeColumn("ContactLists", "lastSyncAt");
  }
};

