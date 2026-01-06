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
      return Promise.resolve();
    }

    // Adicionar 'leads' ao enum se não existir
    try {
      const leadsExistsResult = await queryInterface.sequelize.query(`
        SELECT EXISTS (
          SELECT 1 FROM pg_enum 
          WHERE enumlabel = 'leads' 
          AND enumtypid = (
            SELECT oid FROM pg_type WHERE typname = 'enum_Pipelines_type'
          )
        ) as exists;
      `);
      
      const leadsExistsArray = leadsExistsResult && leadsExistsResult[0] ? leadsExistsResult[0] : [];
      const leadsExists = Array.isArray(leadsExistsArray) && leadsExistsArray[0] ? (leadsExistsArray as any[])[0]?.exists : false;
      
      if (!leadsExists) {
        await queryInterface.sequelize.query(`
          ALTER TYPE "enum_Pipelines_type" ADD VALUE 'leads';
        `);
        // Commit para que o novo valor do enum fique disponível
        await queryInterface.sequelize.query(`COMMIT;`);
      }
    } catch (err: any) {
      console.log("Enum 'leads' já existe ou erro ao adicionar:", err.message);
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

    // Para cada empresa, criar pipeline padrão de leads se não existir
    for (const company of companies as any[]) {
      const companyId = company.id;

      // Verificar se já existe pipeline de leads para esta empresa
      const existingPipelineResult = await queryInterface.sequelize.query(
        `
        SELECT id FROM "Pipelines"
        WHERE "companyId" = :companyId AND type = 'leads' AND status = true
        LIMIT 1
        `,
        {
          replacements: { companyId }
        }
      );

      const existingPipeline = existingPipelineResult && existingPipelineResult[0] ? existingPipelineResult[0] : [];

      if (!Array.isArray(existingPipeline) || existingPipeline.length === 0) {
        // Criar pipeline de leads
        const pipelineResultQuery = await queryInterface.sequelize.query(
          `
          INSERT INTO "Pipelines" (name, description, color, type, "isDefault", status, "companyId", "createdAt", "updatedAt")
          VALUES (
            'Pipeline de Leads',
            'Pipeline para acompanhamento de leads do catálogo',
            '#9C27B0',
            'leads',
            false,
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
          // Criar estágios padrão para pipeline de leads
          const stages = [
            {
              name: "Produto Enviado",
              description: "Produto foi enviado ao cliente",
              color: "#64B5F6",
              order: 0,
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
              name: "Interesse Demonstrado",
              description: "Cliente demonstrou interesse",
              color: "#81C784",
              order: 1,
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
              name: "Em Negociação",
              description: "Em processo de negociação",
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
              name: "Convertido",
              description: "Lead convertido em venda",
              color: "#66BB6A",
              order: 3,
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
              name: "Sem Interesse",
              description: "Cliente não demonstrou interesse",
              color: "#E57373",
              order: 4,
              status: true,
              isClosed: true,
              isLost: true,
              isWon: false,
              "isDefaultForNewOrders": false,
              "autoMoveOnOrderStatus": null,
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
    // Remover pipelines de leads criados por esta migration
    await queryInterface.sequelize.query(
      `
      DELETE FROM "PipelineStages" 
      WHERE "pipelineId" IN (
        SELECT id FROM "Pipelines" WHERE type = 'leads' AND name = 'Pipeline de Leads'
      )
      `
    );

    await queryInterface.sequelize.query(
      `
      DELETE FROM "Pipelines" 
      WHERE type = 'leads' AND name = 'Pipeline de Leads'
      `
    );
  }
};

