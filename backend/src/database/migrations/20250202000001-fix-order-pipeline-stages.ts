import { QueryInterface, DataTypes, QueryTypes } from "sequelize";

/**
 * Migration de REPARO para o bug onde pipelines de pedidos foram criados sem estágios.
 * 
 * CAUSA DO BUG:
 * A migration 20250131000007-create-default-order-pipeline.ts rodava ANTES da
 * migration 20250201000003-add-isDefaultForNewOrders-to-pipeline-stages.ts
 * 
 * Quando tentava fazer bulkInsert com a coluna isDefaultForNewOrders, a coluna
 * ainda não existia, causando falha silenciosa na criação dos estágios.
 * 
 * Esta migration:
 * 1. Detecta pipelines de pedidos (type='orders') sem estágios
 * 2. Cria os estágios padrão para eles
 */
module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se a tabela Pipelines existe
    const tables = await queryInterface.sequelize.query(`
      SELECT table_name FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_name = 'Pipelines';
    `);
    
    const tableList = tables && tables[0] ? tables[0] : [];
    
    if (!Array.isArray(tableList) || tableList.length === 0) {
      console.log("[FIX] Tabela Pipelines não existe, pulando migration de reparo.");
      return Promise.resolve();
    }

    // Buscar pipelines de pedidos (type='orders') que NÃO têm estágios
    const pipelinesWithoutStagesResult = await queryInterface.sequelize.query(
      `
      SELECT p.id, p."companyId", p.name
      FROM "Pipelines" p
      LEFT JOIN "PipelineStages" ps ON ps."pipelineId" = p.id AND ps.status = true
      WHERE p.type = 'orders' 
        AND p.status = true
      GROUP BY p.id, p."companyId", p.name
      HAVING COUNT(ps.id) = 0
      `,
      { type: QueryTypes.SELECT }
    );

    const pipelinesWithoutStages = pipelinesWithoutStagesResult || [];

    if (pipelinesWithoutStages.length === 0) {
      console.log("[FIX] Nenhum pipeline de pedidos sem estágios encontrado. Nada a fazer.");
      return Promise.resolve();
    }

    console.log(`[FIX] Encontrados ${pipelinesWithoutStages.length} pipeline(s) de pedidos sem estágios.`);

    // Para cada pipeline sem estágios, criar os estágios padrão
    for (const pipeline of pipelinesWithoutStages as any[]) {
      const pipelineId = pipeline.id;
      const companyId = pipeline.companyId;
      const pipelineName = pipeline.name;

      console.log(`[FIX] Criando estágios para pipeline "${pipelineName}" (ID: ${pipelineId}, Company: ${companyId})`);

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
          isDefaultForNewOrders: true,
          autoMoveOnOrderStatus: "pending",
          pipelineId: pipelineId,
          companyId: companyId,
          createdAt: new Date(),
          updatedAt: new Date()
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
          isDefaultForNewOrders: false,
          autoMoveOnOrderStatus: "confirmed",
          pipelineId: pipelineId,
          companyId: companyId,
          createdAt: new Date(),
          updatedAt: new Date()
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
          isDefaultForNewOrders: false,
          autoMoveOnOrderStatus: null,
          pipelineId: pipelineId,
          companyId: companyId,
          createdAt: new Date(),
          updatedAt: new Date()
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
          isDefaultForNewOrders: false,
          autoMoveOnOrderStatus: null,
          pipelineId: pipelineId,
          companyId: companyId,
          createdAt: new Date(),
          updatedAt: new Date()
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
          isDefaultForNewOrders: false,
          autoMoveOnOrderStatus: null,
          pipelineId: pipelineId,
          companyId: companyId,
          createdAt: new Date(),
          updatedAt: new Date()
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
          isDefaultForNewOrders: false,
          autoMoveOnOrderStatus: "cancelled",
          pipelineId: pipelineId,
          companyId: companyId,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      try {
        await queryInterface.bulkInsert("PipelineStages", stages);
        console.log(`[FIX] ✅ Estágios criados com sucesso para pipeline "${pipelineName}" (ID: ${pipelineId})`);
      } catch (err: any) {
        console.error(`[FIX] ❌ Erro ao criar estágios para pipeline ${pipelineId}:`, err.message);
      }
    }

    console.log("[FIX] Migration de reparo concluída.");
  },

  down: async (queryInterface: QueryInterface) => {
    // Esta migration de reparo não precisa de rollback
    // pois apenas adiciona dados faltantes
    console.log("[FIX] Rollback não necessário para migration de reparo.");
  }
};

