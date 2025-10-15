import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      CREATE INDEX IF NOT EXISTS idx_messages_companyid_fromme_createdat ON "Messages" ("companyId", "fromMe", "createdAt");
      CREATE INDEX IF NOT EXISTS idx_tickets_id_isgroup ON "Tickets" (id, "isGroup");
    `);

    await queryInterface.sequelize.query(`
      CREATE OR REPLACE FUNCTION refresh_messages_stats_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY messages_stats_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await queryInterface.sequelize.query(`
      CREATE MATERIALIZED VIEW messages_stats_mv AS
      SELECT 
        m."companyId",
        m."fromMe",
        TO_CHAR(m."createdAt", 'YYYY-MM-DD') as date,
        TO_CHAR(m."createdAt", 'YYYY-MM') as month,
        COUNT(*) as message_count
      FROM "Messages" m
      INNER JOIN "Tickets" t ON m."ticketId" = t.id
      WHERE t."isGroup" = false
      GROUP BY 
        m."companyId",
        m."fromMe",
        TO_CHAR(m."createdAt", 'YYYY-MM-DD'),
        TO_CHAR(m."createdAt", 'YYYY-MM')
      WITH NO DATA;
    `);

    await queryInterface.sequelize.query(`
      CREATE UNIQUE INDEX idx_messages_stats_mv_unique ON messages_stats_mv ("companyId", "fromMe", date, month);
      CREATE INDEX idx_messages_stats_mv_company_fromme ON messages_stats_mv ("companyId", "fromMe");
      CREATE INDEX idx_messages_stats_mv_date ON messages_stats_mv (date);
      CREATE INDEX idx_messages_stats_mv_month ON messages_stats_mv (month);
    `);

    await queryInterface.sequelize.query(`
      REFRESH MATERIALIZED VIEW messages_stats_mv;
    `);
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      DROP MATERIALIZED VIEW IF EXISTS messages_stats_mv;
      DROP FUNCTION IF EXISTS refresh_messages_stats_mv();
      DROP INDEX IF EXISTS idx_messages_companyid_fromme_createdat;
      DROP INDEX IF EXISTS idx_tickets_id_isgroup;
    `);
  }
}; 