require("../bootstrap");

module.exports = {
  define: {
    charset: "utf8",
    collate: "utf8_general_ci"
    // freezeTableName: true
  },
  options: {
    requestTimeout: 60000
    // encrypt: true
  },
  retry: {
    match: [
      /SequelizeConnectionError/,
      /SequelizeConnectionRefusedError/,
      /SequelizeHostNotFoundError/,
      /SequelizeHostNotReachableError/,
      /SequelizeInvalidConnectionError/,
      /SequelizeConnectionTimedOutError/,
      /deadlock detected/
    ],
    max: 5,
    backoffBase: 1000,
    backoffExponent: 1.5
  },
  pool: {
    max: parseInt(process.env.DB_POOL_MAX) || 25,
    min: parseInt(process.env.DB_POOL_MIN) || 5,
    acquire: parseInt(process.env.DB_POOL_ACQUIRE) || 120000,
    idle: parseInt(process.env.DB_POOL_IDLE) || 10000
  },
  dialect: process.env.DB_DIALECT || "postgres",
  timezone: "America/Sao_Paulo",
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT || "5432",
  database: process.env.DB_NAME,
  username: process.env.DB_USER,
  password: process.env.DB_PASS,
  logging: false
};
