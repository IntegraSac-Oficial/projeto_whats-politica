import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.addColumn("Opportunities", "position", {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    });

    await queryInterface.addIndex("Opportunities", ["stageId", "position"], {
      name: "opportunities_stage_position_idx"
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeIndex(
      "Opportunities",
      "opportunities_stage_position_idx"
    );
    await queryInterface.removeColumn("Opportunities", "position");
  }
};
