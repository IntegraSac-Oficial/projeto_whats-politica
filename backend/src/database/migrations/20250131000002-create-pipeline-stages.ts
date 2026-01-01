import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: (queryInterface: QueryInterface) => {
    return queryInterface.createTable("PipelineStages", {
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
        defaultValue: "#64B5F6"
      },
      order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
      },
      status: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      isClosed: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      isLost: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      isWon: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      autoMoveOnOrderStatus: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "Auto-move opportunity when Order changes to this status"
      },
      pipelineId: {
        type: DataTypes.INTEGER,
        references: { model: "Pipelines", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
        allowNull: false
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
        queryInterface.addIndex("PipelineStages", ["pipelineId"]),
        queryInterface.addIndex("PipelineStages", ["companyId"]),
        queryInterface.addIndex("PipelineStages", ["order"]),
        queryInterface.addIndex("PipelineStages", ["status"]),
        queryInterface.addIndex("PipelineStages", ["pipelineId", "order"]),
        queryInterface.addIndex("PipelineStages", ["pipelineId", "status"])
      ]);
    });
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.dropTable("PipelineStages");
  }
};

