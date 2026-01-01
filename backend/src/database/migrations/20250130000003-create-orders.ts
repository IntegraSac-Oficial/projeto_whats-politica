import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: (queryInterface: QueryInterface) => {
    return queryInterface.createTable("Orders", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      orderNumber: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: false // Será único por companyId através de constraint composta
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "pending" // 'pending', 'confirmed', 'cancelled'
      },
      total: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0
      },
      discount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
        defaultValue: 0
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      contactId: {
        type: DataTypes.INTEGER,
        references: { model: "Contacts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true
      },
      ticketId: {
        type: DataTypes.INTEGER,
        references: { model: "Tickets", key: "id" },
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
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true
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
        queryInterface.addIndex("Orders", ["companyId"]),
        queryInterface.addIndex("Orders", ["contactId"]),
        queryInterface.addIndex("Orders", ["ticketId"]),
        queryInterface.addIndex("Orders", ["status"]),
        queryInterface.addIndex("Orders", ["orderNumber"]),
        queryInterface.addIndex("Orders", ["companyId", "orderNumber"]),
        queryInterface.addIndex("Orders", ["companyId", "status"])
      ]);
    });
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.dropTable("Orders");
  }
};

