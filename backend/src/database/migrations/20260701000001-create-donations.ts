import { QueryInterface, DataTypes } from "sequelize";

module.exports = {
  up: (queryInterface: QueryInterface) => {
    return queryInterface.createTable("Donations", {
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
      value: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
      },
      status: {
        type: DataTypes.ENUM("confirmada", "promessa", "cancelada"),
        allowNull: false,
        defaultValue: "confirmada"
      },
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      paymentMethod: {
        type: DataTypes.STRING,
        allowNull: true
      },
      donor: {
        type: DataTypes.STRING,
        allowNull: false
      },
      notes: {
        type: DataTypes.TEXT,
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
    }).then(() => {
      return Promise.all([
        queryInterface.addIndex("Donations", ["companyId"]),
        queryInterface.addIndex("Donations", ["status"]),
        queryInterface.addIndex("Donations", ["date"]),
        queryInterface.addIndex("Donations", ["companyId", "date"])
      ]);
    });
  },

  down: (queryInterface: QueryInterface) => {
    return queryInterface.dropTable("Donations");
  }
};
