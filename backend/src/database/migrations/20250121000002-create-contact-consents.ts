import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("ContactConsents", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      contactId: {
        type: DataTypes.INTEGER,
        references: { model: "Contacts", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
        allowNull: false
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
        allowNull: false
      },
      optIn: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      optInDate: {
        type: DataTypes.DATE,
        allowNull: true
      },
      optOutDate: {
        type: DataTypes.DATE,
        allowNull: true
      },
      optInSource: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: "form, message, manual, api, etc."
      },
      optOutReason: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true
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

    // Índices
    await queryInterface.addIndex("ContactConsents", ["contactId"]);
    await queryInterface.addIndex("ContactConsents", ["companyId"]);
    await queryInterface.addIndex("ContactConsents", ["optIn"]);
    await queryInterface.addIndex("ContactConsents", ["contactId", "companyId"], {
      unique: true,
      name: "ContactConsents_contactId_companyId_unique"
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("ContactConsents");
  }
};

