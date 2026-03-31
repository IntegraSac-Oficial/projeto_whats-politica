import { QueryInterface } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const settings = [
      {
        key: "birthdayNotificationEnabled",
        value: "false",
        companyId: 1
      },
      {
        key: "birthdayNotificationTime",
        value: "08:00",
        companyId: 1
      },
      {
        key: "birthdayMessageTemplate",
        value:
          "Feliz aniversário, {{name}}! 🎂🎉\nDesejamos um dia repleto de alegrias. Um abraço de {{politicianName}}.",
        companyId: 1
      }
    ];

    for (const setting of settings) {
      const exists = await queryInterface.rawSelect("Settings", {
        where: {
          key: setting.key,
          companyId: setting.companyId
        }
      }, ["id"]);

      if (!exists) {
        await queryInterface.bulkInsert(
          "Settings",
          [
            {
              ...setting,
              createdAt: new Date(),
              updatedAt: new Date()
            }
          ],
          {}
        );
      }
    }
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.bulkDelete("Settings", {
      key: [
        "birthdayNotificationEnabled",
        "birthdayNotificationTime",
        "birthdayMessageTemplate"
      ]
    } as any);
  }
};
