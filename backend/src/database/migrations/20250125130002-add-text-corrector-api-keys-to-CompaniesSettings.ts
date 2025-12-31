"use strict";

import { DataTypes, QueryInterface } from "sequelize";

const COLUMN_NAME = "CompaniesSettings";

module.exports = {
  up: (queryInterface: QueryInterface, Sequelize: typeof DataTypes) => {
    return Promise.all([
      queryInterface.addColumn(COLUMN_NAME, "textCorrectorOpenAiApiKey", {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      }),
      queryInterface.addColumn(COLUMN_NAME, "textCorrectorGroqApiKey", {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      }),
      queryInterface.addColumn(COLUMN_NAME, "textCorrectorGeminiApiKey", {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: ""
      })
    ]);
  },

  down: (queryInterface: QueryInterface) => {
    return Promise.all([
      queryInterface.removeColumn(COLUMN_NAME, "textCorrectorOpenAiApiKey"),
      queryInterface.removeColumn(COLUMN_NAME, "textCorrectorGroqApiKey"),
      queryInterface.removeColumn(COLUMN_NAME, "textCorrectorGeminiApiKey")
    ]);
  }
};

