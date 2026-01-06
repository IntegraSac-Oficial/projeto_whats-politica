import { QueryInterface, DataTypes, QueryTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se a tabela Pipelines existe
    const tables = await queryInterface.sequelize.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name = 'Pipelines';
    `);
    
    const tableList = tables && tables[0] ? tables[0] : [];
    
    if (!Array.isArray(tableList) || tableList.length === 0) {
      // Tabela Pipelines ainda não existe, pular esta migration
      return Promise.resolve();
    }

    // Buscar todas as empresas que têm planos com usePipeline habilitado
    const companiesResult = await queryInterface.sequelize.query(
      `
      SELECT c.id
      FROM "Companies" c
      INNER JOIN "Plans" p ON c."planId" = p.id
      WHERE p."usePipeline" = true
      `
    );

    const companies = companiesResult && companiesResult[0] ? companiesResult[0] : [];

    // Para cada empresa, criar pipeline padrão de pedidos se não existir
    for (const company of companies as any[]) {
      const companyId = company.id;

      // Verificar se já existe pipeline de pedidos para esta empresa
      const existingPipelineResult = await queryInterface.sequelize.query(
        `
        SELECT id FROM "Pipelines"
        WHERE "companyId" = :companyId AND type = 'orders' AND status = true
        LIMIT 1
        `,
        {
          replacements: { companyId }
        }
      );

      const existingPipeline = existingPipelineResult && existingPipelineResult[0] ? existingPipelineResult[0] : [];

      if (!Array.isArray(existingPipeline) || existingPipeline.length === 0) {
        // Criar pipeline de pedidos
        const pipelineResultQuery = await queryInterface.sequelize.query(
          `
          INSERT INTO "Pipelines" (name, description, color, type, "isDefault", status, "companyId", "createdAt", "updatedAt")
          VALUES (
            'Pipeline de Pedidos',
            'Pipeline para acompanhamento de pedidos',
            '#4CAF50',
            'orders',
            true,
            true,
            :companyId,
            NOW(),
            NOW()
          )
          RETURNING id
          `,
          {
            replacements: { companyId }
          }
        );

        const pipelineResultArray = pipelineResultQuery && pipelineResultQuery[0] ? pipelineResultQuery[0] : [];
        const pipelineId = Array.isArray(pipelineResultArray) && pipelineResultArray[0] ? (pipelineResultArray as any)[0]?.id : null;

        if (pipelineId) {
          // Criar estágios padrão para pipeline de pedidos
          const stages = [
            {
              name: "Novo Pedido",
              description: "Pedido recém criado",
              color: "#64B5F6",
              order: 0,
              status: true,
              isClosed: false,
              isLost: false,
              isWon: false,
              "isDefaultForNewOrders": true,
              "autoMoveOnOrderStatus": "pending",
              "pipelineId": pipelineId,
              "companyId": companyId,
              "createdAt": new Date(),
              "updatedAt": new Date()
            },
            {
              name: "Confirmado",
              description: "Pedido confirmado",
              color: "#81C784",
              order: 1,
              status: true,
              isClosed: false,
              isLost: false,
              isWon: false,
              "isDefaultForNewOrders": false,
              "autoMoveOnOrderStatus": "confirmed",
              "pipelineId": pipelineId,
              "companyId": companyId,
              "createdAt": new Date(),
              "updatedAt": new Date()
            },
            {
              name: "Em Preparo",
              description: "Pedido em preparação",
              color: "#FFD54F",
              order: 2,
              status: true,
              isClosed: false,
              isLost: false,
              isWon: false,
              "isDefaultForNewOrders": false,
              "autoMoveOnOrderStatus": null,
              "pipelineId": pipelineId,
              "companyId": companyId,
              "createdAt": new Date(),
              "updatedAt": new Date()
            },
            {
              name: "Enviado",
              description: "Pedido enviado",
              color: "#FF8A65",
              order: 3,
              status: true,
              isClosed: false,
              isLost: false,
              isWon: false,
              "isDefaultForNewOrders": false,
              "autoMoveOnOrderStatus": null,
              "pipelineId": pipelineId,
              "companyId": companyId,
              "createdAt": new Date(),
              "updatedAt": new Date()
            },
            {
              name: "Entregue",
              description: "Pedido entregue",
              color: "#66BB6A",
              order: 4,
              status: true,
              isClosed: true,
              isLost: false,
              isWon: true,
              "isDefaultForNewOrders": false,
              "autoMoveOnOrderStatus": null,
              "pipelineId": pipelineId,
              "companyId": companyId,
              "createdAt": new Date(),
              "updatedAt": new Date()
            },
            {
              name: "Cancelado",
              description: "Pedido cancelado",
              color: "#E57373",
              order: 5,
              status: true,
              isClosed: true,
              isLost: true,
              isWon: false,
              "isDefaultForNewOrders": false,
              "autoMoveOnOrderStatus": "cancelled",
              "pipelineId": pipelineId,
              "companyId": companyId,
              "createdAt": new Date(),
              "updatedAt": new Date()
            }
          ];

          await queryInterface.bulkInsert("PipelineStages", stages);
        }
      }
    }
  },

  down: async (queryInterface: QueryInterface) => {
    // Remover pipelines de pedidos criados por esta migration
    await queryInterface.sequelize.query(
      `
      DELETE FROM "PipelineStages" 
      WHERE "pipelineId" IN (
        SELECT id FROM "Pipelines" WHERE type = 'orders' AND name = 'Pipeline de Pedidos'
      )
      `
    );

    await queryInterface.sequelize.query(
      `
      DELETE FROM "Pipelines" 
      WHERE type = 'orders' AND name = 'Pipeline de Pedidos'
      `
    );
  }
};

