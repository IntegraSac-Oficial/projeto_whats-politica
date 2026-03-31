import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("Chamados", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null
      },
      category: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      },
      priority: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      },
      status: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      },
      contactId: {
        type: DataTypes.INTEGER,
        references: { model: "Contacts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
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
    });

    await Promise.all([
      queryInterface.addIndex("Chamados", ["contactId"], {
        name: "idx_chamados_contact"
      }),
      queryInterface.addIndex("Chamados", ["userId"], {
        name: "idx_chamados_user"
      }),
      queryInterface.addIndex("Chamados", ["companyId"], {
        name: "idx_chamados_company"
      }),
      queryInterface.addIndex("Chamados", ["status"], {
        name: "idx_chamados_status"
      })
    ]);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("Chamados");
  }
};
