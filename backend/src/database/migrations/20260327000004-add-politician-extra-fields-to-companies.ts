import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const tableDesc = await queryInterface.describeTable("Companies");
    const fields = ["politicianAlias", "politicianMaritalStatus", "politicianEmail", "politicianPhone"];
    for (const field of fields) {
      if (!tableDesc[field]) {
        await queryInterface.addColumn("Companies", field, { type: DataTypes.STRING, allowNull: true });
      }
    }
  },
  down: async (queryInterface: QueryInterface) => {
    for (const field of ["politicianAlias", "politicianMaritalStatus", "politicianEmail", "politicianPhone"]) {
      await queryInterface.removeColumn("Companies", field);
    }
  },
};
