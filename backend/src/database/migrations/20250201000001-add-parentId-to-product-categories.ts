import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: (queryInterface: QueryInterface) => {
    return queryInterface.addColumn("ProductCategories", "parentId", {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: "ProductCategories",
        key: "id"
      },
      onUpdate: "CASCADE",
      onDelete: "SET NULL"
    }).then(() => {
      return queryInterface.addIndex("ProductCategories", ["parentId"]);
    });
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.removeIndex("ProductCategories", ["parentId"]).then(() => {
      return queryInterface.removeColumn("ProductCategories", "parentId");
    });
  }
};

