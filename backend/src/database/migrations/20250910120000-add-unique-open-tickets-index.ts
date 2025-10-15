import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(`
      WITH dupes AS (
        SELECT id,
               ROW_NUMBER() OVER (
                 PARTITION BY "companyId", "whatsappId", "contactId"
                 ORDER BY "updatedAt" DESC NULLS LAST, "id" DESC
               ) AS rn
        FROM "Tickets"
        WHERE status IN ('open','pending','group','nps','lgpd')
      )
      UPDATE "Tickets" t
      SET status = 'closed'
      FROM dupes d
      WHERE t.id = d.id AND d.rn > 1;
    `);

    await queryInterface.sequelize.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS uniq_open_ticket_per_contact_whatsapp_company
       ON "Tickets" ("companyId", "whatsappId", "contactId")
       WHERE status IN ('open','pending','group','nps','lgpd');`
    );
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.sequelize.query(
      `DROP INDEX IF EXISTS uniq_open_ticket_per_contact_whatsapp_company;`
    );
  }
};
