module.exports = {
  up: async (queryInterface) => {
    try {
      const columnExists = async (table, column) => {
        try {
          const result = await queryInterface.sequelize.query(
            `SELECT column_name FROM information_schema.columns 
             WHERE table_name = '${table}' AND column_name = '${column}';`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
          );
          return result.length > 0;
        } catch (error) {
          return false;
        }
      };

      const createIndexIfColumnsExist = async (indexQuery, table, columns) => {
        try {
          const columnChecks = await Promise.all(
            columns.map(column => columnExists(table, column))
          );

          if (columnChecks.every(exists => exists)) {
            await queryInterface.sequelize.query(indexQuery);
            return true;
          }
          return false;
        } catch (error) {
          return false;
        }
      };

      await createIndexIfColumnsExist(
        `CREATE INDEX IF NOT EXISTS idx_tickets_dash_company_created ON "Tickets" ("companyId", "createdAt", "isGroup");`,
        'Tickets',
        ['companyId', 'createdAt', 'isGroup']
      );

      await createIndexIfColumnsExist(
        `CREATE INDEX IF NOT EXISTS idx_tickets_dash_status ON "Tickets" ("companyId", "status", "createdAt");`,
        'Tickets',
        ['companyId', 'status', 'createdAt']
      );

      await createIndexIfColumnsExist(
        `CREATE INDEX IF NOT EXISTS idx_tickets_dash_channel ON "Tickets" ("companyId", "channel", "createdAt");`,
        'Tickets',
        ['companyId', 'channel', 'createdAt']
      );

      await createIndexIfColumnsExist(
        `CREATE INDEX IF NOT EXISTS idx_tickets_dash_queue ON "Tickets" ("companyId", "queueId", "createdAt");`,
        'Tickets',
        ['companyId', 'queueId', 'createdAt']
      );

      await createIndexIfColumnsExist(
        `CREATE INDEX IF NOT EXISTS idx_messages_dash_fromme ON "Messages" ("fromMe", "companyId", "createdAt", "ticketId");`,
        'Messages',
        ['fromMe', 'companyId', 'createdAt', 'ticketId']
      );

      await createIndexIfColumnsExist(
        `CREATE INDEX IF NOT EXISTS idx_logtickets_reopen ON "LogTickets" ("type", "ticketId", "companyId");`,
        'LogTickets',
        ['type', 'ticketId', 'companyId']
      );

      await createIndexIfColumnsExist(
        `CREATE INDEX IF NOT EXISTS idx_logtickets_reopen_simple ON "LogTickets" ("type", "ticketId");`,
        'LogTickets',
        ['type', 'ticketId']
      );

      await createIndexIfColumnsExist(
        `CREATE INDEX IF NOT EXISTS idx_tickettraking_compound ON "TicketTraking" ("companyId", "ticketId", "userId");`,
        'TicketTraking',
        ['companyId', 'ticketId', 'userId']
      );

      await createIndexIfColumnsExist(
        `CREATE INDEX IF NOT EXISTS idx_userratings_nps ON "UserRatings" ("companyId", "rate", "ticketId");`,
        'UserRatings',
        ['companyId', 'rate', 'ticketId']
      );
    } catch (error) {
    }
  },

  down: async (queryInterface, Sequelize) => {
    try {
      const dropIndexSafely = async (indexName) => {
        try {
          const result = await queryInterface.sequelize.query(
            `SELECT indexname FROM pg_indexes WHERE indexname = '${indexName}';`,
            { type: queryInterface.sequelize.QueryTypes.SELECT }
          );

          if (result.length > 0) {
            await queryInterface.sequelize.query(`DROP INDEX IF EXISTS ${indexName};`);
          }
        } catch (error) {
        }
      };

      await dropIndexSafely('idx_tickets_dash_company_created');
      await dropIndexSafely('idx_tickets_dash_status');
      await dropIndexSafely('idx_tickets_dash_channel');
      await dropIndexSafely('idx_tickets_dash_queue');
      await dropIndexSafely('idx_messages_dash_fromme');
      await dropIndexSafely('idx_logtickets_reopen');
      await dropIndexSafely('idx_logtickets_reopen_simple');
      await dropIndexSafely('idx_tickettraking_compound');
      await dropIndexSafely('idx_userratings_nps');
    } catch (error) {
    }
  }
}; 