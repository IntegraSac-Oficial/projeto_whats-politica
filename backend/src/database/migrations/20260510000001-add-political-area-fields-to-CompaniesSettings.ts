"use strict";

import { DataTypes, QueryInterface } from "sequelize";

const TABLE_NAME = "CompaniesSettings";

module.exports = {
  up: (queryInterface: QueryInterface, Sequelize: typeof DataTypes) => {
    return Promise.all([
      queryInterface.addColumn(TABLE_NAME, "politicalRole", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: null
      }),
      queryInterface.addColumn(TABLE_NAME, "operationState", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: null
      }),
      queryInterface.addColumn(TABLE_NAME, "operationCity", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: null
      }),
      queryInterface.addColumn(TABLE_NAME, "focusCities", {
        type: Sequelize.JSONB,
        allowNull: true,
        defaultValue: null
      })
    ]);
  },

  down: (queryInterface: QueryInterface) => {
    return Promise.all([
      queryInterface.removeColumn(TABLE_NAME, "politicalRole"),
      queryInterface.removeColumn(TABLE_NAME, "operationState"),
      queryInterface.removeColumn(TABLE_NAME, "operationCity"),
      queryInterface.removeColumn(TABLE_NAME, "focusCities")
    ]);
  }
};
