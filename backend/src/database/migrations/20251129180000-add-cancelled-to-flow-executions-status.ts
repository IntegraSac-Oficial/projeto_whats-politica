import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Adicionar "cancelled" ao enum existente
    await queryInterface.sequelize.query(`
      ALTER TYPE "enum_FlowExecutions_status" 
      ADD VALUE IF NOT EXISTS 'cancelled';
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    // Não é possível remover valores de enum no PostgreSQL facilmente
    // Seria necessário recriar o enum, o que é complexo e pode causar problemas
    // Por isso, deixamos vazio - na prática não faz sentido reverter essa mudança
    // Se necessário, seria preciso:
    // 1. Criar novo enum sem "cancelled"
    // 2. Migrar dados
    // 3. Dropar enum antigo
    // 4. Renomear novo enum
    // Isso é muito complexo e arriscado, então não implementamos o down
  }
};



