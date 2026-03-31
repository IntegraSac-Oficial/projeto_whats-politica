import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    const tableDesc = await queryInterface.describeTable("Contacts");

    // Aba Essenciais
    if (!tableDesc["cpf"]) {
      await queryInterface.addColumn("Contacts", "cpf", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["rg"]) {
      await queryInterface.addColumn("Contacts", "rg", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["birthDate"]) {
      await queryInterface.addColumn("Contacts", "birthDate", {
        type: DataTypes.DATEONLY,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["gender"]) {
      await queryInterface.addColumn("Contacts", "gender", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    // Endereço
    if (!tableDesc["street"]) {
      await queryInterface.addColumn("Contacts", "street", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["addressNumber"]) {
      await queryInterface.addColumn("Contacts", "addressNumber", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["complement"]) {
      await queryInterface.addColumn("Contacts", "complement", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["neighborhood"]) {
      await queryInterface.addColumn("Contacts", "neighborhood", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["city"]) {
      await queryInterface.addColumn("Contacts", "city", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["state"]) {
      await queryInterface.addColumn("Contacts", "state", {
        type: DataTypes.STRING(2),
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["cep"]) {
      await queryInterface.addColumn("Contacts", "cep", {
        type: DataTypes.STRING(8),
        allowNull: true,
        defaultValue: null
      });
    }

    // Geoespacial
    if (!tableDesc["latitude"]) {
      await queryInterface.addColumn("Contacts", "latitude", {
        type: DataTypes.DECIMAL(10, 8),
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["longitude"]) {
      await queryInterface.addColumn("Contacts", "longitude", {
        type: DataTypes.DECIMAL(11, 8),
        allowNull: true,
        defaultValue: null
      });
    }

    // Eleitoral
    if (!tableDesc["zonaEleitoral"]) {
      await queryInterface.addColumn("Contacts", "zonaEleitoral", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["secaoEleitoral"]) {
      await queryInterface.addColumn("Contacts", "secaoEleitoral", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["tituloEleitor"]) {
      await queryInterface.addColumn("Contacts", "tituloEleitor", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    // Aba Profissional
    if (!tableDesc["profession"]) {
      await queryInterface.addColumn("Contacts", "profession", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["workplace"]) {
      await queryInterface.addColumn("Contacts", "workplace", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["worksForPolitician"]) {
      await queryInterface.addColumn("Contacts", "worksForPolitician", {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false
      });
    }

    if (!tableDesc["functionRole"]) {
      await queryInterface.addColumn("Contacts", "functionRole", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    // Perfil Político
    if (!tableDesc["politicalParty"]) {
      await queryInterface.addColumn("Contacts", "politicalParty", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["socialMedia"]) {
      await queryInterface.addColumn("Contacts", "socialMedia", {
        type: DataTypes.JSONB,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["observations"]) {
      await queryInterface.addColumn("Contacts", "observations", {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null
      });
    }

    if (!tableDesc["sourceOrigin"]) {
      await queryInterface.addColumn("Contacts", "sourceOrigin", {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null
      });
    }

    // Índices
    try {
      await queryInterface.addIndex("Contacts", ["cpf", "companyId"], {
        name: "idx_contacts_cpf_company",
        unique: true,
        where: { cpf: { [require("sequelize").Op.ne]: null } }
      });
    } catch (e) {}

    try {
      await queryInterface.addIndex("Contacts", ["cep"], {
        name: "idx_contacts_cep"
      });
    } catch (e) {}

    try {
      await queryInterface.addIndex("Contacts", ["neighborhood"], {
        name: "idx_contacts_neighborhood"
      });
    } catch (e) {}

    try {
      await queryInterface.addIndex("Contacts", ["latitude", "longitude"], {
        name: "idx_contacts_geo"
      });
    } catch (e) {}
  },

  down: async (queryInterface: QueryInterface) => {
    // Remover índices
    try {
      await queryInterface.removeIndex("Contacts", "idx_contacts_cpf_company");
    } catch (e) {}

    try {
      await queryInterface.removeIndex("Contacts", "idx_contacts_cep");
    } catch (e) {}

    try {
      await queryInterface.removeIndex("Contacts", "idx_contacts_neighborhood");
    } catch (e) {}

    try {
      await queryInterface.removeIndex("Contacts", "idx_contacts_geo");
    } catch (e) {}

    // Remover colunas
    const columns = [
      "cpf", "rg", "birthDate", "gender",
      "street", "addressNumber", "complement", "neighborhood", "city", "state", "cep",
      "latitude", "longitude",
      "zonaEleitoral", "secaoEleitoral", "tituloEleitor",
      "profession", "workplace", "worksForPolitician", "functionRole",
      "politicalParty", "socialMedia", "observations", "sourceOrigin"
    ];
    for (const col of columns) {
      try {
        await queryInterface.removeColumn("Contacts", col);
      } catch (e) {}
    }
  }
};
