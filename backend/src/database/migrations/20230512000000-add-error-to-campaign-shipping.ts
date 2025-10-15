import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: (queryInterface: QueryInterface) => {
    return queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addColumn(
        "CampaignShipping",
        "error",
        {
          type: DataTypes.BOOLEAN,
          allowNull: true,
          defaultValue: false
        },
        { transaction }
      );

      await queryInterface.addColumn(
        "CampaignShipping",
        "errorMessage",
        {
          type: DataTypes.STRING,
          allowNull: true
        },
        { transaction }
      );

      return Promise.resolve();
    });
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.removeColumn("CampaignShipping", "error", { transaction });
      await queryInterface.removeColumn("CampaignShipping", "errorMessage", { transaction });
      return Promise.resolve();
    });
  }
}; 