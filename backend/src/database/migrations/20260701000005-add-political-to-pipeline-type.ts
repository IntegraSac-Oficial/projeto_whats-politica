import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `ALTER TYPE "enum_Pipelines_type" ADD VALUE IF NOT EXISTS 'political';`
    );
  },

  down: async () => {
    // Cannot remove enum values in PostgreSQL
  }
};
