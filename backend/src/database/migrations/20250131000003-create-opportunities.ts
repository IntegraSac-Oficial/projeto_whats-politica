import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: (queryInterface: QueryInterface) => {
    return queryInterface.createTable("Opportunities", {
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
        defaultValue: ""
      },
      value: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0
      },
      expectedCloseDate: {
        type: DataTypes.DATE,
        allowNull: true
      },
      closedAt: {
        type: DataTypes.DATE,
        allowNull: true
      },
      status: {
        type: DataTypes.ENUM("open", "won", "lost"),
        allowNull: false,
        defaultValue: "open"
      },
      lossReason: {
        type: DataTypes.STRING,
        allowNull: true
      },
      probabilityRate: {
        type: DataTypes.INTEGER,
        allowNull: true,
        comment: "Probability of closing (0-100%)"
      },
      priority: {
        type: DataTypes.ENUM("low", "medium", "high", "urgent"),
        allowNull: true,
        defaultValue: "medium"
      },
      source: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "Origin of the lead (whatsapp, site, referral, etc)"
      },
      pipelineId: {
        type: DataTypes.INTEGER,
        references: { model: "Pipelines", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
        allowNull: false
      },
      stageId: {
        type: DataTypes.INTEGER,
        references: { model: "PipelineStages", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
        allowNull: false
      },
      contactId: {
        type: DataTypes.INTEGER,
        references: { model: "Contacts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
        allowNull: false
      },
      ticketId: {
        type: DataTypes.INTEGER,
        references: { model: "Tickets", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true
      },
      orderId: {
        type: DataTypes.INTEGER,
        references: { model: "Orders", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true,
        comment: "Link to Order from sales system"
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true,
        comment: "Responsible user"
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
        queryInterface.addIndex("Opportunities", ["pipelineId"]),
        queryInterface.addIndex("Opportunities", ["stageId"]),
        queryInterface.addIndex("Opportunities", ["contactId"]),
        queryInterface.addIndex("Opportunities", ["ticketId"]),
        queryInterface.addIndex("Opportunities", ["orderId"]),
        queryInterface.addIndex("Opportunities", ["companyId"]),
        queryInterface.addIndex("Opportunities", ["status"]),
        queryInterface.addIndex("Opportunities", ["userId"]),
        queryInterface.addIndex("Opportunities", ["companyId", "status"]),
        queryInterface.addIndex("Opportunities", ["companyId", "pipelineId"]),
        queryInterface.addIndex("Opportunities", ["expectedCloseDate"]),
        queryInterface.addIndex("Opportunities", ["createdAt"])
      ]);
    });
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.dropTable("Opportunities");
  }
};

