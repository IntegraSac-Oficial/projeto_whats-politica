import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: (queryInterface: QueryInterface) => {
    return queryInterface.createTable("IAAgentMemories", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      conversationId: {
        type: DataTypes.STRING,
        allowNull: false
      },
      nodeId: {
        type: DataTypes.STRING,
        allowNull: false
      },
      flowId: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      role: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      content: {
        type: DataTypes.TEXT,
        allowNull: false
      },
      companyId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: { model: "Companies", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE"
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
      // Adicionar índices para melhorar a performance
      return Promise.all([
        queryInterface.addIndex("IAAgentMemories", ["conversationId"], {
          name: "IAAgentMemories_conversationId_idx"
        }),
        queryInterface.addIndex("IAAgentMemories", ["nodeId"], {
          name: "IAAgentMemories_nodeId_idx"
        }),
        queryInterface.addIndex("IAAgentMemories", ["conversationId", "nodeId"], {
          name: "IAAgentMemories_conversationId_nodeId_idx"
        }),
        queryInterface.addIndex("IAAgentMemories", ["companyId"], {
          name: "IAAgentMemories_companyId_idx"
        }),
        queryInterface.addIndex("IAAgentMemories", ["flowId"], {
          name: "IAAgentMemories_flowId_idx"
        })
      ]);
    });
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.dropTable("IAAgentMemories");
  }
};

