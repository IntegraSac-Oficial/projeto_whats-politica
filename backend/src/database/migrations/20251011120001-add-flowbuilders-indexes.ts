import { QueryInterface } from "sequelize";

module.exports = {
  up: (queryInterface: QueryInterface) => {
    return Promise.all([
      queryInterface.addIndex("FlowBuilders", ["companyId"], {
        name: "idx_flowbuilders_company"
      }),
      queryInterface.addIndex("FlowBuilders", ["active"], {
        name: "idx_flowbuilders_active"
      }),
      queryInterface.addIndex("FlowBuilders", ["companyId", "active"], {
        name: "idx_flowbuilders_company_active"
      }),
      queryInterface.addIndex("FlowBuilders", ["userId"], {
        name: "idx_flowbuilders_user"
      })
    ]);
  },

  down: (queryInterface: QueryInterface) => {
    return Promise.all([
      queryInterface.removeIndex("FlowBuilders", "idx_flowbuilders_company"),
      queryInterface.removeIndex("FlowBuilders", "idx_flowbuilders_active"),
      queryInterface.removeIndex("FlowBuilders", "idx_flowbuilders_company_active"),
      queryInterface.removeIndex("FlowBuilders", "idx_flowbuilders_user")
    ]);
  }
};

