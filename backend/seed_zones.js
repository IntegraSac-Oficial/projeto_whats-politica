// Seed zone goals for Ribeirão Pires neighborhoods
const { Sequelize } = require('sequelize');

const sequelize = new Sequelize('onticket', 'onticket', '123456', {
  host: 'localhost',
  port: 6432,
  dialect: 'postgres',
  logging: false
});

async function seed() {
  try {
    await sequelize.authenticate();
    console.log('Connected to database');

    const zones = [
      { companyId: 2, zoneName: 'Centro', targetContacts: 20, polygon: { type: 'Polygon', coordinates: [[[-46.3960,-23.7140],[-46.3900,-23.7140],[-46.3900,-23.7090],[-46.3960,-23.7090],[-46.3960,-23.7140]]] } },
      { companyId: 2, zoneName: 'Santa Luzia', targetContacts: 15, polygon: { type: 'Polygon', coordinates: [[[-46.4010,-23.7110],[-46.3940,-23.7110],[-46.3940,-23.7060],[-46.4010,-23.7060],[-46.4010,-23.7110]]] } },
      { companyId: 2, zoneName: 'Jardim Caçula', targetContacts: 18, polygon: { type: 'Polygon', coordinates: [[[-46.3900,-23.7170],[-46.3830,-23.7170],[-46.3830,-23.7120],[-46.3900,-23.7120],[-46.3900,-23.7170]]] } },
      { companyId: 2, zoneName: 'Represa', targetContacts: 12, polygon: { type: 'Polygon', coordinates: [[[-46.3800,-23.7230],[-46.3720,-23.7230],[-46.3720,-23.7170],[-46.3800,-23.7170],[-46.3800,-23.7230]]] } },
      { companyId: 2, zoneName: 'Colônia', targetContacts: 10, polygon: { type: 'Polygon', coordinates: [[[-46.4060,-23.7080],[-46.3970,-23.7080],[-46.3970,-23.7020],[-46.4060,-23.7020],[-46.4060,-23.7080]]] } },
    ];

    for (const z of zones) {
      await sequelize.query(
        `INSERT INTO "ZoneGoals" ("companyId", "zoneName", "polygon", "targetContacts", "createdAt", "updatedAt") VALUES (:companyId, :zoneName, :polygon, :targetContacts, NOW(), NOW())`,
        { replacements: { ...z, polygon: JSON.stringify(z.polygon) }, type: Sequelize.QueryTypes.INSERT }
      );
      console.log(`  Created zone: ${z.zoneName} (target: ${z.targetContacts})`);
    }

    console.log('Done! 5 zone goals created.');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

seed();
