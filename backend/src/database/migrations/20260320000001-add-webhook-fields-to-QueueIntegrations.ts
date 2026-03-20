import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const tableDesc = await queryInterface.describeTable("QueueIntegrations");

    if (!tableDesc["webhookUrl"]) {
      await queryInterface.addColumn("QueueIntegrations", "webhookUrl", {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["webhookSecret"]) {
      await queryInterface.addColumn("QueueIntegrations", "webhookSecret", {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["webhookActive"]) {
      await queryInterface.addColumn("QueueIntegrations", "webhookActive", {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      });
    }

    if (!tableDesc["webhookEvents"]) {
      await queryInterface.addColumn("QueueIntegrations", "webhookEvents", {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["webhookMediaMethod"]) {
      await queryInterface.addColumn("QueueIntegrations", "webhookMediaMethod", {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: "none"
      });
    }

    if (!tableDesc["webhookMediaMaxSize"]) {
      await queryInterface.addColumn("QueueIntegrations", "webhookMediaMaxSize", {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 10485760
      });
    }

    if (!tableDesc["webhookLastStatus"]) {
      await queryInterface.addColumn("QueueIntegrations", "webhookLastStatus", {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["webhookLastDispatchAt"]) {
      await queryInterface.addColumn("QueueIntegrations", "webhookLastDispatchAt", {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["webhookDispatchLog"]) {
      await queryInterface.addColumn("QueueIntegrations", "webhookDispatchLog", {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: []
      });
    }
  },

  down: async (queryInterface: QueryInterface) => {
    const columns = [
      "webhookUrl", "webhookSecret", "webhookActive", "webhookEvents",
      "webhookMediaMethod", "webhookMediaMaxSize", "webhookLastStatus",
      "webhookLastDispatchAt", "webhookDispatchLog"
    ];
    for (const col of columns) {
      try {
        await queryInterface.removeColumn("QueueIntegrations", col);
      } catch (e) {}
    }
  }
};
