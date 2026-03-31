import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("ElectoralResults", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
        allowNull: false
      },
      electoralZoneId: {
        type: DataTypes.INTEGER,
        references: { model: "ElectoralZones", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
        allowNull: false
      },
      candidateName: {
        type: DataTypes.STRING,
        allowNull: false
      },
      partyName: {
        type: DataTypes.STRING,
        allowNull: false
      },
      votes: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      totalVotes: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      year: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false
      }
    });

    await queryInterface.addIndex("ElectoralResults", ["companyId", "electoralZoneId", "year"]);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("ElectoralResults");
  }
};
