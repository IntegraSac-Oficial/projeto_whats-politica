import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: (queryInterface: QueryInterface) => {
    return queryInterface.createTable("Products", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      image: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      images: {
        type: DataTypes.JSONB,
        allowNull: true,
        defaultValue: []
      },
      price: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0
      },
      originalPrice: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true
      },
      isAvailable: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: true
      },
      isHighlighted: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false
      },
      isPromotion: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false
      },
      type: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "physical" // 'physical' ou 'service'
      },
      customFields: {
        type: DataTypes.JSONB,
        allowNull: true,
        defaultValue: {}
      },
      categoryId: {
        type: DataTypes.INTEGER,
        references: { model: "ProductCategories", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL", // Não apaga produtos quando categoria é deletada
        allowNull: true
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
        allowNull: false
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false
      }
    }).then(() => {
      // Criar índices
      return Promise.all([
        queryInterface.addIndex("Products", ["companyId"]),
        queryInterface.addIndex("Products", ["categoryId"]),
        queryInterface.addIndex("Products", ["isAvailable"]),
        queryInterface.addIndex("Products", ["type"]),
        queryInterface.addIndex("Products", ["companyId", "isAvailable"]),
        queryInterface.addIndex("Products", ["companyId", "categoryId"])
      ]);
    });
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.dropTable("Products");
  }
};

