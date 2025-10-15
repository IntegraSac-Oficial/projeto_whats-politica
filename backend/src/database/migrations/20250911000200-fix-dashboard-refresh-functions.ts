import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface): Promise<void> => {
    await queryInterface.sequelize.query(`
      CREATE OR REPLACE FUNCTION refresh_tickets_by_hour_mv()
      RETURNS void AS $$
      BEGIN
        BEGIN
          REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_hour_mv;
        EXCEPTION WHEN others THEN
          REFRESH MATERIALIZED VIEW tickets_by_hour_mv;
        END;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;

      CREATE OR REPLACE FUNCTION refresh_tickets_by_status_mv()
      RETURNS void AS $$
      BEGIN
        BEGIN
          REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_status_mv;
        EXCEPTION WHEN others THEN
          REFRESH MATERIALIZED VIEW tickets_by_status_mv;
        END;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;

      -- Popula inicialmente as views (sem CONCURRENTLY) para evitar o erro de "not populated"
      REFRESH MATERIALIZED VIEW tickets_by_hour_mv;
      REFRESH MATERIALIZED VIEW tickets_by_status_mv;
    `);
  },

  down: async (queryInterface: QueryInterface): Promise<void> => {
    await queryInterface.sequelize.query(`
      CREATE OR REPLACE FUNCTION refresh_tickets_by_hour_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_hour_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;

      CREATE OR REPLACE FUNCTION refresh_tickets_by_status_mv()
      RETURNS void AS $$
      BEGIN
        REFRESH MATERIALIZED VIEW CONCURRENTLY tickets_by_status_mv;
        RETURN;
      END;
      $$ LANGUAGE plpgsql;
    `);
  }
};
