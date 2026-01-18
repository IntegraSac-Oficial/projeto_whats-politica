import { QueryInterface, QueryTypes } from "sequelize";

/**
 * Migration para definir isDefaultForNewOrders = true no primeiro estágio
 * dos pipelines de pedidos.
 * 
 * Esta migration complementa a correção feita na migration original
 * (20250131000007-create-default-order-pipeline.ts) que não podia
 * incluir a coluna isDefaultForNewOrders porque ela ainda não existia.
 */
module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se a tabela e coluna existem
    try {
      const tableDescription: any = await queryInterface.describeTable("PipelineStages");
      if (!tableDescription.isDefaultForNewOrders) {
        console.log("[SET-DEFAULT] Coluna isDefaultForNewOrders não existe ainda, pulando.");
        return Promise.resolve();
      }
    } catch (err) {
      console.log("[SET-DEFAULT] Tabela PipelineStages não existe, pulando.");
      return Promise.resolve();
    }

    // Buscar o primeiro estágio (order = 0) de cada pipeline de pedidos
    // que ainda não tem isDefaultForNewOrders = true
    const result = await queryInterface.sequelize.query(
      `
      UPDATE "PipelineStages" ps
      SET "isDefaultForNewOrders" = true
      FROM "Pipelines" p
      WHERE ps."pipelineId" = p.id
        AND p.type = 'orders'
        AND p.status = true
        AND ps.status = true
        AND ps."order" = 0
        AND (ps."isDefaultForNewOrders" IS NULL OR ps."isDefaultForNewOrders" = false)
      RETURNING ps.id, ps.name, ps."pipelineId"
      `
    );

    const updated = result && result[0] ? result[0] : [];
    
    if (Array.isArray(updated) && updated.length > 0) {
      console.log(`[SET-DEFAULT] ✅ Atualizado isDefaultForNewOrders para ${updated.length} estágio(s).`);
      for (const stage of updated as any[]) {
        console.log(`[SET-DEFAULT]    - Estágio "${stage.name}" (ID: ${stage.id}) do pipeline ${stage.pipelineId}`);
      }
    } else {
      console.log("[SET-DEFAULT] Nenhum estágio precisou ser atualizado.");
    }
  },

  down: async (queryInterface: QueryInterface) => {
    // Reverter - definir isDefaultForNewOrders = false para estágios de pedidos
    await queryInterface.sequelize.query(
      `
      UPDATE "PipelineStages" ps
      SET "isDefaultForNewOrders" = false
      FROM "Pipelines" p
      WHERE ps."pipelineId" = p.id
        AND p.type = 'orders'
        AND ps."order" = 0
      `
    );
    console.log("[SET-DEFAULT] Revertido isDefaultForNewOrders para estágios de pedidos.");
  }
};

