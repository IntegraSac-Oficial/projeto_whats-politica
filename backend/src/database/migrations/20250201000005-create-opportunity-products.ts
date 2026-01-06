import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se a tabela já existe
    const tables = await queryInterface.sequelize.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name = 'OpportunityProducts';
    `);
    
    const tableList = tables && tables[0] ? tables[0] : [];
    
    if (Array.isArray(tableList) && tableList.length > 0) {
      // Tabela já existe, pular
      return Promise.resolve();
    }

    await queryInterface.createTable("OpportunityProducts", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      opportunityId: {
        type: DataTypes.INTEGER,
        references: { model: "Opportunities", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
        allowNull: false
      },
      productId: {
        type: DataTypes.INTEGER,
        references: { model: "Products", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true
      },
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1
      },
      unitPrice: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0
      },
      sentAt: {
        type: DataTypes.DATE,
        allowNull: true
      },
      viewedAt: {
        type: DataTypes.DATE,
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

    // Criar índices
    await Promise.all([
      queryInterface.addIndex("OpportunityProducts", ["opportunityId"]),
      queryInterface.addIndex("OpportunityProducts", ["productId"]),
      queryInterface.addIndex("OpportunityProducts", ["opportunityId", "productId"])
    ]);
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.dropTable("OpportunityProducts");
  }
};

