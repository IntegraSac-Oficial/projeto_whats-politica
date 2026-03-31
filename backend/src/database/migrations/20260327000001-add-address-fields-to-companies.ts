import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const tableDesc = await queryInterface.describeTable("Companies");

    const fields = [
      { name: "street", type: DataTypes.STRING },
      { name: "addressNumber", type: DataTypes.STRING },
      { name: "complement", type: DataTypes.STRING },
      { name: "neighborhood", type: DataTypes.STRING },
      { name: "city", type: DataTypes.STRING },
      { name: "state", type: DataTypes.STRING },
      { name: "cep", type: DataTypes.STRING },
    ];

    for (const field of fields) {
      if (!tableDesc[field.name]) {
        await queryInterface.addColumn("Companies", field.name, {
          type: field.type,
          allowNull: true,
        });
      }
    }
  },

  down: async (queryInterface: QueryInterface) => {
    const fields = ["street", "addressNumber", "complement", "neighborhood", "city", "state", "cep"];
    for (const field of fields) {
      await queryInterface.removeColumn("Companies", field);
    }
  },
};
