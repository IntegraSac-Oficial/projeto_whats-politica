import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: (queryInterface: QueryInterface) => {
    return queryInterface.createTable("OpportunityHistories", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      action: {
        type: DataTypes.STRING,
        allowNull: false,
        comment: "Action type: create, update, stage_change, value_change, status_change"
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      details: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: "Details of the change (from/to values)"
      },
      fromStageId: {
        type: DataTypes.INTEGER,
        references: { model: "PipelineStages", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true,
        comment: "Previous stage (for stage changes)"
      },
      toStageId: {
        type: DataTypes.INTEGER,
        references: { model: "PipelineStages", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true,
        comment: "New stage (for stage changes)"
      },
      opportunityId: {
        type: DataTypes.INTEGER,
        references: { model: "Opportunities", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
        allowNull: false
      },
      userId: {
        type: DataTypes.INTEGER,
        references: { model: "Users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true,
        comment: "User who performed the action"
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
        queryInterface.addIndex("OpportunityHistories", ["opportunityId"]),
        queryInterface.addIndex("OpportunityHistories", ["action"]),
        queryInterface.addIndex("OpportunityHistories", ["createdAt"]),
        queryInterface.addIndex("OpportunityHistories", ["userId"]),
        queryInterface.addIndex("OpportunityHistories", ["companyId"]),
        queryInterface.addIndex("OpportunityHistories", ["opportunityId", "createdAt"]),
        queryInterface.addIndex("OpportunityHistories", ["fromStageId"]),
        queryInterface.addIndex("OpportunityHistories", ["toStageId"])
      ]);
    });
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.dropTable("OpportunityHistories");
  }
};

