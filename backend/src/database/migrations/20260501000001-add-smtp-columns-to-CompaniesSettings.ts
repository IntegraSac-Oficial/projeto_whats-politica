"use strict";

import { DataTypes, QueryInterface } from "sequelize";

const TABLE_NAME = "CompaniesSettings";

module.exports = {
  up: (queryInterface: QueryInterface, Sequelize: typeof DataTypes) => {
    return Promise.all([
      queryInterface.addColumn(TABLE_NAME, "smtpHost", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: null
      }),
      queryInterface.addColumn(TABLE_NAME, "smtpPort", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "587"
      }),
      queryInterface.addColumn(TABLE_NAME, "smtpUser", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: null
      }),
      queryInterface.addColumn(TABLE_NAME, "smtpPass", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: null
      }),
      queryInterface.addColumn(TABLE_NAME, "smtpSecure", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "false"
      }),
      queryInterface.addColumn(TABLE_NAME, "smtpFromName", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: null
      }),
      queryInterface.addColumn(TABLE_NAME, "smtpFromEmail", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: null
      }),
      queryInterface.addColumn(TABLE_NAME, "smtpEnabled", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "false"
      }),
      queryInterface.addColumn(TABLE_NAME, "smtpNotificationsEnabled", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "false"
      }),
      queryInterface.addColumn(TABLE_NAME, "smtpBirthdayTemplate", {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: null
      }),
      queryInterface.addColumn(TABLE_NAME, "smtpRateLimitDelay", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: "1000"
      })
    ]);
  },

  down: (queryInterface: QueryInterface) => {
    return Promise.all([
      queryInterface.removeColumn(TABLE_NAME, "smtpHost"),
      queryInterface.removeColumn(TABLE_NAME, "smtpPort"),
      queryInterface.removeColumn(TABLE_NAME, "smtpUser"),
      queryInterface.removeColumn(TABLE_NAME, "smtpPass"),
      queryInterface.removeColumn(TABLE_NAME, "smtpSecure"),
      queryInterface.removeColumn(TABLE_NAME, "smtpFromName"),
      queryInterface.removeColumn(TABLE_NAME, "smtpFromEmail"),
      queryInterface.removeColumn(TABLE_NAME, "smtpEnabled"),
      queryInterface.removeColumn(TABLE_NAME, "smtpNotificationsEnabled"),
      queryInterface.removeColumn(TABLE_NAME, "smtpBirthdayTemplate"),
      queryInterface.removeColumn(TABLE_NAME, "smtpRateLimitDelay")
    ]);
  }
};
