"use strict";

import { DataTypes, QueryInterface } from "sequelize";

const COLUMN_NAME = "CompaniesSettings";

module.exports = {
  up: (queryInterface: QueryInterface, Sequelize: typeof DataTypes) => {
    return Promise.all([
      queryInterface.addColumn(COLUMN_NAME, "useTextCorrector", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "disabled"
      }),
      queryInterface.addColumn(COLUMN_NAME, "textCorrectorModel", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: ""
      })
    ]);
  },

  down: (queryInterface: QueryInterface) => {
    return Promise.all([
      queryInterface.removeColumn(COLUMN_NAME, "useTextCorrector"),
      queryInterface.removeColumn(COLUMN_NAME, "textCorrectorModel")
    ]);
  }
};

