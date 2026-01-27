import { QueryInterface, DataTypes, QueryTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    // Verificar se a coluna ttsProvider ja existe
    const ttsProviderExists = await queryInterface.sequelize.query(
      `SELECT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'Companies' AND column_name = 'ttsProvider');`,
      { type: QueryTypes.SELECT }
    ) as { exists: boolean }[];

    if (!ttsProviderExists[0]?.exists) {
      await queryInterface.addColumn('Companies', 'ttsProvider', {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'disabled',
        comment: 'Provider de Text-to-Speech: piper, openai, azure, disabled',
      });
    }

    // Verificar se a coluna ttsConfig ja existe
    const ttsConfigExists = await queryInterface.sequelize.query(
      `SELECT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'Companies' AND column_name = 'ttsConfig');`,
      { type: QueryTypes.SELECT }
    ) as { exists: boolean }[];

    if (!ttsConfigExists[0]?.exists) {
      await queryInterface.addColumn('Companies', 'ttsConfig', {
        type: DataTypes.JSON,
        allowNull: true,
        defaultValue: null,
        comment: 'Configuracao do TTS (API keys, vozes, etc)',
      });
    }
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeColumn('Companies', 'ttsProvider');
    await queryInterface.removeColumn('Companies', 'ttsConfig');
  },
};
