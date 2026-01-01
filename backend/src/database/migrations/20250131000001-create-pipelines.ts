import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: (queryInterface: QueryInterface) => {
    return queryInterface.createTable("Pipelines", {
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
      color: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "#3F51B5"
      },
      icon: {
        type: DataTypes.STRING,
        allowNull: true
      },
      type: {
        type: DataTypes.ENUM("sales", "orders", "support", "custom"),
        allowNull: false,
        defaultValue: "custom"
      },
      isDefault: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      status: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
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
        queryInterface.addIndex("Pipelines", ["companyId"]),
        queryInterface.addIndex("Pipelines", ["status"]),
        queryInterface.addIndex("Pipelines", ["type"]),
        queryInterface.addIndex("Pipelines", ["companyId", "status"]),
        queryInterface.addIndex("Pipelines", ["companyId", "type"]),
        // Constraint único: nome único por empresa
        queryInterface.addIndex("Pipelines", ["name", "companyId"], {
          unique: true,
          name: "unique_pipeline_name_company"
        })
      ]);
    });
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.dropTable("Pipelines");
  }
};

