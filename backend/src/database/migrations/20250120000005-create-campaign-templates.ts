import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("CampaignTemplates", {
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
      message1: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      message2: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      message3: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      message4: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      message5: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      confirmationMessage1: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      confirmationMessage2: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      confirmationMessage3: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      confirmationMessage4: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      confirmationMessage5: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      },
      confirmation: {
        type: DataTypes.BOOLEAN,
        allowNull: true,
        defaultValue: false
      },
      statusTicket: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: "closed"
      },
      openTicket: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: "disabled"
      },
      confirmationTimeoutHours: {
        type: DataTypes.INTEGER,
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
    });

    await queryInterface.addIndex("CampaignTemplates", ["companyId"]);
    await queryInterface.addIndex("CampaignTemplates", ["userId"]);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("CampaignTemplates");
  }
};

