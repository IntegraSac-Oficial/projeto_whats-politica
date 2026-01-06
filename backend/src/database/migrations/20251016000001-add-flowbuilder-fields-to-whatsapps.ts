import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const table = "Whatsapps";
    
    // Verificar se flowIdWelcome já existe
    const [welcomeColumns] = await queryInterface.sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = '${table}' 
      AND column_name = 'flowIdWelcome';
    `);

    const welcomeExists = Array.isArray(welcomeColumns) && welcomeColumns.length > 0;

    if (!welcomeExists) {
      await queryInterface.addColumn(table, "flowIdWelcome", {
        type: DataTypes.INTEGER,
        references: { model: "FlowBuilders", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true
      });
    }

    // Verificar se flowIdNotPhrase ou flowIdReturning já existe
    const [notPhraseColumns] = await queryInterface.sequelize.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = 'public' 
      AND table_name = '${table}' 
      AND column_name IN ('flowIdNotPhrase', 'flowIdReturning');
    `);

    const notPhraseOrReturningExists = Array.isArray(notPhraseColumns) && notPhraseColumns.length > 0;

    if (!notPhraseOrReturningExists) {
      // Se nenhuma das duas colunas existe, criar flowIdNotPhrase
      // (a migração de janeiro vai renomear para flowIdReturning se necessário)
      await queryInterface.addColumn(table, "flowIdNotPhrase", {
        type: DataTypes.INTEGER,
        references: { model: "FlowBuilders", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
        allowNull: true
      });
    }
  },

  down: (queryInterface: QueryInterface) => {
    return Promise.all([
      queryInterface.removeColumn("Whatsapps", "flowIdWelcome"),
      queryInterface.removeColumn("Whatsapps", "flowIdNotPhrase")
    ]);
  }
};

