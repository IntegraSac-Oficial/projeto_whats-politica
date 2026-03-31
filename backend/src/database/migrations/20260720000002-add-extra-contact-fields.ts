import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const columns = [
      { name: "sobrenome", type: DataTypes.STRING },
      { name: "nomeTratamento", type: DataTypes.STRING },
      { name: "pessoaRelacionada", type: DataTypes.STRING },
      { name: "unidadeVinculada", type: DataTypes.STRING },
      { name: "orgaoEmissor", type: DataTypes.STRING },
      { name: "estadoCivil", type: DataTypes.STRING },
      { name: "escolaridade", type: DataTypes.STRING },
      { name: "tratamento", type: DataTypes.STRING },
      { name: "telefoneResidencial", type: DataTypes.STRING },
      { name: "telefoneComercial", type: DataTypes.STRING },
      { name: "naturalidadePais", type: DataTypes.STRING },
      { name: "naturalidadeUF", type: DataTypes.STRING },
      { name: "naturalidadeCidade", type: DataTypes.STRING },
      { name: "filiacaoPai", type: DataTypes.STRING },
      { name: "filiacaoMae", type: DataTypes.STRING },
      { name: "familiares", type: DataTypes.JSONB },
      { name: "cepComercial", type: DataTypes.STRING },
      { name: "streetComercial", type: DataTypes.STRING },
      { name: "addressNumberComercial", type: DataTypes.STRING },
      { name: "complementComercial", type: DataTypes.STRING },
      { name: "neighborhoodComercial", type: DataTypes.STRING },
      { name: "cityComercial", type: DataTypes.STRING },
      { name: "stateComercial", type: DataTypes.STRING }
    ];

    for (const col of columns) {
      await queryInterface.addColumn("Contacts", col.name, {
        type: col.type,
        allowNull: true,
        defaultValue: null
      });
    }
  },

  down: async (queryInterface: QueryInterface) => {
    const columns = [
      "sobrenome", "nomeTratamento", "pessoaRelacionada", "unidadeVinculada",
      "orgaoEmissor", "estadoCivil", "escolaridade", "tratamento",
      "telefoneResidencial", "telefoneComercial",
      "naturalidadePais", "naturalidadeUF", "naturalidadeCidade",
      "filiacaoPai", "filiacaoMae", "familiares",
      "cepComercial", "streetComercial", "addressNumberComercial",
      "complementComercial", "neighborhoodComercial", "cityComercial", "stateComercial"
    ];

    for (const col of columns) {
      await queryInterface.removeColumn("Contacts", col);
    }
  }
};
