"use strict";

import { DataTypes, QueryInterface } from "sequelize";

const TABLE_NAME = "CompaniesSettings";

module.exports = {
  up: (queryInterface: QueryInterface, Sequelize: typeof DataTypes) => {
    return Promise.all([
      queryInterface.addColumn(TABLE_NAME, "aiTranscriberOpenAiApiKey", {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: ""
      }),
      queryInterface.addColumn(TABLE_NAME, "aiTranscriberGroqApiKey", {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: ""
      }),
      queryInterface.addColumn(TABLE_NAME, "aiTranscriberGeminiApiKey", {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: ""
      })
    ]);
  },

  down: (queryInterface: QueryInterface) => {
    return Promise.all([
      queryInterface.removeColumn(TABLE_NAME, "aiTranscriberOpenAiApiKey"),
      queryInterface.removeColumn(TABLE_NAME, "aiTranscriberGroqApiKey"),
      queryInterface.removeColumn(TABLE_NAME, "aiTranscriberGeminiApiKey")
    ]);
  }
};


