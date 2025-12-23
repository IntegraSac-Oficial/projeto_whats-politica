import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se a coluna já existe antes de adicionar
    const tableDescription: any = await queryInterface.describeTable("Tickets");
    
    if (!tableDescription || !tableDescription.flowStopped) {
      return queryInterface.addColumn("Tickets", "flowStopped", {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      });
    }
    
    // Se a coluna já existe, apenas garantir que tem os valores corretos
    // (não fazemos nada, pois a coluna já está presente)
    return Promise.resolve();
  },

  down: async (queryInterface: QueryInterface) => {
    // Verificar se a coluna existe antes de remover
    const tableDescription: any = await queryInterface.describeTable("Tickets");
    
    if (tableDescription && tableDescription.flowStopped) {
      return queryInterface.removeColumn("Tickets", "flowStopped");
    }
    
    return Promise.resolve();
  }
};
