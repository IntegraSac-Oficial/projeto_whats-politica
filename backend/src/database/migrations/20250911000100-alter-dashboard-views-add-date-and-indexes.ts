import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface): Promise<void> => {
    await queryInterface.sequelize.query(`
      DROP MATERIALIZED VIEW IF EXISTS tickets_by_hour_mv;
      CREATE MATERIALIZED VIEW tickets_by_hour_mv AS
      SELECT 
        "companyId",
        DATE_TRUNC('day', "createdAt") AS date,
        EXTRACT(HOUR FROM "createdAt") AS hour,
        COUNT(*) as count
      FROM "Tickets"
      WHERE "isGroup" = false
      GROUP BY "companyId", DATE_TRUNC('day', "createdAt"), EXTRACT(HOUR FROM "createdAt")
      WITH NO DATA;

      CREATE OR REPLACE FUNCTION refresh_tickets_by_hour_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_hour_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;

      DROP MATERIALIZED VIEW IF EXISTS tickets_by_status_mv;
      CREATE MATERIALIZED VIEW tickets_by_status_mv AS
      SELECT 
        "companyId",
        DATE_TRUNC('day', "createdAt") AS date,
        status,
        COUNT(*) as count,
        ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (PARTITION BY "companyId", DATE_TRUNC('day', "createdAt")), 2) as percentage
      FROM "Tickets"
      WHERE "isGroup" = false
      GROUP BY "companyId", DATE_TRUNC('day', "createdAt"), status
      WITH NO DATA;

      CREATE OR REPLACE FUNCTION refresh_tickets_by_status_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_status_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;

      CREATE UNIQUE INDEX IF NOT EXISTS tickets_by_hour_mv_idx ON tickets_by_hour_mv ("companyId", date, hour);
      CREATE INDEX IF NOT EXISTS tickets_by_hour_company_idx ON tickets_by_hour_mv("companyId");
      CREATE INDEX IF NOT EXISTS tickets_by_hour_date_idx ON tickets_by_hour_mv(date);
      CREATE INDEX IF NOT EXISTS tickets_by_hour_hour_idx ON tickets_by_hour_mv(hour);

      CREATE UNIQUE INDEX IF NOT EXISTS tickets_by_status_mv_idx ON tickets_by_status_mv ("companyId", date, status);
      CREATE INDEX IF NOT EXISTS tickets_by_status_company_idx ON tickets_by_status_mv("companyId");
      CREATE INDEX IF NOT EXISTS tickets_by_status_status_idx ON tickets_by_status_mv(status);
      CREATE INDEX IF NOT EXISTS tickets_by_status_date_idx ON tickets_by_status_mv(date);
    `);

    await queryInterface.sequelize.query(`
      CREATE OR REPLACE FUNCTION refresh_all_dashboard_views()
      RETURNS void AS $$
      BEGIN
        PERFORM refresh_messages_stats_mv();
        PERFORM refresh_tickets_by_channel_mv();
        PERFORM refresh_tickets_by_queue_mv();
        PERFORM refresh_tickets_by_day_mv();
        PERFORM refresh_tickets_by_hour_mv();
        PERFORM refresh_tickets_by_status_mv();
        RETURN;
      END;
      $$ LANGUAGE plpgsql;
    `);
  },

  down: async (queryInterface: QueryInterface): Promise<void> => {
    await queryInterface.sequelize.query(`
      DROP MATERIALIZED VIEW IF EXISTS tickets_by_hour_mv;
      CREATE MATERIALIZED VIEW tickets_by_hour_mv AS
      SELECT 
        "companyId",
        EXTRACT(HOUR FROM "createdAt") AS hour,
        COUNT(*) as count
      FROM "Tickets"
      WHERE "isGroup" = false
      GROUP BY "companyId", EXTRACT(HOUR FROM "createdAt")
      WITH NO DATA;

      CREATE OR REPLACE FUNCTION refresh_tickets_by_hour_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_hour_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;

      DROP MATERIALIZED VIEW IF EXISTS tickets_by_status_mv;
      CREATE MATERIALIZED VIEW tickets_by_status_mv AS
      SELECT 
        "companyId",
        status,
        COUNT(*) as count,
        ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (PARTITION BY "companyId"), 2) as percentage
      FROM "Tickets"
      WHERE "isGroup" = false
      GROUP BY "companyId", status
      WITH NO DATA;

      CREATE OR REPLACE FUNCTION refresh_tickets_by_status_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_status_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;

      CREATE UNIQUE INDEX IF NOT EXISTS tickets_by_hour_mv_idx ON tickets_by_hour_mv ("companyId", hour);
      CREATE INDEX IF NOT EXISTS tickets_by_hour_company_idx ON tickets_by_hour_mv("companyId");
      CREATE INDEX IF NOT EXISTS tickets_by_hour_hour_idx ON tickets_by_hour_mv(hour);

      CREATE UNIQUE INDEX IF NOT EXISTS tickets_by_status_mv_idx ON tickets_by_status_mv ("companyId", status);
      CREATE INDEX IF NOT EXISTS tickets_by_status_company_idx ON tickets_by_status_mv("companyId");
      CREATE INDEX IF NOT EXISTS tickets_by_status_status_idx ON tickets_by_status_mv(status);
    `);
  }
};
