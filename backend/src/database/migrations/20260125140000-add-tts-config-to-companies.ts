import { QueryInterface, DataTypes } from 'sequelize';

export default {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.addColumn('Companies', 'ttsProvider', {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: 'disabled',
      comment: 'Provider de Text-to-Speech: piper, openai, azure, disabled',
    });

    await queryInterface.addColumn('Companies', 'ttsConfig', {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: null,
      comment: 'Configuração do TTS (API keys, vozes, etc)',
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.removeColumn('Companies', 'ttsProvider');
    await queryInterface.removeColumn('Companies', 'ttsConfig');
  },
};
