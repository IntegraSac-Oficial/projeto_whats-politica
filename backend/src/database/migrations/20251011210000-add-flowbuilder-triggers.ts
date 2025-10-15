import { QueryInterface, DataTypes } from "sequelize";

export default {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.addColumn("FlowBuilders", "triggerType", {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: "all",
      comment: "Tipo de trigger: all, keyword, queue, tag, schedule"
    });

    await queryInterface.addColumn("FlowBuilders", "triggerKeywords", {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Palavras-chave para disparar o flow (JSON array)"
    });

    await queryInterface.addColumn("FlowBuilders", "triggerQueues", {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "IDs das filas que disparam o flow (JSON array)"
    });

    await queryInterface.addColumn("FlowBuilders", "triggerTags", {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "IDs das tags que disparam o flow (JSON array)"
    });

    await queryInterface.addColumn("FlowBuilders", "triggerSchedule", {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "Horário de execução (JSON com dias/horários)"
    });

    await queryInterface.addColumn("FlowBuilders", "priority", {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
      comment: "Prioridade do flow (maior = mais prioritário)"
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeColumn("FlowBuilders", "triggerType");
    await queryInterface.removeColumn("FlowBuilders", "triggerKeywords");
    await queryInterface.removeColumn("FlowBuilders", "triggerQueues");
    await queryInterface.removeColumn("FlowBuilders", "triggerTags");
    await queryInterface.removeColumn("FlowBuilders", "triggerSchedule");
    await queryInterface.removeColumn("FlowBuilders", "priority");
  }
};

