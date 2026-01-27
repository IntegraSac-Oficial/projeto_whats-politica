import { QueryInterface, DataTypes, QueryTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se a tabela já existe
    const tableExists = await queryInterface.sequelize.query(
      `SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'WhatsappTemplates');`,
      { type: QueryTypes.SELECT }
    ) as { exists: boolean }[];

    if (!tableExists[0]?.exists) {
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
    }

    // Criar indices apenas se nao existirem (usando SQL direto com IF NOT EXISTS)
    await queryInterface.sequelize.query(`
      CREATE INDEX IF NOT EXISTS "whatsapp_templates_whatsapp_id" ON "WhatsappTemplates" ("whatsappId");
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX IF NOT EXISTS "whatsapp_templates_company_id" ON "WhatsappTemplates" ("companyId");
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX IF NOT EXISTS "whatsapp_templates_name_language" ON "WhatsappTemplates" ("name", "language");
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX IF NOT EXISTS "whatsapp_templates_status" ON "WhatsappTemplates" ("status");
    `);
    await queryInterface.sequelize.query(`
      CREATE INDEX IF NOT EXISTS "whatsapp_templates_meta_template_id" ON "WhatsappTemplates" ("metaTemplateId");
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("WhatsappTemplates");
  }
};

