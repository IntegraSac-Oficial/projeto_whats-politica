import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: async (queryInterface: QueryInterface) => {
    await queryInterface.createTable("VotingLocations", {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      companyId: {
        type: DataTypes.INTEGER,
        references: { model: "Companies", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
        allowNull: false
      },
      zonaNumero: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      secao: {
        type: DataTypes.STRING(20),
        allowNull: false
      },
      localNome: {
        type: DataTypes.STRING(255),
        allowNull: false
      },
      endereco: {
        type: DataTypes.STRING(500),
        allowNull: true
      },
      bairro: {
        type: DataTypes.STRING(255),
        allowNull: true
      },
      municipio: {
        type: DataTypes.STRING(255),
        allowNull: false
      },
      uf: {
        type: DataTypes.CHAR(2),
        allowNull: false
      },
      geom: {
        type: "GEOMETRY(Point, 4326)" as any,
        allowNull: true
      },
      geocodingStatus: {
        type: DataTypes.STRING(10),
        allowNull: false,
        defaultValue: "pending"
      },
      sourceFile: {
        type: DataTypes.STRING(255),
        allowNull: true
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false
      },
      updatedAt: {
        type: DataTypes.DATE,
        allowNull: false
      }
    });

    // GIST index on geom for spatial queries
    await queryInterface.sequelize.query(
      `CREATE INDEX "voting_locations_geom_idx" ON "VotingLocations" USING GIST (geom);`
    );

    // BTREE index on (companyId, uf, municipio) for frequent filters
    await queryInterface.addIndex("VotingLocations", ["companyId", "uf", "municipio"], {
      name: "voting_locations_company_uf_municipio"
    });

    // BTREE index on (companyId, zonaNumero) for zone lookups
    await queryInterface.addIndex("VotingLocations", ["companyId", "zonaNumero"], {
      name: "voting_locations_company_zona"
    });
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable("VotingLocations");
  }
};
