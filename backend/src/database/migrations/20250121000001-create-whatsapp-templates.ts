import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("WhatsappTemplates", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      whatsappId: {
        type: DataTypes.INTEGER,
        references: { model: "Whatsapps", key: "id" },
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
      name: {
        type: DataTypes.STRING(255),
        allowNull: false
      },
      language: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: "pt_BR"
      },
      category: {
        type: DataTypes.STRING(50),
        allowNull: true,
        comment: "AUTHENTICATION, MARKETING, UTILITY"
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: true,
        defaultValue: "PENDING",
        comment: "PENDING, APPROVED, REJECTED, PAUSED, DISABLED"
      },
      components: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: "Header, body, footer, buttons"
      },
      metaTemplateId: {
        type: DataTypes.STRING(100),
        allowNull: true,
        comment: "ID do template na Meta"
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
    await queryInterface.addIndex("WhatsappTemplates", ["whatsappId"]);
    await queryInterface.addIndex("WhatsappTemplates", ["companyId"]);
    await queryInterface.addIndex("WhatsappTemplates", ["name", "language"]);
    await queryInterface.addIndex("WhatsappTemplates", ["status"]);
    await queryInterface.addIndex("WhatsappTemplates", ["metaTemplateId"]);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("WhatsappTemplates");
  }
};

