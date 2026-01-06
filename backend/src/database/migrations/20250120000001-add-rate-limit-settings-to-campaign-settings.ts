import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Esta migration não cria tabela, apenas documenta que as configurações
    // serão armazenadas na tabela CampaignSettings existente
    // Os valores padrão serão criados via seed ou na primeira configuração
    return Promise.resolve();
  },

  down: async (queryInterface: QueryInterface) => {
    // Não há rollback necessário pois não criamos tabela
    return Promise.resolve();
  }
};

