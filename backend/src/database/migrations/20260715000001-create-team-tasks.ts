import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: (queryInterface: QueryInterface) => {
    return queryInterface.createTable("TeamTasks", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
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
        onDelete: "CASCADE",
        allowNull: false
      },
      title: {
        type: DataTypes.STRING(255),
        allowNull: false
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      dueDate: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      priority: {
        type: DataTypes.ENUM("baixa", "media", "alta", "urgente"),
        allowNull: false,
        defaultValue: "media"
      },
      status: {
        type: DataTypes.ENUM("pendente", "em_andamento", "concluida", "atrasada"),
        allowNull: false,
        defaultValue: "pendente"
      },
      contactId: {
        type: DataTypes.INTEGER,
        references: { model: "Contacts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true
      },
      chamadoId: {
        type: DataTypes.INTEGER,
        references: { model: "Chamados", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true
      },
      politicalEventId: {
        type: DataTypes.INTEGER,
        references: { model: "PoliticalEvents", key: "id" },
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
      return Promise.all([
        queryInterface.addIndex("TeamTasks", ["companyId"]),
        queryInterface.addIndex("TeamTasks", ["userId"]),
        queryInterface.addIndex("TeamTasks", ["status"]),
        queryInterface.addIndex("TeamTasks", ["priority"]),
        queryInterface.addIndex("TeamTasks", ["dueDate"])
      ]);
    });
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.dropTable("TeamTasks");
  }
};
