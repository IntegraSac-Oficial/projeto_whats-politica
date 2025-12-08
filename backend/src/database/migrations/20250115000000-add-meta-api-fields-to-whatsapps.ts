import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Adicionar campos Meta API na tabela Whatsapps
    await queryInterface.addColumn("Whatsapps", "metaAccessToken", {
      type: DataTypes.TEXT,
      allowNull: true
    });
    
    await queryInterface.addColumn("Whatsapps", "metaPhoneNumberId", {
      type: DataTypes.STRING(100),
      allowNull: true
    });
    
    await queryInterface.addColumn("Whatsapps", "metaWabaId", {
      type: DataTypes.STRING(100),
      allowNull: true
    });
    
    await queryInterface.addColumn("Whatsapps", "metaAppId", {
      type: DataTypes.STRING(100),
      allowNull: true
    });
    
    await queryInterface.addColumn("Whatsapps", "metaAppSecret", {
      type: DataTypes.TEXT,
      allowNull: true
    });
    
    await queryInterface.addColumn("Whatsapps", "metaWebhookVerifyToken", {
      type: DataTypes.STRING(255),
      allowNull: true
    });
    
    await queryInterface.addColumn("Whatsapps", "metaWebhookSecret", {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: "App Secret para validar assinatura dos webhooks"
    });
    
    await queryInterface.addColumn("Whatsapps", "metaTokenExpiresAt", {
      type: DataTypes.DATE,
      allowNull: true
    });
    
    // Criar tabela de Templates (opcional, para cache local)
    await queryInterface.createTable("WhatsappTemplates", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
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
    
    // Índices para melhor performance
    await queryInterface.addIndex("WhatsappTemplates", ["whatsappId"]);
    await queryInterface.addIndex("WhatsappTemplates", ["companyId"]);
    await queryInterface.addIndex("WhatsappTemplates", ["name", "language"]);
  },

  down: async (queryInterface: QueryInterface) => {
    // Remover tabela de templates primeiro
    await queryInterface.dropTable("WhatsappTemplates");
    
    // Remover colunas Meta
    await queryInterface.removeColumn("Whatsapps", "metaAccessToken");
    await queryInterface.removeColumn("Whatsapps", "metaPhoneNumberId");
    await queryInterface.removeColumn("Whatsapps", "metaWabaId");
    await queryInterface.removeColumn("Whatsapps", "metaAppId");
    await queryInterface.removeColumn("Whatsapps", "metaAppSecret");
    await queryInterface.removeColumn("Whatsapps", "metaWebhookVerifyToken");
    await queryInterface.removeColumn("Whatsapps", "metaWebhookSecret");
    await queryInterface.removeColumn("Whatsapps", "metaTokenExpiresAt");
  }
};
