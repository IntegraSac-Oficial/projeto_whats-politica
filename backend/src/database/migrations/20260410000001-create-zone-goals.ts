import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("ZoneGoals", {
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
      zoneName: {
        type: DataTypes.STRING,
        allowNull: false
      },
      polygon: {
        type: DataTypes.JSONB,
        allowNull: false
      },
      targetContacts: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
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

    await queryInterface.addIndex("ZoneGoals", ["companyId"], {
      name: "idx_zone_goals_company"
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("ZoneGoals");
  }
};
