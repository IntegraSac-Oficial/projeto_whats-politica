import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface): Promise<void> => {
    await queryInterface.sequelize.query(`
      CREATE MATERIALIZED VIEW tickets_by_channel_mv AS
      SELECT 
        "companyId",
        channel,
        COUNT(*) as count,
        ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (PARTITION BY "companyId"), 2) as percentage,
        DATE_TRUNC('day', "createdAt") AS date
      FROM "Tickets"
      WHERE "isGroup" = false
      GROUP BY "companyId", channel, DATE_TRUNC('day', "createdAt")
      WITH NO DATA;
    `);

    await queryInterface.sequelize.query(`
      CREATE OR REPLACE FUNCTION refresh_tickets_by_channel_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_channel_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await queryInterface.sequelize.query(`
      CREATE UNIQUE INDEX tickets_by_channel_mv_idx ON tickets_by_channel_mv 
      ("companyId", channel, date);
      
      CREATE INDEX tickets_by_channel_company_idx ON tickets_by_channel_mv("companyId");
      CREATE INDEX tickets_by_channel_channel_idx ON tickets_by_channel_mv(channel);
      CREATE INDEX tickets_by_channel_date_idx ON tickets_by_channel_mv(date);
    `);

    await queryInterface.sequelize.query(`
      CREATE MATERIALIZED VIEW tickets_by_queue_mv AS
      SELECT 
        t."companyId",
        COALESCE(q.name, 'Sem fila') AS queue,
        COUNT(*) as count,
        ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (PARTITION BY t."companyId"), 2) as percentage,
        DATE_TRUNC('day', t."createdAt") AS date
      FROM "Tickets" t
      LEFT JOIN "Queues" q ON q.id = t."queueId"
      WHERE t."isGroup" = false
      GROUP BY t."companyId", q.name, DATE_TRUNC('day', t."createdAt")
      WITH NO DATA;
    `);

    await queryInterface.sequelize.query(`
      CREATE OR REPLACE FUNCTION refresh_tickets_by_queue_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_queue_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await queryInterface.sequelize.query(`
      CREATE UNIQUE INDEX tickets_by_queue_mv_idx ON tickets_by_queue_mv 
      ("companyId", queue, date);
      
      CREATE INDEX tickets_by_queue_company_idx ON tickets_by_queue_mv("companyId");
      CREATE INDEX tickets_by_queue_queue_idx ON tickets_by_queue_mv(queue);
      CREATE INDEX tickets_by_queue_date_idx ON tickets_by_queue_mv(date);
    `);

    await queryInterface.sequelize.query(`
      CREATE MATERIALIZED VIEW tickets_by_day_mv AS
      SELECT 
        "companyId",
        DATE_TRUNC('day', "createdAt") AS date,
        TO_CHAR(DATE_TRUNC('day', "createdAt"), 'DD/MM/YYYY') AS formatted_date,
        COUNT(*) as count
      FROM "Tickets"
      WHERE "isGroup" = false
      GROUP BY "companyId", DATE_TRUNC('day', "createdAt"), TO_CHAR(DATE_TRUNC('day', "createdAt"), 'DD/MM/YYYY')
      WITH NO DATA;
    `);

    await queryInterface.sequelize.query(`
      CREATE OR REPLACE FUNCTION refresh_tickets_by_day_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_day_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await queryInterface.sequelize.query(`
      CREATE UNIQUE INDEX tickets_by_day_mv_idx ON tickets_by_day_mv 
      ("companyId", date);
      
      CREATE INDEX tickets_by_day_company_idx ON tickets_by_day_mv("companyId");
      CREATE INDEX tickets_by_day_date_idx ON tickets_by_day_mv(date);
    `);

    await queryInterface.sequelize.query(`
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
    `);

    await queryInterface.sequelize.query(`
      CREATE OR REPLACE FUNCTION refresh_tickets_by_hour_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_hour_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await queryInterface.sequelize.query(`
      CREATE UNIQUE INDEX tickets_by_hour_mv_idx ON tickets_by_hour_mv 
      ("companyId", date, hour);
      
      CREATE INDEX tickets_by_hour_company_idx ON tickets_by_hour_mv("companyId");
      CREATE INDEX tickets_by_hour_date_idx ON tickets_by_hour_mv(date);
      CREATE INDEX tickets_by_hour_hour_idx ON tickets_by_hour_mv(hour);
    `);

    await queryInterface.sequelize.query(`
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
    `);

    await queryInterface.sequelize.query(`
      CREATE OR REPLACE FUNCTION refresh_tickets_by_status_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_status_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await queryInterface.sequelize.query(`
      CREATE UNIQUE INDEX tickets_by_status_mv_idx ON tickets_by_status_mv 
      ("companyId", date, status);
      
      CREATE INDEX tickets_by_status_company_idx ON tickets_by_status_mv("companyId");
      CREATE INDEX tickets_by_status_status_idx ON tickets_by_status_mv(status);
      CREATE INDEX tickets_by_status_date_idx ON tickets_by_status_mv(date);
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

    await queryInterface.sequelize.query(`
      REFRESH MATERIALIZED VIEW tickets_by_channel_mv;
      REFRESH MATERIALIZED VIEW tickets_by_queue_mv;
      REFRESH MATERIALIZED VIEW tickets_by_day_mv;
      REFRESH MATERIALIZED VIEW tickets_by_hour_mv;
      REFRESH MATERIALIZED VIEW tickets_by_status_mv;
    `);
  },

  down: async (queryInterface: QueryInterface): Promise<void> => {
    await queryInterface.sequelize.query(
      `DROP FUNCTION IF EXISTS refresh_all_dashboard_views()`
    );

    await queryInterface.sequelize.query(
      `DROP MATERIALIZED VIEW IF EXISTS tickets_by_status_mv`
    );
    await queryInterface.sequelize.query(
      `DROP FUNCTION IF EXISTS refresh_tickets_by_status_mv()`
    );

    await queryInterface.sequelize.query(
      `DROP MATERIALIZED VIEW IF EXISTS tickets_by_hour_mv`
    );
    await queryInterface.sequelize.query(
      `DROP FUNCTION IF EXISTS refresh_tickets_by_hour_mv()`
    );

    await queryInterface.sequelize.query(
      `DROP MATERIALIZED VIEW IF EXISTS tickets_by_day_mv`
    );
    await queryInterface.sequelize.query(
      `DROP FUNCTION IF EXISTS refresh_tickets_by_day_mv()`
    );

    await queryInterface.sequelize.query(
      `DROP MATERIALIZED VIEW IF EXISTS tickets_by_queue_mv`
    );
    await queryInterface.sequelize.query(
      `DROP FUNCTION IF EXISTS refresh_tickets_by_queue_mv()`
    );

    await queryInterface.sequelize.query(
      `DROP MATERIALIZED VIEW IF EXISTS tickets_by_channel_mv`
    );
    await queryInterface.sequelize.query(
      `DROP FUNCTION IF EXISTS refresh_tickets_by_channel_mv()`
    );
  }
};
