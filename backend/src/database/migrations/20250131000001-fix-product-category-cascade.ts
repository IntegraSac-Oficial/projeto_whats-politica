import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Remover a constraint antiga
    await queryInterface.removeConstraint("Products", "Products_categoryId_fkey").catch(() => {
      // Ignorar se não existir (pode ter nome diferente)
    });

    // Adicionar nova constraint com SET NULL
    await queryInterface.changeColumn("Products", "categoryId", {
      type: DataTypes.INTEGER,
      references: { model: "ProductCategories", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "SET NULL",
      allowNull: true
    });
  },

  down: async (queryInterface: QueryInterface) => {
    // Reverter para CASCADE
    await queryInterface.removeConstraint("Products", "Products_categoryId_fkey").catch(() => {});
    
    await queryInterface.changeColumn("Products", "categoryId", {
      type: DataTypes.INTEGER,
      references: { model: "ProductCategories", key: "id" },
      onUpdate: "CASCADE",
      onDelete: "CASCADE",
      allowNull: true
    });
  }
};

