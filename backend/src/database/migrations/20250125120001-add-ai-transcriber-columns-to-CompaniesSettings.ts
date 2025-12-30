"use strict";

import { DataTypes, QueryInterface } from "sequelize";

const COLUMN_NAME = "CompaniesSettings";

module.exports = {
  up: (queryInterface: QueryInterface, Sequelize: typeof DataTypes) => {
    return Promise.all([
      queryInterface.addColumn(COLUMN_NAME, "useAiTranscriber", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "disabled"
      }),
      queryInterface.addColumn(
        COLUMN_NAME,
        "aiTranscriptionExecutionMethodOnNormalTickets",
        {
          type: DataTypes.STRING,
          allowNull: true,
          defaultValue: "manual"
        }
      ),
      queryInterface.addColumn(
        COLUMN_NAME,
        "aiTranscriptionExecutionMethodOnGroupTickets",
        {
          type: DataTypes.STRING,
          allowNull: true,
          defaultValue: "manual"
        }
      ),
      queryInterface.addColumn(
        COLUMN_NAME,
        "aiTranscriptionPrivateModeOnNormalTickets",
        {
          type: DataTypes.STRING,
          allowNull: true,
          defaultValue: "disabled"
        }
      ),
      queryInterface.addColumn(
        COLUMN_NAME,
        "aiTranscriptionPrivateModeOnGroupTickets",
        {
          type: DataTypes.STRING,
          allowNull: true,
          defaultValue: "disabled"
        }
      ),
      queryInterface.addColumn(
        COLUMN_NAME,
        "aiTranscriptionModelOnNormalTickets",
        {
          type: DataTypes.STRING,
          allowNull: true,
          defaultValue: ""
        }
      ),
      queryInterface.addColumn(
        COLUMN_NAME,
        "aiTranscriptionModelOnGroupTickets",
        {
          type: DataTypes.STRING,
          allowNull: true,
          defaultValue: ""
        }
      )
    ]);
  },

  down: (queryInterface: QueryInterface, Sequelize) => {
    return Promise.all([
      queryInterface.removeColumn(COLUMN_NAME, "useAiTranscriber"),
      queryInterface.removeColumn(
        COLUMN_NAME,
        "aiTranscriptionExecutionMethodOnNormalTickets"
      ),
      queryInterface.removeColumn(
        COLUMN_NAME,
        "aiTranscriptionExecutionMethodOnGroupTickets"
      ),
      queryInterface.removeColumn(
        COLUMN_NAME,
        "aiTranscriptionPrivateModeOnNormalTickets"
      ),
      queryInterface.removeColumn(
        COLUMN_NAME,
        "aiTranscriptionPrivateModeOnGroupTickets"
      ),
      queryInterface.removeColumn(
        COLUMN_NAME,
        "aiTranscriptionModelOnNormalTickets"
      ),
      queryInterface.removeColumn(
        COLUMN_NAME,
        "aiTranscriptionModelOnGroupTickets"
      )
    ]);
  }
};


